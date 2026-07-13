# emails/management/commands/run_worker.py
from django.core.management.base import BaseCommand
from emails.worker.runner import run_worker_loop


class Command(BaseCommand):
    help = "Runs the email queue worker loop"

    def handle(self, *args, **options):
        run_worker_loop()