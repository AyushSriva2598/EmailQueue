# workflows/tests/test_completion_hook.py — SOLUTION

import pytest
from workflows.models import Workflow, WorkflowStep
from workflows.services.completion_hook import handle_email_job_completion
from emails.models import EmailJob

pytestmark = pytest.mark.django_db


def make_workflow_with_chain():
    workflow = Workflow.objects.create(name="chain-test", dag_definition={"steps": []})

    step_a = WorkflowStep.objects.create(
        workflow=workflow, step_key="a", task_type="send_email",
        params={"to": "a@e.com", "subject": "s", "body": "b"}, status="dispatched",
    )
    step_b = WorkflowStep.objects.create(
        workflow=workflow, step_key="b", task_type="send_email",
        params={"to": "b@e.com", "subject": "s", "body": "b"}, status="pending",
    )
    step_c = WorkflowStep.objects.create(
        workflow=workflow, step_key="c", task_type="send_email",
        params={"to": "c@e.com", "subject": "s", "body": "b"}, status="pending",
    )

    step_b.dependencies.set([step_a])
    step_c.dependencies.set([step_b])

    return step_a, step_b, step_c


def make_email_job(step, status):
    job = EmailJob.objects.create(
        idempotency_key=str(step.id),
        recipient="t@e.com", subject="s", body="b",
        status=status,
    )
    step.email_job = job
    step.save(update_fields=["email_job"])
    return job


def test_sent_job_marks_step_done():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.SENT)

    handle_email_job_completion(job)

    step_a.refresh_from_db()
    assert step_a.status == "done"


def test_dead_letter_job_marks_step_failed():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.DEAD_LETTER)

    handle_email_job_completion(job)

    step_a.refresh_from_db()
    assert step_a.status == "failed"


def test_non_terminal_status_does_nothing():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.PROCESSING)

    handle_email_job_completion(job)

    step_a.refresh_from_db()
    assert step_a.status == "dispatched"


def test_completion_unlocks_direct_dependent():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.SENT)

    handle_email_job_completion(job)

    step_b.refresh_from_db()
    assert step_b.status == "ready"


def test_completion_does_not_unlock_two_steps_ahead():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.SENT)

    handle_email_job_completion(job)

    step_c.refresh_from_db()
    assert step_c.status == "pending"


def test_step_with_multiple_deps_waits_for_all():
    workflow = Workflow.objects.create(name="multi-dep", dag_definition={"steps": []})
    step_a = WorkflowStep.objects.create(
        workflow=workflow, step_key="a", task_type="send_email",
        params={"to": "a@e.com", "subject": "s", "body": "b"}, status="dispatched",
    )
    step_e = WorkflowStep.objects.create(
        workflow=workflow, step_key="e", task_type="send_email",
        params={"to": "e@e.com", "subject": "s", "body": "b"}, status="dispatched",
    )
    step_d = WorkflowStep.objects.create(
        workflow=workflow, step_key="d", task_type="send_email",
        params={"to": "d@e.com", "subject": "s", "body": "b"}, status="pending",
    )
    step_d.dependencies.set([step_a, step_e])

    job_a = make_email_job(step_a, EmailJob.Status.SENT)
    handle_email_job_completion(job_a)

    step_d.refresh_from_db()
    assert step_d.status == "pending"

    job_e = make_email_job(step_e, EmailJob.Status.SENT)
    handle_email_job_completion(job_e)

    step_d.refresh_from_db()
    assert step_d.status == "ready"


def test_failed_step_does_not_unlock_dependent():
    step_a, step_b, step_c = make_workflow_with_chain()
    job = make_email_job(step_a, EmailJob.Status.DEAD_LETTER)

    handle_email_job_completion(job)

    step_b.refresh_from_db()
    assert step_b.status == "pending"


def test_email_job_with_no_linked_step_is_ignored():
    job = EmailJob.objects.create(
        idempotency_key="standalone-job", recipient="x@e.com",
        subject="s", body="b", status=EmailJob.Status.SENT,
    )

    handle_email_job_completion(job)