from app.integrations.adafruit.feed_map import resolve_device_feed_key, resolve_sensor_feed_key


def test_sensor_feed_keys_match_gateway_protocol():
    assert resolve_sensor_feed_key("temperature", "temperature") == "rt"
    assert resolve_sensor_feed_key("humidity", "humidity") == "rh"
    assert resolve_sensor_feed_key("soil_moisture", "soil-moisture") == "sm"
    assert resolve_sensor_feed_key("light", "light") == "lux"


def test_device_feed_keys_match_gateway_protocol():
    assert resolve_device_feed_key("pump", "pump") == "pump"
    assert resolve_device_feed_key("led", "led") == "light"
    assert resolve_device_feed_key("servo", "servo") == "servo"
