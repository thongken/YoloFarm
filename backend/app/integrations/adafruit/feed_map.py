SENSOR_FEED_ALIASES: dict[str, list[str]] = {
    "temperature": ["rt", "temperature"],
    "humidity": ["rh", "humidity"],
    "soil_moisture": ["sm", "soil-moisture", "soil_moisture"],
    "light": ["lux", "light"],
}

DEVICE_FEED_ALIASES: dict[str, list[str]] = {
    "pump": ["pump"],
    "led": ["light", "led"],
    "light": ["light", "led"],
    "servo": ["servo"],
    "relay": ["relay"],
}


def resolve_sensor_feed_key(sensor_type: str, configured_feed_key: str | None = None) -> str:
    aliases = SENSOR_FEED_ALIASES.get(sensor_type, [])
    if aliases:
        return aliases[0]
    return (configured_feed_key or "").strip()


def resolve_device_feed_key(device_type: str, configured_feed_key: str | None = None) -> str:
    aliases = DEVICE_FEED_ALIASES.get(device_type, [])
    if aliases:
        return aliases[0]
    return (configured_feed_key or "").strip()
