# emails/worker/runner.py
import time
from django.utils import timezone
from datetime import timedelta
from emails.worker.claim import claimed_pending_jobs
from emails.worker.shutdown import install_shutdown_handler 
from emails.worker.reaper import reap_stuck_jobs
from emails.worker.send import process_job
from emails.services.rate_limiter import try_consume_token
from emails.models import EmailJob


# emails/worker/runner.py
def run_worker_loop(poll_interval=1, claim_limit=10, reap_interval=30):
    shutdown_state = {"should_stop": False}

    install_shutdown_handler(shutdown_state)

    last_reap = time.time()
    
    print("Worker started, polling...")
    # BLANK 5


    while not shutdown_state["should_stop"]:
        if time.time() - last_reap >= reap_interval:
            reaped=reap_stuck_jobs()
            if reaped > 0:
                print(f"Reaper recovered {reaped} stuck job(s)")
            last_reap = time.time()
        
        jobs = claimed_pending_jobs(limit=claim_limit)

        if jobs:
            print(f"Claimed {len(jobs)} job(s)")


        for job in jobs:

            if shutdown_state["should_stop"]:
                break

            if not try_consume_token():
                job.status = EmailJob.Status.PENDING
                job.next_attempt_at = timezone.now() + timedelta(seconds=1)
                job.save(update_fields=["status", "next_attempt_at"])
                continue

            try:
                process_job(job)
                job.refresh_from_db()
                print(f"Job {job.id}: {job.status}")
            except Exception as e:
                print(f"Job {job.id} crashed unexpectedly: {e}")

        time.sleep(poll_interval)
    print("Shutdown signal received, worker exiting cleanly.")