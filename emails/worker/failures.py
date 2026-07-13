from emails.models import EmailJob

class TransientError(Exception):
    pass

class PermanentError(Exception):
    pass



def classify_provider_exception(exc, status_code=None):
    # check for temporary error like 500-599 or timeout 

    if (status_code is not None and 500<= status_code < 600) or \
    "timeout" in str(exc).lower() or "connection" in str(exc).lower():
        raise TransientError(f"Transient failure:: {exc}")

    if status_code is not None and 400 <= status_code < 500:
        raise PermanentError(f"Permanent failure: {exc}")
    
    raise TransientError(f"Unclassified failure: {exc}")

def handle_send_failure(job, exc):
    from emails.worker.retry import mark_for_retry

    if isinstance(exc,PermanentError):
        job.status = EmailJob.Status.DEAD_LETTER
        job.last_error = str(exc)
        job.save(update_fields=["status", "last_error"])
        return
    
    mark_for_retry(job,str(exc))

