from datetime import UTC, datetime

from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading
from app.db.session import SessionLocal
from app.services.automation_service import AutomationService


def _login(client, username: str, password: str) -> str:
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_admin_can_crud_moisture_rules(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}

    create_response = client.post(
        "/api/v1/automation/moisture-rules",
        json={"device_id": 1, "threshold_low": 30, "threshold_high": 60},
        headers=headers,
    )
    assert create_response.status_code == 201
    payload = create_response.json()
    assert payload["device_id"] == 1
    assert payload["device_name"] == "Pump"
    rule_id = payload["id"]

    list_response = client.get("/api/v1/automation/moisture-rules", headers=headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    update_response = client.patch(
        f"/api/v1/automation/moisture-rules/{rule_id}",
        json={"threshold_low": 25, "is_active": False},
        headers=headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["threshold_low"] == 25
    assert update_response.json()["is_active"] is False

    delete_response = client.delete(
        f"/api/v1/automation/moisture-rules/{rule_id}",
        headers=headers,
    )
    assert delete_response.status_code == 204


def test_evaluate_moisture_rules_turns_pump_on_when_below_threshold(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}
    create_response = client.post(
        "/api/v1/automation/moisture-rules",
        json={"device_id": 1, "threshold_low": 30, "threshold_high": 60},
        headers=headers,
    )
    assert create_response.status_code == 201

    db = SessionLocal()
    try:
        sensor = db.query(Sensor).filter(Sensor.sensor_type == "soil_moisture").first()
        db.add(
            SensorReading(
                sensor_id=sensor.id,
                value=20.0,
                recorded_at=datetime.now(UTC),
            )
        )
        db.commit()

        service = AutomationService(db)
        command_count = __import__("asyncio").run(service.evaluate_moisture_rules())
        assert command_count == 1
    finally:
        db.close()
