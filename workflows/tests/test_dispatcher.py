import threading
import pytest
from django.db import connection
from workflows.models import Workflow, WorkflowStep
from workflows.services.dispatcher import dispatch_ready_steps
from emails.models import EmailJob

pytestmark = pytest.mark.django_db


def make_ready_step(step_key="a", params=None):
    workflow = Workflow.objects.create(name="test-wf", dag_definition={"steps": []})
    return WorkflowStep.objects.create(
        workflow=workflow,
        step_key=step_key,
        task_type="send_email",
        params=params or {"to": "test@example.com", "subject": "hi", "body": "hello"},
        status="ready",
    )


def test_dispatches_ready_step():
    step = make_ready_step()

    count = dispatch_ready_steps()

    step.refresh_from_db()
    assert count == 1
    assert step.status == "dispatched"
    assert step.email_job is not None


def test_ignores_non_ready_steps():
    workflow = Workflow.objects.create(name="test-wf", dag_definition={"steps": []})
    WorkflowStep.objects.create(
        workflow=workflow, step_key="a", task_type="send_email",
        params={"to": "t@e.com", "subject": "s", "body": "b"},
        status="pending",
    )

    count = dispatch_ready_steps()

    assert count == 0


def test_respects_batch_size():
    for i in range(5):
        make_ready_step(step_key=f"step-{i}")

    count = dispatch_ready_steps(batch_size=3)

    assert count == 3


def test_creates_exactly_one_email_job_per_step():
    step = make_ready_step()

    dispatch_ready_steps()

    assert EmailJob.objects.filter(idempotency_key=str(step.id)).count() == 1


def test_calling_dispatch_twice_does_not_double_send():
    step = make_ready_step()

    first_count = dispatch_ready_steps()
    second_count = dispatch_ready_steps()

    assert first_count == 1
    assert second_count == 0
    assert EmailJob.objects.filter(idempotency_key=str(step.id)).count() == 1


def test_concurrent_dispatchers_do_not_claim_the_same_step():
    steps = [make_ready_step(step_key=f"c-{i}") for i in range(10)]

    results = []

    def run_dispatcher_in_thread():
        connection.close()  # force a fresh connection for this thread
        try:
            count = dispatch_ready_steps(batch_size=10)
            results.append(count)
        finally:
            connection.close()

    threads = [threading.Thread(target=run_dispatcher_in_thread) for _ in range(2)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    assert sum(results) == 10

    for step in steps:
        step.refresh_from_db()
        assert step.status == "dispatched"

    for step in steps:
        assert EmailJob.objects.filter(idempotency_key=str(step.id)).count() == 1