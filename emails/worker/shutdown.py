# emails/worker/shutdown.py
import signal


def install_shutdown_handler(shutdown_state):
    # BLANK 1
    def handle_signal(signum, frame):
        shutdown_state["should_stop"] = True

    # BLANK 2
    signal.signal(signal.SIGTERM, handle_signal)
    signal.signal(signal.SIGINT, handle_signal)