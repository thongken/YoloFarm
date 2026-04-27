import logging
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger(__name__)


def parse_sensor_reading(feed_data: dict[str, Any]) -> tuple[float, datetime] | None:
    """Parse an Adafruit IO data point into (value, recorded_at).

    Args:
        feed_data: A dict from Adafruit IO API, e.g.:
            {"id": "...", "value": "25.3", "created_at": "2026-04-09T06:00:00Z", ...}

    Returns:
        A tuple of (float_value, recorded_at_datetime) or None if parsing fails.
    """
    try:
        value = float(feed_data["value"])
        # Adafruit IO returns ISO 8601 timestamps
        raw_ts = feed_data.get("created_at", "")
        if raw_ts:
            recorded_at = datetime.fromisoformat(raw_ts.replace("Z", "+00:00"))
        else:
            recorded_at = datetime.now(timezone.utc)
        return value, recorded_at
    except (KeyError, ValueError, TypeError) as exc:
        logger.warning("Failed to parse feed data: %s — %s", feed_data, exc)
        return None
