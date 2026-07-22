from django.db import transaction
from workflows.models import Workflow, WorkflowStep


def materialize(workflow: Workflow) -> None:
    steps_data = workflow.dag_definition["steps"]

    with transaction.atomic():
        key_to_obj = {}
        for step in steps_data:
            obj = WorkflowStep.objects.create(
                workflow=workflow,
                step_key=step["step_key"],
                task_type=step["task_type"],
                params=step.get("params", {}),
                status="pending",
            )
            key_to_obj[step["step_key"]] = obj

        for step in steps_data:
            obj = key_to_obj[step["step_key"]]
            dep_objs = [key_to_obj[dep_key] for dep_key in step["depends_on"]]

            if dep_objs:
                obj.dependencies.set(dep_objs)

            obj.status = "pending" if dep_objs else "ready"
            obj.save(update_fields=["status"])

        workflow.status = "running"
        workflow.save(update_fields=["status"])