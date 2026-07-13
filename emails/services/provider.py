# emails/services/provider.py
import sendgrid
from sendgrid.helpers.mail import Mail, MailSettings, SandBoxMode
from django.conf import settings
import os


class ProviderSendError(Exception):
    def __init__(self, message, status_code=None):
        # BLANK 1
        super().__init__(message)
        self.status_code = status_code


def send_via_provider(recipient, subject, body):
    # BLANK 2
    sg = sendgrid.SendGridAPIClient(api_key=settings.SENDGRID_API_KEY)

    # BLANK 3
    message = Mail(
        from_email=settings.DEFAULT_FROM_EMAIL,
        to_emails=recipient,
        subject=subject,
        plain_text_content=body,
    )

    message.mail_settings = MailSettings(
        sandbox_mode=SandBoxMode(enable=os.environ.get("EMAIL_SANDBOX_MODE") == "True")
    )

    # BLANK 4
    try:
        response = sg.send(message)
    except Exception as e:
        raise ProviderSendError(str(e), status_code=getattr(e, "status_code", None))

    # BLANK 5
    if not (200 <= response.status_code < 300):
        raise ProviderSendError(
            f"SendGrid returned {response.status_code}: {response.body}",
            status_code=response.status_code,
        )