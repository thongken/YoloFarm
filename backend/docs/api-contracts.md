# API Contracts (Core MVP, Backend-First)

Base URL: `/api/v1`

## Conventions
- Auth: Bearer JWT in `Authorization: Bearer <token>`.
- Time format: ISO 8601 UTC unless noted.
- Error envelope (non-2xx):

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed",
    "details": {
      "field": "username"
    }
  }
}
```

- Auth failure behavior:
  - `401 unauthorized`: missing/invalid/expired token. Frontend must clear local session and redirect to `/login`.
  - `403 forbidden`: authenticated but role is not allowed.

## Role Enum
- `farmer`
- `manager`
- `admin`

---

## Auth

### POST `/auth/login`
Request:
```json
{
  "username": "farmer01",
  "password": "secret123"
}
```

Response 200:
```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": {
    "id": 12,
    "username": "farmer01",
    "name": "Nguyen Van A",
    "role": "farmer",
    "is_active": true
  }
}
```

### POST `/auth/logout`
Response 200:
```json
{
  "message": "logout success"
}
```

### GET `/auth/me`
Response 200:
```json
{
  "id": 12,
  "username": "farmer01",
  "name": "Nguyen Van A",
  "role": "farmer",
  "is_active": true
}
```

---

## Dashboard

### GET `/dashboard/summary?farm_id=1`
Response 200:
```json
{
  "farm_id": 1,
  "sensors": {
    "temperature": { "value": 28.5, "unit": "C", "recorded_at": "2026-03-25T13:30:00Z" },
    "humidity": { "value": 65.0, "unit": "%", "recorded_at": "2026-03-25T13:30:00Z" },
    "soil_moisture": { "value": 45.0, "unit": "%", "recorded_at": "2026-03-25T13:30:00Z" },
    "light": { "value": 780.0, "unit": "lux", "recorded_at": "2026-03-25T13:30:00Z" }
  },
  "devices": {
    "pump": { "device_id": 2, "is_on": false },
    "led": { "device_id": 3, "is_on": true },
    "servo": { "device_id": 4, "angle": 90 }
  },
  "connectivity": {
    "yolobit_online": true,
    "mqtt_connected": true,
    "adafruit_connected": true
  },
  "active_alerts": 2
}
```

---

## Device Control

### POST `/devices/{device_id}/commands`
Request:
```json
{
  "device": "pump",
  "action": "on",
  "value": null
}
```

`action`:
- pump/led: `on|off`
- servo: `set_angle` with `value` (0-180)

Response 202:
```json
{
  "command_id": 1501,
  "device_id": 2,
  "status": "created",
  "created_at": "2026-03-25T13:31:01Z"
}
```

### GET `/devices/{device_id}/state`
Response 200:
```json
{
  "device_id": 2,
  "device": "pump",
  "is_on": true,
  "servo_angle": null,
  "updated_at": "2026-03-25T13:31:03Z"
}
```

### GET `/devices?farm_id=1`
Response 200:
```json
[
  {
    "id": 2,
    "name": "Yolobit Vuon A",
    "device_code": "YB-001-A2F3",
    "location": "Khu A",
    "status": "online",
    "last_seen_at": "2026-03-25T13:30:55Z",
    "firmware_version": "v2.1.3",
    "sensors": ["temperature", "humidity", "soil_moisture", "light"]
  }
]
```

### POST `/devices`
### PATCH `/devices/{id}`
### DELETE `/devices/{id}`
- Manager/Admin only.

---

## Automation

## Schedules

### GET `/automation/schedules?farm_id=1`
### POST `/automation/schedules`
Request:
```json
{
  "device_id": 2,
  "start_time": "06:00",
  "end_time": "06:30",
  "weekdays": ["Mon", "Wed", "Fri"],
  "desired_state": "on",
  "enabled": true
}
```

Response 201:
```json
{
  "id": 11,
  "device_id": 2,
  "start_time": "06:00",
  "end_time": "06:30",
  "weekdays": ["Mon", "Wed", "Fri"],
  "desired_state": "on",
  "enabled": true
}
```

### PATCH `/automation/schedules/{id}`
### DELETE `/automation/schedules/{id}`

## Soil Threshold

### GET `/automation/soil-threshold?plot_id=1`
### POST `/automation/soil-threshold`
Request:
```json
{
  "plot_id": 1,
  "lower_threshold": 30,
  "upper_threshold": 70,
  "enabled": true
}
```

### PATCH `/automation/soil-threshold/{id}`

---

## Metrics / Statistics

### GET `/metrics/readings?sensor_type=temperature&from=2026-03-24T00:00:00Z&to=2026-03-25T00:00:00Z&bucket=1h&farm_id=1`
Response 200:
```json
{
  "series": [
    { "timestamp": "2026-03-24T00:00:00Z", "temperature": 24.0 },
    { "timestamp": "2026-03-24T01:00:00Z", "temperature": 23.6 }
  ],
  "summary": {
    "avg": 28.2,
    "min": 22.4,
    "max": 34.1,
    "trend_delta_pct": 2.1
  }
}
```

Query params:
- `sensor_type`: `temperature|humidity|soil_moisture|light`
- `from`, `to`: ISO datetime
- `bucket`: `5m|15m|1h|1d|1w`
- `farm_id`: integer

---

## Alerts

## Rules
### GET `/alerts/rules?farm_id=1`
### POST `/alerts/rules`
Request:
```json
{
  "sensor_type": "temperature",
  "min_value": 15,
  "max_value": 35,
  "enabled": true
}
```

### PATCH `/alerts/rules/{id}`

## Alert Events
### GET `/alerts?farm_id=1&status=open&limit=50`
Response 200:
```json
[
  {
    "id": 100,
    "sensor_type": "temperature",
    "message": "Temperature above threshold",
    "value": 36.2,
    "severity": "danger",
    "status": "open",
    "created_at": "2026-03-25T13:33:12Z"
  }
]
```

### POST `/alerts/{id}/ack`
Response 200:
```json
{
  "id": 100,
  "status": "acked",
  "acked_at": "2026-03-25T13:34:00Z"
}
```

---

## Users (Admin)

### GET `/users?role=farmer&search=nguyen&page=1&page_size=20`
Response 200:
```json
{
  "items": [
    {
      "id": 12,
      "name": "Nguyen Van A",
      "username": "farmer01",
      "email": "farmer01@example.com",
      "role": "farmer",
      "status": "active",
      "created_at": "2026-01-15T00:00:00Z",
      "last_login_at": "2026-03-25T12:45:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 20
}
```

### POST `/users`
Request:
```json
{
  "name": "Tran Thi B",
  "username": "manager01",
  "email": "manager01@example.com",
  "password": "secret123",
  "role": "manager"
}
```

### PATCH `/users/{id}`
### DELETE `/users/{id}`

---

## AI Endpoints
- Not part of Core MVP integration.
- Frontend AI pages remain mock in this phase.
- Reserved for Phase 2:
  - `POST /ai/diagnosis`
  - `GET /ai/diagnosis-history`
  - `POST /ai/diagnosis/{id}/feedback`
