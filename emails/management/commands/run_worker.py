# emails/management/commands/run_worker.py
import signal
from django.core.management.base import BaseCommand
from emails.worker.runner import run_worker_loop


class Command(BaseCommand):
    help = "Runs the email queue worker poll loop."

    def add_arguments(self, parser):
        parser.add_argument("--poll-interval", type=int, default=1)
        parser.add_argument("--claim-limit", type=int, default=10)

    def handle(self, *args, **options):
        # BLANK 1
        shutdown_state = {"should_stop": False}

        # BLANK 2
        def handle_sigterm(signum, frame):
            self.stdout.write("Received shutdown signal, finishing current batch...")
            shutdown_state["should_stop"] = True

        # BLANK 3
        signal.signal(signal.SIGTERM, handle_sigterm)
        signal.signal(signal.SIGINT, handle_sigterm)

        # BLANK 4
        run_worker_loop(
            poll_interval=options["poll_interval"],
            claim_limit=options["claim_limit"],
            shutdown_state=shutdown_state,
        )