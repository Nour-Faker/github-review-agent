import time
from collections import defaultdict
from app.logger import get_logger
logger = get_logger("rate_limiter")

class RateLimiter:
    """RateLimiter — diagramme Classes."""

    def __init__(self):
        # sender -> list of request timestamps
        self.requests = defaultdict(list)
        # At most 10 requests per hour per sender
        self.max_requests = 10
        self.window = 3600  # 1 hour in seconds

    def check_quota(self, sender: str) -> bool:
        """Return True if the sender is still under their quota."""
        now = time.time()
        # Keep only requests inside the window
        self.requests[sender] = [
            t for t in self.requests[sender]
            if now - t < self.window
        ]
        if len(self.requests[sender]) >= self.max_requests:
            return False
        self.requests[sender].append(now)
        return True

    def check_and_wait_retry(self) -> None:
        """Wait before retrying when the LLM rate limit is hit (NF-13)."""
        logger.warning("RateLimiter - waiting before LLM retry")
        time.sleep(2)