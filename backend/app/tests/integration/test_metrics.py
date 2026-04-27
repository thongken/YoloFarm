from datetime import UTC, datetime

from app.db.models import Sensor, SensorReading


def seed_sensor_history(db_session):
    temperature_sensor = db_session.query(Sensor).filter(Sensor.sensor_type == "temperature").one()
    humidity_sensor = db_session.query(Sensor).filter(Sensor.sensor_type == "humidity").one()

    db_session.add_all(
        [
            SensorReading(
                sensor_id=temperature_sensor.id,
                value=24.0,
                recorded_at=datetime(2026, 3, 24, 0, 5, tzinfo=UTC),
            ),
            SensorReading(
                sensor_id=temperature_sensor.id,
                value=26.0,
                recorded_at=datetime(2026, 3, 24, 0, 45, tzinfo=UTC),
            ),
            SensorReading(
                sensor_id=temperature_sensor.id,
                value=30.0,
                recorded_at=datetime(2026, 3, 24, 1, 10, tzinfo=UTC),
            ),
            SensorReading(
                sensor_id=humidity_sensor.id,
                value=60.0,
                recorded_at=datetime(2026, 3, 24, 0, 10, tzinfo=UTC),
            ),
        ]
    )
    db_session.commit()


def test_metrics_readings_returns_bucketed_series_and_summary(client, db_session):
    seed_sensor_history(db_session)

    login_response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "secret123"},
    )
    token = login_response.json()["access_token"]

    response = client.get(
        "/api/v1/metrics/readings",
        params={
            "sensor_type": "temperature",
            "bucket": "1h",
            "from": "2026-03-24T00:00:00Z",
            "to": "2026-03-24T02:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["sensor_type"] == "temperature"
    assert len(payload["series"]) == 2
    assert payload["series"][0]["timestamp"] == "2026-03-24T00:00:00Z"
    assert payload["series"][0]["value"] == 25.0
    assert payload["series"][1]["timestamp"] == "2026-03-24T01:00:00Z"
    assert payload["series"][1]["value"] == 30.0
    assert payload["summary"] == {
        "avg": 26.67,
        "min": 24.0,
        "max": 30.0,
        "trend_delta_pct": 20.0,
    }


def test_metrics_readings_filters_by_sensor_type(client, db_session):
    seed_sensor_history(db_session)

    login_response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "secret123"},
    )
    token = login_response.json()["access_token"]

    response = client.get(
        "/api/v1/metrics/readings",
        params={
            "sensor_type": "humidity",
            "bucket": "1h",
            "from": "2026-03-24T00:00:00Z",
            "to": "2026-03-24T02:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert len(payload["series"]) == 1
    assert payload["series"][0]["value"] == 60.0
    assert payload["summary"]["avg"] == 60.0


def test_metrics_readings_rejects_invalid_bucket(client):
    login_response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "secret123"},
    )
    token = login_response.json()["access_token"]

    response = client.get(
        "/api/v1/metrics/readings",
        params={
            "sensor_type": "temperature",
            "bucket": "10m",
            "from": "2026-03-24T00:00:00Z",
            "to": "2026-03-24T02:00:00Z",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Unsupported bucket"
