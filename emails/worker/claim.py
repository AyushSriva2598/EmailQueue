from django.db import transaction
from emails.models import EmailJob
from django.utils import timezone

def claimed_pending_jobs(limit=10):
    with transaction.atomic():
        jobs= EmailJob.objects.filter(
            status=EmailJob.Status.PENDING,
            next_attempt_at__lte= timezone.now(),
        ).order_by("created_at")[:limit].select_for_update(skip_locked=True)


        claimed_jobs= list(jobs)

        for job in claimed_jobs:
            job.status=EmailJob.Status.PROCESSING
            job.save(update_fields=["status"])

    return claimed_jobs
