# workflows/management/commands/run_dispatcher.py — SOLUTION

import time
from django.core.management.base import BaseCommand
from workflows.services.dispatcher import dispatch_ready_steps


class Command(BaseCommand):
    help = "Polls for ready WorkflowSteps and dispatches them as EmailJobs."

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=float,
            default=5,
            help="Seconds to sleep between polls",
        )
        parser.add_argument(
            "--batch-size",
            type=int,
            default=50,
            help="Max steps to dispatch per poll",
        )
        parser.add_argument(
            "--once",
            action="store_true",
            help="Run a single poll cycle and exit, instead of looping forever",
        )

    def handle(self, *args, **options):
        interval = options["interval"]
        batch_size = options["batch_size"]
        run_once = options["once"]

        self.stdout.write(self.style.SUCCESS(f"Dispatcher started (interval={interval}s, batch_size={batch_size})"))

        while True:
            try:
                dispatched = dispatch_ready_steps(batch_size=batch_size)

                if dispatched:
                    self.stdout.write(f"Dispatched {dispatched} step(s)")

            except Exception as exc:
                self.stderr.write(self.style.ERROR(f"Dispatcher poll failed: {exc}"))

            if run_once:
                break

            time.sleep(interval)