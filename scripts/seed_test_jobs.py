# scripts/seed_test_jobs.py
import uuid
from django.utils import timezone
from emails.models import EmailJob

N = 100_000
BATCH_SIZE = 5_000

# BLANK 1
jobs = [
    EmailJob(
        idempotency_key=str(uuid.uuid4()),
        recipient=f"loadtest{i}@example.com",
        subject="Load test email",
        body="This is a load test — sandbox mode should be enabled.",
        status=EmailJob.Status.PENDING,
        next_attempt_at=timezone.now(),
    )
    for i in range(N)
]

# BLANK 2
EmailJob.objects.bulk_create(jobs, batch_size=BATCH_SIZE)

print(f"Seeded {N} jobs.")