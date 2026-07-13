# scripts/bulk_test_20.py
import uuid
from emails.services.idempotency import get_or_create_email_job

created_ids = []

# BLANK 1
for i in range(18):
    job, created = get_or_create_email_job(
        idempotency_key=str(uuid.uuid4()),
        recipient=f"bulk-test-{i}@example.com",
        subject=f"Bulk test {i}",
        body="Bulk test body",
    )
    created_ids.append(job.id)
    print(f"Job {i}: id={job.id} created={created}")

# BLANK 2
dup_key = str(uuid.uuid4())
job_a, created_a = get_or_create_email_job(
    idempotency_key=dup_key,
    recipient="dup-test@example.com",
    subject="Dup test",
    body="Should only create once",
)
job_b, created_b = get_or_create_email_job(
    idempotency_key=dup_key,
    recipient="dup-test@example.com",
    subject="Dup test",
    body="Should only create once",
)
print(f"Dup test A: id={job_a.id} created={created_a}")
print(f"Dup test B: id={job_b.id} created={created_b}")
assert job_a.id == job_b.id, "Dedup failed — different ids for same key!"

# BLANK 3
job_bad, _ = get_or_create_email_job(
    idempotency_key=str(uuid.uuid4()),
    recipient="not-a-real-email",
    subject="Should fail",
    body="Bad recipient test",
)

print(f"\nSeeded {len(created_ids) + 3} total jobs.")
print("Now run: python manage.py run_worker  (in another terminal)")
print("Then check: curl http://localhost:8000/api/v1/health/stats/")