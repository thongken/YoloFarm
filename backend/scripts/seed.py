"""Database seed script - creates or updates initial admin user, sensors, and devices.

Usage:
    cd backend
    python -m scripts.seed
"""

import sys
from pathlib import Path

# Add backend root to path so we can import the app module
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.security import hash_password
from app.db.models.device import Device
from app.db.models.sensor import Sensor
from app.db.models.user import User
from app.db.session import SessionLocal
from app.integrations.adafruit.feed_map import resolve_device_feed_key, resolve_sensor_feed_key


def seed():
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == "admin").first()
        if existing:
            print(f"Admin user already exists (id={existing.id}), skipping.")
        else:
            admin = User(
                username="admin",
                email="admin@yolofarm.local",
                password_hash=hash_password("admin123"),
                full_name="System Administrator",
                role="admin",
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"Created admin user (id={admin.id})")

        sensors_data = [
            {
                "sensor_type": "temperature",
                "feed_key": "rt",
                "name": "Nhiet do",
                "unit": "C",
            },
            {
                "sensor_type": "humidity",
                "feed_key": "rh",
                "name": "Do am khong khi",
                "unit": "%",
            },
            {
                "sensor_type": "soil_moisture",
                "feed_key": "sm",
                "name": "Do am dat",
                "unit": "%",
            },
            {
                "sensor_type": "light",
                "feed_key": "lux",
                "name": "Anh sang",
                "unit": "lux",
            },
        ]
        for sensor_data in sensors_data:
            existing_sensor = db.query(Sensor).filter(
                Sensor.sensor_type == sensor_data["sensor_type"]
            ).first()
            expected_feed_key = resolve_sensor_feed_key(
                sensor_data["sensor_type"], sensor_data["feed_key"]
            )
            if existing_sensor:
                changed = False
                if existing_sensor.feed_key != expected_feed_key:
                    existing_sensor.feed_key = expected_feed_key
                    changed = True
                if existing_sensor.name != sensor_data["name"]:
                    existing_sensor.name = sensor_data["name"]
                    changed = True
                if existing_sensor.unit != sensor_data["unit"]:
                    existing_sensor.unit = sensor_data["unit"]
                    changed = True
                if changed:
                    db.commit()
                    print(
                        f"Updated sensor: {sensor_data['name']} (feed_key={existing_sensor.feed_key})"
                    )
                else:
                    print(
                        f"Sensor '{sensor_data['name']}' already exists (id={existing_sensor.id}), skipping."
                    )
            else:
                sensor = Sensor(**{**sensor_data, "feed_key": expected_feed_key})
                db.add(sensor)
                db.commit()
                print(f"Created sensor: {sensor_data['name']} (feed_key={expected_feed_key})")

        devices_data = [
            {
                "device_type": "pump",
                "feed_key": "pump",
                "name": "May bom",
                "current_state": "0",
            },
            {
                "device_type": "led",
                "feed_key": "light",
                "name": "Den LED",
                "current_state": "0",
            },
            {
                "device_type": "servo",
                "feed_key": "servo",
                "name": "Servo Motor",
                "current_state": "0",
            },
        ]
        for device_data in devices_data:
            existing_device = db.query(Device).filter(
                Device.device_type == device_data["device_type"]
            ).first()
            expected_feed_key = resolve_device_feed_key(
                device_data["device_type"], device_data["feed_key"]
            )
            if existing_device:
                changed = False
                if existing_device.feed_key != expected_feed_key:
                    existing_device.feed_key = expected_feed_key
                    changed = True
                if existing_device.name != device_data["name"]:
                    existing_device.name = device_data["name"]
                    changed = True
                if changed:
                    db.commit()
                    print(
                        f"Updated device: {device_data['name']} (feed_key={existing_device.feed_key})"
                    )
                else:
                    print(
                        f"Device '{device_data['name']}' already exists (id={existing_device.id}), skipping."
                    )
            else:
                device = Device(**{**device_data, "feed_key": expected_feed_key})
                db.add(device)
                db.commit()
                print(f"Created device: {device_data['name']} (feed_key={expected_feed_key})")

        print("\nSeed completed successfully.")
        print("Admin login: username=admin, password=admin123")

    finally:
        db.close()


if __name__ == "__main__":
    seed()
