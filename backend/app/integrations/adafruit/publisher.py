import logging

from app.integrations.adafruit.client import adafruit_client

logger = logging.getLogger(__name__)


async def publish_device_command(feed_key: str, value: str) -> bool:
    """Publish a command value to an Adafruit IO actuator feed.

    Returns True if publish succeeded, False otherwise.
    """
    result = await adafruit_client.publish_to_feed(feed_key, value)
    if result is not None:
        logger.info("Published value '%s' to feed '%s'", value, feed_key)
        return True
    logger.error("Failed to publish value '%s' to feed '%s'", value, feed_key)
    return False
