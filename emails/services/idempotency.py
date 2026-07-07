from django.db import transaction, IntegrityError
from emails.models import EmailJob

def get_or_create_email_job(*, idempotency_key, recipient, subject, body):
    
    if idempotency_key:
        existing= EmailJob.objects.filter(idempotency_key=idempotency_key).first()
        if existing:
            return existing,False
        
    try:
        with transaction.atomic():
            job=EmailJob.objects.create(
                idempotency_key=idempotency_key,
                recipient=recipient,
                subject=subject,
                body=body
            )
        return job, True

    except IntegrityError:
        
        if idempotency_key:
            job=EmailJob.objects.get(idempotency_key=idempotency_key)
            return job,False
        
        
        raise
