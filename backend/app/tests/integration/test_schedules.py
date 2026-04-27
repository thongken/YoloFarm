def _login(client, username: str, password: str) -> str:
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_admin_can_crud_schedules(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}

    create_response = client.post(
        "/api/v1/schedules",
        json={
            "device_id": 1,
            "action": "1",
            "days_of_week": ["mon", "wed", "fri"],
            "start_time": "06:00:00",
            "end_time": "06:30:00",
        },
        headers=headers,
    )

    assert create_response.status_code == 201
    payload = create_response.json()
    assert payload["device_id"] == 1
    assert payload["device_name"] == "Pump"
    assert payload["action"] == "1"
    assert payload["days_of_week"] == ["mon", "wed", "fri"]
    schedule_id = payload["id"]

    list_response = client.get("/api/v1/schedules", headers=headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    update_response = client.patch(
        f"/api/v1/schedules/{schedule_id}",
        json={"is_active": False, "end_time": "06:45:00"},
        headers=headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["is_active"] is False
    assert update_response.json()["end_time"] == "06:45:00"

    delete_response = client.delete(f"/api/v1/schedules/{schedule_id}", headers=headers)
    assert delete_response.status_code == 204


def test_schedule_rejects_overlapping_ranges(client):
    token = _login(client, "admin01", "secret123")
    headers = {"Authorization": f"Bearer {token}"}

    first_response = client.post(
        "/api/v1/schedules",
        json={
            "device_id": 1,
            "action": "1",
            "days_of_week": ["mon", "tue"],
            "start_time": "06:00:00",
            "end_time": "06:30:00",
        },
        headers=headers,
    )
    assert first_response.status_code == 201

    overlap_response = client.post(
        "/api/v1/schedules",
        json={
            "device_id": 1,
            "action": "1",
            "days_of_week": ["tue"],
            "start_time": "06:15:00",
            "end_time": "06:45:00",
        },
        headers=headers,
    )

    assert overlap_response.status_code == 409
    assert overlap_response.json()["detail"] == "Schedule overlaps with an existing schedule for this device"
