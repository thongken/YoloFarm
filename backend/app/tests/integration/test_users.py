def _login(client, username: str, password: str) -> str:
    response = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_list_users_requires_admin_role(client):
    token = _login(client, "farmer01", "secret123")

    response = client.get(
        "/api/v1/users",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Insufficient permissions"


def test_admin_can_list_and_update_users(client):
    token = _login(client, "admin01", "secret123")

    list_response = client.get(
        "/api/v1/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert list_response.status_code == 200
    users = list_response.json()
    farmer = next(user for user in users if user["username"] == "farmer01")

    update_response = client.patch(
        f"/api/v1/users/{farmer['id']}",
        json={
            "full_name": "Updated Farmer",
            "email": "updated-farmer@example.com",
            "role": "manager",
            "is_active": False,
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert update_response.status_code == 200
    payload = update_response.json()
    assert payload["full_name"] == "Updated Farmer"
    assert payload["email"] == "updated-farmer@example.com"
    assert payload["role"] == "manager"
    assert payload["is_active"] is False


def test_admin_cannot_delete_own_account(client):
    token = _login(client, "admin01", "secret123")
    users = client.get(
        "/api/v1/users",
        headers={"Authorization": f"Bearer {token}"},
    ).json()
    admin = next(user for user in users if user["username"] == "admin01")

    response = client.delete(
        f"/api/v1/users/{admin['id']}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "You cannot delete your own account"
