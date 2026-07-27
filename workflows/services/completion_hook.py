# workflows/services/completion_hook.py — SOLUTION (full file)

from django.db import transaction
from workflows.models import WorkflowStep, Workflow
from emails.models import EmailJob


def handle_email_job_completion(email_job: EmailJob) -> None:
    try:
        step = email_job.workflow_step
    except WorkflowStep.DoesNotExist:
        return

    if email_job.status == EmailJob.Status.SENT:
        step.status = "done"
    elif email_job.status == EmailJob.Status.DEAD_LETTER:
        step.status = "failed"
    else:
        return

    step.save(update_fields=["status"])

    if step.status == "done":
        _unlock_dependents(step)

    _maybe_finalize_workflow(step.workflow)


def _unlock_dependents(completed_step: WorkflowStep) -> None:
    with transaction.atomic():
        candidates = completed_step.dependents.select_for_update()

        for dependent in candidates:
            if dependent.status != "pending":
                continue

            all_deps_done = all(
                dep.status == "done" for dep in dependent.dependencies.all()
            )

            if all_deps_done:
                dependent.status = "ready"
                dependent.save(update_fields=["status"])


def _maybe_finalize_workflow(workflow: Workflow) -> None:
    with transaction.atomic():
        workflow = Workflow.objects.select_for_update().get(pk=workflow.pk)

        if workflow.status in ("completed", "failed"):
            return

        steps = workflow.steps.all()
        statuses = set(steps.values_list("status", flat=True))

        still_active = statuses & {"pending", "ready", "dispatched"}

        if still_active:
            return

        if "failed" in statuses:
            workflow.status = "failed"
        else:
            workflow.status = "completed"

        workflow.save(update_fields=["status"])