# emails/worker/runner.py
import time
from django.utils import timezone
from datetime import timedelta
from emails.worker.claim import claimed_pending_jobs
from emails.worker.send import process_job
from emails.services.rate_limiter import try_consume_token
from emails.models import EmailJob


# emails/worker/runner.py
def run_worker_loop(poll_interval=1, claim_limit=10, shutdown_state=None):
    shutdown_state = shutdown_state or {"should_stop": False}

    # BLANK 5
    while not shutdown_state["should_stop"]:
        jobs = claimed_pending_jobs(limit=claim_limit)

        for job in jobs:
            if not try_consume_token():
                job.status = EmailJob.Status.PENDING
                job.next_attempt_at = timezone.now() + timedelta(seconds=1)
                job.save(update_fields=["status", "next_attempt_at"])
                continue

            process_job(job)

        time.sleep(poll_interval)