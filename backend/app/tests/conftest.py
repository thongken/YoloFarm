import os
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure app imports use a test-safe SQLite database instead of Postgres.
os.environ["DATABASE_URL"] = "sqlite:///./test_yolofarm.db"

from app.api.deps import get_db
from app.core.security import hash_password
from app.db.base import Base
from app.db.models import Device, Sensor, User
from app.main import app


SQLALCHEMY_DATABASE_URL = "sqlite:///./test_yolofarm.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def db_session():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    active_user = User(
        username="admin01",
        email="admin@example.com",
        password_hash=hash_password("secret123"),
        full_name="Admin User",
        role="admin",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    inactive_user = User(
        username="disabled01",
        email="disabled@example.com",
        password_hash=hash_password("secret123"),
        full_name="Disabled User",
        role="farmer",
        is_active=False,
        created_at=datetime.now(UTC),
    )
    active_farmer = User(
        username="farmer01",
        email="farmer@example.com",
        password_hash=hash_password("secret123"),
        full_name="Field Farmer",
        role="farmer",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    temperature_sensor = Sensor(
        sensor_type="temperature",
        feed_key="temperature",
        name="Temperature",
        unit="C",
    )
    humidity_sensor = Sensor(
        sensor_type="humidity",
        feed_key="humidity",
        name="Humidity",
        unit="%",
    )
    soil_moisture_sensor = Sensor(
        sensor_type="soil_moisture",
        feed_key="soil-moisture",
        name="Soil Moisture",
        unit="%",
    )
    db.add_all(
        [
            active_user,
            inactive_user,
            active_farmer,
            temperature_sensor,
            humidity_sensor,
            soil_moisture_sensor,
        ]
    )
    db.flush()

    db.add_all(
        [
            Device(
                device_type="pump",
                feed_key="pump",
                name="Pump",
                current_state="0",
            ),
            Device(
                device_type="led",
                feed_key="led",
                name="LED",
                current_state="0",
            ),
        ]
    )
    db.commit()

    yield db

    db.close()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client(db_session):
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
