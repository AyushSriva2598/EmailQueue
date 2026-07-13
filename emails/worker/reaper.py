# emails/worker/reaper.py
from django.utils import timezone
from datetime import timedelta
from emails.models import EmailJob

STUCK_THRESHOLD_SECONDS = 120


def reap_stuck_jobs():
    # BLANK 3
    cutoff = timezone.now() - timedelta(seconds=STUCK_THRESHOLD_SECONDS)

    # BLANK 4
    stuck_jobs = EmailJob.objects.filter(
        status=EmailJob.Status.PROCESSING,
        updated_at__lt=cutoff,
    )

    # BLANK 5
    count = 0
    for job in stuck_jobs:
        job.status = EmailJob.Status.PENDING
        job.next_attempt_at = timezone.now()
        job.save(update_fields=["status", "next_attempt_at"])
        count += 1

    return count