# emails/services/rate_limiter.py
import time
import redis
from django.conf import settings

redis_client = redis.Redis.from_url(settings.REDIS_URL)

BUCKET_KEY = "email:rate_limit:bucket"
CAPACITY = 10
REFILL_RATE = 5

TOKEN_BUCKET_SCRIPT = """
local bucket_key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refill_rate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local bucket = redis.call('HMGET', bucket_key, 'tokens', 'last_refill')
local tokens = tonumber(bucket[1])
local last_refill = tonumber(bucket[2])

if tokens == nil then
    tokens = capacity
    last_refill = now
end

local elapsed = math.max(0, now - last_refill)
tokens = math.min(capacity, tokens + (elapsed * refill_rate))

local allowed = 0
if tokens >= 1 then
    tokens = tokens - 1
    allowed = 1
end

redis.call('HMSET', bucket_key, 'tokens', tokens, 'last_refill', now)
redis.call('EXPIRE', bucket_key, 60)

return allowed
"""


def try_consume_token():
    result = redis_client.eval(
        TOKEN_BUCKET_SCRIPT,
        1,
        BUCKET_KEY,
        CAPACITY,
        REFILL_RATE,
        time.time(),
    )
    return result == 1