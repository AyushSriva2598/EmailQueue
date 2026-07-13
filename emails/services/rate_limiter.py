# emails/services/rate_limiter.py
import time
import redis
from django.conf import settings

redis_client = redis.Redis.from_url(settings.REDIS_URL)


def try_consume_token(bucket_key="email_send_bucket", capacity=10, refill_rate=5):
    now = time.time()

    # BLANK 1
    bucket = redis_client.hgetall(bucket_key)

    if bucket:
        # BLANK 2
        tokens = float(bucket[b"tokens"])
        last_refill = float(bucket[b"last_refill"])
    else:
        # BLANK 3
        tokens = capacity
        last_refill = now

    # BLANK 4
    elapsed = now - last_refill
    tokens = min(capacity, tokens + elapsed * refill_rate)

    # BLANK 5
    if tokens >= 1:
        tokens -= 1
        allowed = True
    else:
        allowed = False

    # BLANK 6
    redis_client.hset(bucket_key, mapping={"tokens": tokens, "last_refill": now})

    return allowed