import logging
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class AdafruitIOClient:
    """Async HTTP client for Adafruit IO REST API v2."""

    def __init__(
        self,
        username: str | None = None,
        key: str | None = None,
        base_url: str | None = None,
    ):
        self.username = username or settings.adafruit_io_username
        self.key = key or settings.adafruit_io_key
        self.base_url = base_url or settings.adafruit_io_base_url

    @property
    def _headers(self) -> dict[str, str]:
        return {"X-AIO-Key": self.key}

    @property
    def _feed_url(self) -> str:
        return f"{self.base_url}/{self.username}/feeds"

    async def get_feed_last_value(self, feed_key: str) -> dict[str, Any] | None:
        """GET /feeds/{feed_key}/data/last — get the most recent data point."""
        url = f"{self._feed_url}/{feed_key}/data/last"
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(url, headers=self._headers, timeout=10.0)
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.warning("Adafruit IO GET last value failed for %s: %s", feed_key, exc)
            return None

    async def get_feed_data(
        self, feed_key: str, *, start_time: str | None = None, end_time: str | None = None
    ) -> list[dict[str, Any]]:
        """GET /feeds/{feed_key}/data — get data points, optionally filtered by time."""
        url = f"{self._feed_url}/{feed_key}/data"
        params: dict[str, str] = {}
        if start_time:
            params["start_time"] = start_time
        if end_time:
            params["end_time"] = end_time
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(
                    url, headers=self._headers, params=params, timeout=15.0
                )
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.warning("Adafruit IO GET data failed for %s: %s", feed_key, exc)
            return []

    async def publish_to_feed(self, feed_key: str, value: str) -> dict[str, Any] | None:
        """POST /feeds/{feed_key}/data — publish a value to a feed."""
        url = f"{self._feed_url}/{feed_key}/data"
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    url,
                    headers=self._headers,
                    json={"value": value},
                    timeout=10.0,
                )
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.error("Adafruit IO publish failed for %s: %s", feed_key, exc)
            return None


# Module-level singleton
adafruit_client = AdafruitIOClient()
