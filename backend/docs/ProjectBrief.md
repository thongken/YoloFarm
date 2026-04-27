# YoloFarm — Project Brief

> **Last updated:** 2026-04-09
> **Team:** Nhóm 04 — Lê Trần Tấn Phát (2312580), Nguyễn Duy Nhất (2312462), Lê Thành Tiến (2313429)
> **Advisor:** Dương Đức Tín
> **Course:** CO3107 — Đồ Án Đa Ngành (Hướng Trí Tuệ Nhân Tạo)

---

## 1. Project Overview

**YoloFarm** is a full-stack smart agriculture system that enables small-scale farmers to:

- **Monitor** real-time environmental data (temperature, humidity, soil moisture, light) via a web dashboard
- **Control** actuators (water pump, LED light, servo motor) remotely through MQTT
- **Automate** irrigation via time-based schedules and soil-moisture thresholds
- **Diagnose** plant diseases by uploading leaf images to an AI service (ONNX Deep Learning model)
- **Receive** in-app alerts when environmental readings exceed safety thresholds

The system bridges an IoT hardware layer (YoloBit microcontroller + sensors) through Adafruit IO (MQTT Broker) to a central backend, with a responsive web dashboard serving as the primary user interface.

---

## 2. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                          USER (Browser)                              │
│                  React SPA (served from FastAPI)                      │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ HTTP/REST
                             ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     BACKEND (FastAPI)                                 │
│  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌───────────────────┐     │
│  │ Auth API │ │ IoT API  │ │ AI Proxy   │ │ Scheduler/Workers │     │
│  │ (JWT)    │ │ (CRUD)   │ │ API        │ │ (APScheduler)     │     │
│  └──────────┘ └──────────┘ └──────┬─────┘ └────────┬──────────┘     │
│                                   │                │                 │
│  ┌────────────────────────────────┼────────────────┼───────────┐     │
│  │           PostgreSQL (Docker)                               │     │
│  │  users, sensors, readings, devices, commands,               │     │
│  │  schedules, alerts, diagnoses, feedback                     │     │
│  └─────────────────────────────────────────────────────────────┘     │
└────────────────────────────┬──────────────┬─────────────────────────┘
                             │              │
              MQTT publish/  │              │  HTTP (internal Docker
              subscribe      │              │  network)
                             ▼              ▼
                   ┌─────────────┐  ┌──────────────────┐
                   │ Adafruit IO │  │  AI Model Service │
                   │ (MQTT       │  │  (Docker Container)│
                   │  Broker)    │  │  ONNX Runtime      │
                   └──────┬──────┘  └──────────────────┘
                          │
               MQTT pub/sub via WiFi
                          │
                          ▼
                   ┌─────────────┐
                   │  YoloBit    │
                   │  (IoT MCU)  │
                   │  + Sensors  │
                   │  + Actuators│
                   │  + LCD 16x2 │
                   └─────────────┘
```

---

## 3. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Frontend** | React 18 + TypeScript + Vite 6 | SPA, served as static files from FastAPI |
| **UI Components** | Radix UI + shadcn/ui + TailwindCSS 4 | Pre-built component library already in place |
| **Charting** | Recharts | Already a dependency |
| **Backend** | Python 3.11 + FastAPI | REST API, async-capable |
| **ORM / Migrations** | SQLAlchemy 2.0 + Alembic | Type-annotated models |
| **Database** | PostgreSQL 16 (Docker) | Time-series sensor data + relational data |
| **Scheduler** | APScheduler 3.x | Cron-like jobs for schedules & data polling |
| **MQTT Client** | httpx (REST) / paho-mqtt (MQTT) | Communicates with Adafruit IO |
| **Auth** | JWT (python-jose + passlib/bcrypt) | Simple token-based auth |
| **AI Inference** | ONNX Runtime (Docker container) | Separate microservice with FastAPI wrapper |
| **IoT Broker** | Adafruit IO | MQTT + REST API for feed data |
| **IoT Hardware** | YoloBit (ESP32-based) | Connects to Adafruit IO via WiFi directly |
| **Containerization** | Docker + docker-compose | All services (API, DB, AI) in containers |

---

## 4. Adafruit IO Feed Configuration

All feeds are organized under a **single group** named `yolofarm`.

### 4.1 Sensor Feeds (YoloBit → Cloud → Backend)

| Feed Key | Display Name | Data Type | Unit | Direction |
|---|---|---|---|---|
| `yolofarm.temperature` | Nhiệt độ | float | °C | YoloBit → Adafruit IO |
| `yolofarm.humidity` | Độ ẩm không khí | float | % | YoloBit → Adafruit IO |
| `yolofarm.soil-moisture` | Độ ẩm đất | float | % | YoloBit → Adafruit IO |
| `yolofarm.light` | Ánh sáng | float | lux | YoloBit → Adafruit IO |

### 4.2 Actuator Feeds (Backend → Cloud → YoloBit)

| Feed Key | Display Name | Data Type | Values | Direction |
|---|---|---|---|---|
| `yolofarm.pump` | Máy bơm | int | `0` = OFF, `1` = ON | Backend → Adafruit IO → YoloBit |
| `yolofarm.led` | Đèn LED | int | `0` = OFF, `1` = ON | Backend → Adafruit IO → YoloBit |
| `yolofarm.servo` | Servo Motor | int | `0` – `180` (degrees) | Backend → Adafruit IO → YoloBit |

### 4.3 MQTT Topics (derived from feed keys)

```
# Sensor data (subscribe from backend to ingest)
{AIO_USERNAME}/feeds/yolofarm.temperature
{AIO_USERNAME}/feeds/yolofarm.humidity
{AIO_USERNAME}/feeds/yolofarm.soil-moisture
{AIO_USERNAME}/feeds/yolofarm.light

# Actuator commands (publish from backend)
{AIO_USERNAME}/feeds/yolofarm.pump
{AIO_USERNAME}/feeds/yolofarm.led
{AIO_USERNAME}/feeds/yolofarm.servo
```

### 4.4 YoloBit Connection Strategy

The **YoloBit connects directly to Adafruit IO** via WiFi using the built-in MQTT client (MicroPython / OhStem block-based programming). No intermediate gateway PC is needed.

- YoloBit **publishes** sensor readings every ~15 seconds to sensor feeds
- YoloBit **subscribes** to actuator feeds and executes commands immediately
- The **backend polls** Adafruit IO REST API (or subscribes via MQTT) to ingest sensor data into PostgreSQL

---

## 5. AI Model Service Strategy

### 5.1 Architecture: Separate Docker Containers (Option B)

Each AI capability runs in its own isolated Docker container to avoid dependency conflicts and enable independent scaling/updating.

```
┌─────────────────────────────────────────┐
│         docker-compose.yml              │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │  ai-plant-disease                 │  │
│  │  - ONNX Runtime                   │  │
│  │  - FastAPI wrapper                │  │
│  │  - Port: 8001                     │  │
│  │  - Input: 3×640×640 (RGB)         │  │
│  │  - Output: 1 class + confidence   │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │  ai-voice (future)                │  │
│  │  - On-device / TBD               │  │
│  │  - Port: 8002                     │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### 5.2 Plant Disease Model Spec

| Property | Value |
|---|---|
| **Framework** | ONNX (exported) |
| **Input shape** | `(1, 3, 640, 640)` — batch, channels, height, width |
| **Input format** | RGB, float32, normalized [0, 1] |
| **Output** | 1 class label + confidence score |
| **Container port** | `8001` |
| **Endpoint** | `POST /predict` (multipart/form-data with image file) |
| **Response** | `{ "class": "...", "confidence": 0.95, "inference_time_ms": 120 }` |

### 5.3 Backend AI Proxy

The main FastAPI backend acts as a proxy/orchestrator:

1. Receives image upload from frontend
2. Saves image to local filesystem (`./uploads/diagnoses/`)
3. Forwards image to `ai-plant-disease:8001/predict`
4. Stores result + image path in `diagnoses` table
5. Returns result to frontend

---

## 6. User Roles & Permissions

| Role | Can Access |
|---|---|
| **Farmer** (Nông dân) | Overview, Device Control, Alerts, AI Diagnosis, Diagnosis History |
| **Manager** (Quản lý) | All Farmer pages + Schedule, Statistics, Device Management |
| **Admin** | All pages + User Management (approve/create/edit/delete accounts) |

### Registration Flow
- Users **self-register** via the sign-up form
- New accounts are created with `is_active = false`
- An **Admin** reviews and activates accounts (sets `is_active = true`)
- Until activated, users cannot log in

---

## 7. Project Directory Structure

```
YoloFarm/                          # Root workspace
├── DADN_Report_Nhom_4.pdf        # Original project report
├── DADN_Report_Nhom_4.txt        # Transcribed report
├── ProjectBrief.md               # This file
├── Planning.md                   # Implementation plan & checklist
│
├── YoloFarm/                     # FRONTEND (React + Vite)
│   ├── src/
│   │   ├── main.tsx              # Entry point
│   │   ├── app/
│   │   │   ├── App.tsx           # Root component
│   │   │   ├── routes.tsx        # React Router config
│   │   │   ├── pages/            # Page components (12 pages)
│   │   │   ├── components/
│   │   │   │   ├── ui/           # shadcn/ui components (48 files)
│   │   │   │   └── prototype/    # Custom components
│   │   │   └── types/            # TypeScript types
│   │   └── styles/               # CSS files (Tailwind + theme)
│   ├── package.json
│   ├── vite.config.ts
│   └── index.html
│
└── backend/                      # BACKEND (FastAPI)
    ├── app/
    │   ├── main.py               # FastAPI app entry
    │   ├── api/
    │   │   ├── router.py         # API router aggregator
    │   │   ├── deps.py           # Dependency injection
    │   │   └── v1/               # Versioned API endpoints
    │   ├── core/
    │   │   ├── config.py         # Pydantic settings
    │   │   ├── security.py       # JWT + password hashing
    │   │   ├── exceptions.py     # Custom exceptions
    │   │   └── logging.py        # Logging config
    │   ├── db/
    │   │   ├── base.py           # SQLAlchemy Base
    │   │   ├── session.py        # DB session factory
    │   │   ├── models/           # SQLAlchemy ORM models
    │   │   └── repositories/     # Data access layer
    │   ├── schemas/              # Pydantic request/response schemas
    │   ├── services/             # Business logic layer
    │   ├── integrations/
    │   │   └── adafruit/         # Adafruit IO client (MQTT/REST)
    │   ├── workers/
    │   │   ├── scheduler.py      # APScheduler manager
    │   │   └── jobs/             # Scheduled job definitions
    │   └── tests/                # Unit & integration tests
    ├── migrations/               # Alembic migrations
    ├── uploads/                  # Local file storage (images)
    ├── ai-services/              # AI Docker services (NEW)
    │   └── plant-disease/
    │       ├── Dockerfile
    │       ├── app.py            # FastAPI inference server
    │       ├── model/            # ONNX model files
    │       └── requirements.txt
    ├── docker-compose.yml        # All services orchestration
    ├── Dockerfile                # Backend API container
    ├── pyproject.toml
    └── .env.example
```

---

## 8. Data Model (Simplified — No Farm/Plot)

```
users
├── id (PK)
├── username (unique)
├── email (unique)
├── password_hash
├── full_name
├── role (enum: farmer, manager, admin)
├── is_active (default: false → admin activates)
└── created_at

sensors
├── id (PK)
├── sensor_type (enum: temperature, humidity, soil_moisture, light)
├── feed_key (Adafruit IO feed key)
├── name
└── unit

sensor_readings
├── id (PK)
├── sensor_id (FK → sensors)
├── value (float)
└── recorded_at (timestamptz)

devices
├── id (PK)
├── device_type (enum: pump, led, servo)
├── feed_key (Adafruit IO feed key)
├── name
└── current_state (text — "0", "1", "90", etc.)

device_commands
├── id (PK)
├── device_id (FK → devices)
├── command_value (text)
├── status (enum: pending, sent, confirmed, failed)
├── created_by (FK → users)
├── created_at
└── executed_at

schedules
├── id (PK)
├── device_id (FK → devices)
├── action (ON / OFF / value)
├── days_of_week (text — e.g. "mon,tue,wed")
├── start_time (time)
├── end_time (time)
├── is_active
├── created_by (FK → users)
└── created_at

moisture_rules
├── id (PK)
├── device_id (FK → devices, must be pump)
├── threshold_low (float — turn ON below this)
├── threshold_high (float — turn OFF above this)
├── is_active
└── created_by (FK → users)

alert_rules
├── id (PK)
├── sensor_type (enum)
├── condition (enum: above, below)
├── threshold (float)
├── is_active
└── created_by (FK → users)

alerts
├── id (PK)
├── alert_rule_id (FK → alert_rules)
├── sensor_reading_id (FK → sensor_readings)
├── message (text)
├── is_read (bool)
└── created_at

diagnoses
├── id (PK)
├── user_id (FK → users)
├── image_path (local filesystem path)
├── disease_name (text)
├── confidence (float)
├── severity (enum: healthy, mild, moderate, severe)
├── description (text)
├── treatment (text)
├── inference_time_ms (int)
├── created_at
└── updated_at

diagnosis_feedback
├── id (PK)
├── diagnosis_id (FK → diagnoses)
├── user_id (FK → users)
├── is_correct (bool)
├── corrected_label (text, nullable)
└── created_at
```

---

## 9. Key API Endpoints

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Self-register (creates inactive account) |
| POST | `/api/v1/auth/login` | Login → JWT token |
| POST | `/api/v1/auth/logout` | Invalidate session |
| GET | `/api/v1/auth/me` | Current user profile |

### Users (Admin only)
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/users` | List all users |
| PATCH | `/api/v1/users/{id}/activate` | Activate a user |
| PATCH | `/api/v1/users/{id}` | Update user info/role |
| DELETE | `/api/v1/users/{id}` | Delete a user |

### Dashboard
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/dashboard/live` | Latest sensor readings + device states |

### Sensors & Readings
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/metrics/readings` | Historical readings (with bucket, date range) |

### Devices
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/devices` | List all devices with current state |
| POST | `/api/v1/devices/{id}/command` | Send command (publishes to Adafruit IO) |

### Schedules
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/schedules` | List all schedules |
| POST | `/api/v1/schedules` | Create schedule |
| PATCH | `/api/v1/schedules/{id}` | Update schedule |
| DELETE | `/api/v1/schedules/{id}` | Delete schedule |

### Moisture Rules
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/automation/moisture-rules` | List moisture rules |
| POST | `/api/v1/automation/moisture-rules` | Create/update rule |

### Alerts
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/alerts` | List alerts (with read/unread filter) |
| PATCH | `/api/v1/alerts/{id}/read` | Mark alert as read |
| GET | `/api/v1/alerts/rules` | List alert rules |
| POST | `/api/v1/alerts/rules` | Create alert rule |

### AI Diagnosis
| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/diagnoses/analyze` | Upload image → AI result |
| GET | `/api/v1/diagnoses` | Diagnosis history (paginated) |
| GET | `/api/v1/diagnoses/{id}` | Single diagnosis detail |
| POST | `/api/v1/diagnoses/{id}/feedback` | Submit feedback on result |

---

## 10. Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Auth mechanism | JWT (backend-managed) | Simpler than Supabase; everything stays in one codebase |
| Registration model | Self-register + admin approval | Users sign up, admin activates via User Management page |
| Database | PostgreSQL 16 in Docker | Already configured; good for time-series sensor data |
| AI isolation | Separate Docker containers per model | Avoids library conflicts; independent update cycle |
| AI framework | ONNX Runtime | Framework-agnostic inference; fast CPU execution |
| Image storage | Local filesystem (`./uploads/`) | Sufficient for single-machine deployment |
| IoT broker | Adafruit IO (mandatory constraint) | Required by course specifications |
| YoloBit connectivity | Direct WiFi → Adafruit IO MQTT | No gateway PC needed |
| Frontend serving | Static build served from FastAPI | Single deployment unit; simplifies CORS |
| Notification channel | In-app only (dashboard bell icon) | MVP scope — no email/SMS infrastructure needed |
| Farm/Plot entities | Removed | Single YoloBit + single plot for demo |
| Voice recognition (UC14) | On-device (YoloBit firmware) | Out of scope for web backend |
| LCD display (UC15) | YoloBit firmware | Out of scope for web backend |

---

## 11. Environment Variables

```env
# Application
ENV=dev
APP_NAME=YoloFarm Backend
APP_HOST=0.0.0.0
APP_PORT=8000
LOG_LEVEL=INFO

# Database
DATABASE_URL=postgresql+psycopg://yolofarm:yolofarm@postgres:5432/yolofarm

# Auth
JWT_SECRET_KEY=<generate-a-secure-random-key>
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60

# Adafruit IO
ADAFRUIT_IO_USERNAME=<your-username>
ADAFRUIT_IO_KEY=<your-aio-key>
ADAFRUIT_IO_BASE_URL=https://io.adafruit.com/api/v2

# AI Services
AI_PLANT_DISEASE_URL=http://ai-plant-disease:8001

# Scheduler
SCHEDULER_TIMEZONE=Asia/Ho_Chi_Minh

# Upload
UPLOAD_DIR=./uploads
MAX_IMAGE_SIZE_MB=10
```
