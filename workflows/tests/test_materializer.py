# workflows/tests/test_materializer.py — SOLUTION

import pytest
from workflows.models import Workflow, WorkflowStep
from workflows.services.materializer import materialize

pytestmark = pytest.mark.django_db


def make_workflow(*steps):
    dag = {"steps": [
        {"step_key": k, "depends_on": d, "task_type": t, "params": {}}
        for k, d, t in steps
    ]}
    return Workflow.objects.create(name="test-wf", dag_definition=dag)


def test_creates_one_row_per_step():
    workflow = make_workflow(
        ("a", [], "send_email"),
        ("b", ["a"], "send_email"),
    )

    materialize(workflow)

    assert WorkflowStep.objects.filter(workflow=workflow).count() == 2


def test_step_with_no_deps_becomes_ready():
    workflow = make_workflow(("a", [], "send_email"))

    materialize(workflow)

    step_a = WorkflowStep.objects.get(workflow=workflow, step_key="a")
    assert step_a.status == "ready"


def test_step_with_deps_stays_pending():
    workflow = make_workflow(
        ("a", [], "send_email"),
        ("b", ["a"], "send_email"),
    )

    materialize(workflow)

    step_b = WorkflowStep.objects.get(workflow=workflow, step_key="b")
    assert step_b.status == "pending"


def test_dependency_edges_are_wired_correctly():
    workflow = make_workflow(
        ("a", [], "send_email"),
        ("b", ["a"], "send_email"),
    )

    materialize(workflow)

    step_a = WorkflowStep.objects.get(workflow=workflow, step_key="a")
    step_b = WorkflowStep.objects.get(workflow=workflow, step_key="b")

    assert step_a in step_b.dependencies.all()


def test_order_in_json_does_not_matter():
    dag = {"steps": [
        {"step_key": "b", "depends_on": ["a"], "task_type": "send_email", "params": {}},
        {"step_key": "a", "depends_on": [], "task_type": "send_email", "params": {}},
    ]}
    workflow = Workflow.objects.create(name="test-wf", dag_definition=dag)

    materialize(workflow)

    step_b = WorkflowStep.objects.get(workflow=workflow, step_key="b")
    assert step_b.dependencies.count() == 1


def test_workflow_status_becomes_running():
    workflow = make_workflow(("a", [], "send_email"))

    materialize(workflow)

    workflow.refresh_from_db()
    assert workflow.status == "running"