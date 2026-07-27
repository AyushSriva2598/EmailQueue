from django.db import transaction
from workflows.models import WorkflowStep
from emails.models import EmailJob


def dispatch_ready_steps(batch_size: int = 50) -> int:
    dispatched_count = 0

    with transaction.atomic():
        ready_steps = (
            WorkflowStep.objects
            .select_for_update(skip_locked=True)
            .filter(status="ready")
            .order_by("created_at")[:batch_size]
        )

        ready_steps = list(ready_steps)

        for step in ready_steps:
            email_job, created = EmailJob.objects.get_or_create(
                idempotency_key=str(step.id),
                defaults={
                    "recipient": step.params.get("to"),
                    "subject": step.params.get("subject", ""),
                    "body": step.params.get("body", ""),
                },
            )

            step.email_job = email_job
            step.status = "dispatched"
            step.save(update_fields=["email_job", "status"])

            dispatched_count += 1

    return dispatched_count