def test_register_creates_inactive_farmer_account(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "username": "newfarmer01",
            "email": "newfarmer01@example.com",
            "password": "secret123",
            "full_name": "New Farmer",
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["username"] == "newfarmer01"
    assert payload["email"] == "newfarmer01@example.com"
    assert payload["full_name"] == "New Farmer"
    assert payload["role"] == "farmer"
    assert payload["is_active"] is False


def test_login_success_returns_token_and_user(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "secret123"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["access_token"]
    assert payload["token_type"] == "bearer"
    assert payload["user"]["username"] == "admin01"
    assert payload["user"]["role"] == "admin"
    assert payload["user"]["is_active"] is True


def test_login_rejects_invalid_credentials(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "wrong-password"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid username or password"


def test_login_rejects_inactive_user(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"username": "disabled01", "password": "secret123"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Account is pending approval. Please contact an administrator."


def test_get_me_returns_authenticated_profile(client):
    login_response = client.post(
        "/api/v1/auth/login",
        json={"username": "admin01", "password": "secret123"},
    )
    token = login_response.json()["access_token"]

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["username"] == "admin01"
    assert payload["role"] == "admin"


def test_get_me_requires_valid_token(client):
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid authentication credentials"
