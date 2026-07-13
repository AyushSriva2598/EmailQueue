# emails/services/providers.py

import sendgrid
from sendgrid.helpers.mail import Mail
from python_http_client.exceptions import HTTPError
from django.conf import settings

class TransientSendError(Exception):
    """Retryable: timeouts, 5xx from provider, network errors, rate limit responses."""
    pass    


class PermanentSendError(Exception):
    """Not retryable: invalid recipient, malformed address, provider rejected content."""
    pass


def send_via_provider(recipient, subject, body):
    """
    Sends the email via the configured provider (SendGrid/SES).
    Raises TransientSendError or PermanentSendError — never lets a
    provider-specific exception leak out, so callers only ever
    handle these two.
    """
    # BLANK 1
    try:
        client.send(to=recipient, subject=subject, body=body)  # your SDK call
    except sendgrid.exceptions.BadRequestsError as e:
        # BLANK 2
        raise PermanentSendError(str(e)) from e
    except (sendgrid.exceptions.TimeoutError, sendgrid.exceptions.ServerError) as e:
        # BLANK 3
        raise TransientSendError(str(e)) from e