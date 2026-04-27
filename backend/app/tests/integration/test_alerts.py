from datetime import UTC, datetime

from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading
from app.db.session import SessionLocal
from app.services.alert_service import AlertService


def _login(client, username: str, password: str) -> str:
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_admin_can_crud_alert_rules_and_alerts(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}

    create_rule = client.post(
        "/api/v1/alerts/rules",
        json={"sensor_type": "temperature", "condition": "above", "threshold": 35},
        headers=headers,
    )
    assert create_rule.status_code == 201
    rule_id = create_rule.json()["id"]

    list_rules = client.get("/api/v1/alerts/rules", headers=headers)
    assert list_rules.status_code == 200
    assert len(list_rules.json()) == 1

    update_rule = client.patch(
        f"/api/v1/alerts/rules/{rule_id}",
        json={"threshold": 34, "is_active": False},
        headers=headers,
    )
    assert update_rule.status_code == 200
    assert update_rule.json()["threshold"] == 34
    assert update_rule.json()["is_active"] is False

    mark_all_read = client.post("/api/v1/alerts/mark-all-read", headers=headers)
    assert mark_all_read.status_code == 200
    assert mark_all_read.json()["updated"] == 0

    delete_rule = client.delete(f"/api/v1/alerts/rules/{rule_id}", headers=headers)
    assert delete_rule.status_code == 204


def test_evaluate_alerts_creates_and_marks_alerts(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}

    create_rule = client.post(
        "/api/v1/alerts/rules",
        json={"sensor_type": "temperature", "condition": "above", "threshold": 35},
        headers=headers,
    )
    assert create_rule.status_code == 201

    db = SessionLocal()
    try:
        sensor = db.query(Sensor).filter(Sensor.sensor_type == "temperature").first()
        db.add(
            SensorReading(
                sensor_id=sensor.id,
                value=36.5,
                recorded_at=datetime.now(UTC),
            )
        )
        db.commit()

        service = AlertService(db)
        created = service.evaluate_alerts()
        assert created == 1
        assert service.evaluate_alerts() == 0
    finally:
        db.close()

    list_alerts = client.get("/api/v1/alerts", headers=headers)
    assert list_alerts.status_code == 200
    alerts = list_alerts.json()
    assert len(alerts) == 1
    assert alerts[0]["sensor_type"] == "temperature"
    assert alerts[0]["is_read"] is False

    unread_count = client.get("/api/v1/alerts/unread-count", headers=headers)
    assert unread_count.status_code == 200
    assert unread_count.json()["unread_count"] == 1

    mark_read = client.patch(f"/api/v1/alerts/{alerts[0]['id']}/read", headers=headers)
    assert mark_read.status_code == 200
    assert mark_read.json()["is_read"] is True

    unread_after = client.get("/api/v1/alerts/unread-count", headers=headers)
    assert unread_after.status_code == 200
    assert unread_after.json()["unread_count"] == 0
