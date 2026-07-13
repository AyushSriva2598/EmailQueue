
from emails.worker.failures import classify_provider_exception, handle_send_failure, PermanentError, TransientError
from emails.services.provider import send_via_provider
from emails.models import EmailJob


def process_job(job):
    """
    Attempts to send a single email job, routing failures to
    retry or dead-letter as appropriate.
    """
    try:
        send_via_provider(job.recipient, job.subject, job.body)

        job.status = EmailJob.Status.SENT
        job.save(update_fields=["status"])

    except Exception as raw_exc:
        try:
            status_code = getattr(raw_exc, "status_code", None)
            classify_provider_exception(raw_exc, status_code=status_code)
        except (TransientError, PermanentError) as classified_exc:
            handle_send_failure(job, classified_exc)