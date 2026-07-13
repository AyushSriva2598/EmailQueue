# emails/tests/test_claim.py
import threading
import pytest
from django.db import connections
from django.utils import timezone
from emails.models import EmailJob
from emails.worker.claim import claimed_pending_jobs


@pytest.mark.django_db(transaction=True)
def test_two_workers_never_claim_the_same_job():
    # BLANK 1
    EmailJob.objects.bulk_create([
        EmailJob(
            recipient=f"user{i}@example.com",
            subject="Test",
            body="Body",
            status=EmailJob.Status.PENDING,
            next_attempt_at=timezone.now(),
        )
        for i in range(20)
    ])

    all_claimed_ids = []
    lock = threading.Lock()

    def worker_run():
        # BLANK 2
        claimed = claimed_pending_jobs(limit=10)
        with lock:
            all_claimed_ids.extend([job.id for job in claimed])
        connections.close_all()

    # BLANK 3
    threads = [threading.Thread(target=worker_run) for _ in range(2)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    # BLANK 4
    assert len(all_claimed_ids) == len(set(all_claimed_ids)), \
        "A job was claimed by more than one worker"

    # BLANK 5
    assert len(all_claimed_ids) <= 20
    processing_count = EmailJob.objects.filter(
        id__in=all_claimed_ids, status=EmailJob.Status.PROCESSING
    ).count()
    assert processing_count == len(all_claimed_ids)