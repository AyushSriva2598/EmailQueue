# workflows/signals.py

from django.db.models.signals import post_save
from django.dispatch import receiver
from emails.models import EmailJob
from .services.completion_hook import handle_email_job_completion


@receiver(post_save, sender=EmailJob)
def on_email_job_saved(sender, instance, **kwargs):
    if instance.status in (EmailJob.Status.SENT, EmailJob.Status.DEAD_LETTER):
        handle_email_job_completion(instance)