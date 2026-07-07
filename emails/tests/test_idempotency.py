# emails/tests/test_idempotency.py
import pytest
from emails.models import EmailJob
from emails.services.idempotency import get_or_create_email_job


@pytest.mark.django_db
def test_same_idempotency_key_returns_existing_job():
    job1, created1 = get_or_create_email_job(
        idempotency_key="welcome-user-4521",
        recipient="test@example.com",
        subject="Welcome",
        body="Hello!",
    )
    job2, created2 = get_or_create_email_job(
        idempotency_key="welcome-user-4521",
        recipient="test@example.com",
        subject="Welcome",
        body="Hello!",
    )

    assert created1 is True
    assert created2 is False
    assert job1.id == job2.id
    assert EmailJob.objects.filter(idempotency_key="welcome-user-4521").count() == 1


@pytest.mark.django_db
def test_different_keys_create_separate_jobs():
    job1, _ = get_or_create_email_job(
        idempotency_key="key-1", recipient="a@example.com", subject="A", body="A"
    )
    job2, _ = get_or_create_email_job(
        idempotency_key="key-2", recipient="b@example.com", subject="B", body="B"
    )
    assert job1.id != job2.id


@pytest.mark.django_db
def test_null_idempotency_key_never_deduplicates():
    job1, created1 = get_or_create_email_job(
        idempotency_key=None, recipient="a@example.com", subject="A", body="A"
    )
    job2, created2 = get_or_create_email_job(
        idempotency_key=None, recipient="a@example.com", subject="A", body="A"
    )
    assert created1 is True
    assert created2 is True
    assert job1.id != job2.id




import threading
from django.db import connections
from emails.models import EmailJob
from emails.services.idempotency import get_or_create_email_job


@pytest.mark.django_db(transaction=True)
def test_concurrent_requests_same_key_create_one_job():
    results = []

    def fire_request():
        # Each thread needs its own DB connection — Django connections
        # aren't thread-safe to share.
        job, created = get_or_create_email_job(
            idempotency_key="race-test-key",
            recipient="race@example.com",
            subject="Race",
            body="Race body",
        )
        results.append((job.id, created))
        connections.close_all()

    threads = [threading.Thread(target=fire_request) for _ in range(10)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    # Exactly one job in the DB for this key, no matter how many
    # threads raced for it.
    assert EmailJob.objects.filter(idempotency_key="race-test-key").count() == 1

    # Exactly one thread should have created it; the rest should
    # have found the existing row.
    created_flags = [created for _, created in results]
    assert created_flags.count(True) == 1
    assert created_flags.count(False) == 9

    # All threads should agree on which job it is.
    job_ids = set(job_id for job_id, _ in results)
    assert len(job_ids) == 1