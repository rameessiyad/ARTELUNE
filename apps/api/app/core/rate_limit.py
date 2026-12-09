import time
from collections import defaultdict, deque

from fastapi import Request

from app.core.config import get_settings
from app.core.errors import ServiceError

_hits: dict[str, deque[float]] = defaultdict(deque)


def reset_rate_limits() -> None:
    _hits.clear()


def auth_rate_limit(request: Request) -> None:
    """Sliding-window limiter keyed by client IP + route. In-process only."""
    settings = get_settings()
    if not settings.rate_limit_enabled:
        return
    key = f"{request.client.host if request.client else 'unknown'}:{request.url.path}"
    now = time.monotonic()
    window = settings.auth_rate_limit_window_seconds
    bucket = _hits[key]
    while bucket and now - bucket[0] > window:
        bucket.popleft()
    if len(bucket) >= settings.auth_rate_limit_attempts:
        raise ServiceError(429, "Too many attempts. Please try again shortly.")
    bucket.append(now)