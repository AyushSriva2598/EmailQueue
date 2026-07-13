import random 
from django.utils import timezone
from datetime import timedelta
from emails.models import EmailJob

BASE_DELAY_SECONDS= 2
MAX_DELAY_SECONDS = 300
JITTER_SECONDS=5


def compute_backoff(attempts):
    #calculating delay 
    delay= min(BASE_DELAY_SECONDS*(2**attempts),MAX_DELAY_SECONDS)

    # adding jitter to delay for randomness between two different requests
    delay_with_jitter= delay+random.uniform(0,JITTER_SECONDS)

    return timedelta(seconds=delay_with_jitter)

def mark_for_retry(job, error_message):

    job.attempts+=1

    job.last_error = error_message

    if job.attempts >= job.max_attempts:
        job.status = EmailJob.Status.DEAD_LETTER
    else:
        job.status= EmailJob.Status.PENDING
        job.next_attempt_at= timezone.now() + compute_backoff(job.attempts)

    job.save(update_fields=["attempts", "last_error","status", "next_attempt_at"])

