# YoloFarm — Implementation Plan & Checklist

> **Timeline:** 2-day MVP + 4-week full build
> **Reference:** [ProjectBrief.md](./ProjectBrief.md) for architecture, data model, and design decisions
> **Convention:** `[ ]` = todo, `[/]` = in progress, `[x]` = done

---

## Phase 0: Project Setup & Cleanup (Day 1 — First 2 hours)

### 0.1 Backend Cleanup
> The existing backend has mostly empty stubs and some potentially corrupted docs/code.
> Wipe the internals and rebuild with the correct data model.

- [ ] Delete all files inside `backend/app/api/v1/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/services/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/schemas/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/db/models/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/db/repositories/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/integrations/adafruit/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/app/workers/jobs/` (keep `__init__.py`)
- [ ] Delete all files inside `backend/docs/`
- [ ] Delete all files inside `backend/migrations/versions/`
- [ ] Keep: `backend/app/main.py`, `backend/app/core/`, `backend/app/api/deps.py`, `backend/app/api/router.py`, `backend/app/db/base.py`, `backend/app/db/session.py`, `backend/app/workers/scheduler.py`
- [ ] Update `backend/.env.example` with new environment variables (see ProjectBrief §11)
- [ ] Create `backend/.env` from `.env.example` with real values

### 0.2 Docker Environment
- [ ] Update `backend/docker-compose.yml` to include all services:
  - `api` (FastAPI backend)
  - `postgres` (PostgreSQL 16)
  - `redis` (Redis 7 — keep for future use / caching)
  - `ai-plant-disease` (ONNX inference service)
- [ ] Test `docker-compose up postgres redis` — verify DB is accessible
- [ ] Create `backend/uploads/` directory and `backend/uploads/diagnoses/` subdirectory

### 0.3 Frontend Preparation
- [ ] Add API client utility: `YoloFarm/src/app/lib/api.ts`
  - Base URL config (reads from env or defaults to `/api`)
  - `fetchWithAuth()` wrapper that injects JWT from localStorage
  - Error handling helpers
- [ ] Add auth context/hook: `YoloFarm/src/app/hooks/useAuth.ts`
  - Login, logout, register functions
  - Current user state
  - Token management

---

## Phase 1: MVP Sprint (2 Days)

### Target Use Cases for MVP:
1. **UC01** — Login / Logout
2. **UC03** — Dashboard Overview (live sensor data + device states)
3. **UC04** — Sensor Data Sync (Adafruit IO → Backend → Frontend)
4. **UC05** — Remote Device Control (Frontend → Backend → Adafruit IO)
5. **UC11** — AI Plant Disease Diagnosis

---

### 1.1 Database Models (Day 1 — 2 hours)

> File: `backend/app/db/models/`

- [ ] **`user.py`** — User model
  ```
  id, username, email, password_hash, full_name,
  role (enum: farmer/manager/admin),
  is_active (default: false), created_at
  ```
  - Remove the separate `Role` and `UserRoleMap` tables
  - Role is now a simple string/enum column on User

- [ ] **`sensor.py`** — Sensor model
  ```
  id, sensor_type (enum), feed_key, name, unit
  ```

- [ ] **`sensor_reading.py`** — SensorReading model
  ```
  id, sensor_id (FK), value (float), recorded_at (timestamptz)
  ```
  - Index on `(sensor_id, recorded_at)` for time-range queries

- [ ] **`device.py`** — Device model
  ```
  id, device_type (enum), feed_key, name, current_state (text)
  ```

- [ ] **`device_command.py`** — DeviceCommand model
  ```
  id, device_id (FK), command_value, status (enum),
  created_by (FK → users), created_at, executed_at
  ```

- [ ] **`diagnosis.py`** — Diagnosis model (for UC11)
  ```
  id, user_id (FK), image_path, disease_name, confidence,
  severity (enum), description, treatment,
  inference_time_ms, created_at
  ```

- [ ] **`__init__.py`** — Re-export all models

- [ ] Remove old models: `farm.py`, `role.py`, `alert.py`, `schedule.py` (will rebuild alert/schedule in Phase 2)

- [ ] Run initial Alembic migration:
  ```bash
  alembic revision --autogenerate -m "initial_mvp_schema"
  alembic upgrade head
  ```

- [ ] Create seed script `backend/scripts/seed.py`:
  - 1 admin user (username: `admin`, password: `admin123`, is_active: true)
  - 4 sensors (temperature, humidity, soil_moisture, light) with correct feed keys
  - 3 devices (pump, led, servo) with correct feed keys

---

### 1.2 Pydantic Schemas (Day 1 — 1 hour)

> File: `backend/app/schemas/`

- [ ] **`auth.py`**
  - `RegisterRequest(username, email, password, full_name)`
  - `LoginRequest(username, password)`
  - `TokenResponse(access_token, token_type, user: UserOut)`

- [ ] **`user.py`**
  - `UserOut(id, username, email, full_name, role, is_active)`

- [ ] **`dashboard.py`**
  - `SensorLive(sensor_type, value, unit, recorded_at)`
  - `DeviceLive(device_type, name, current_state)`
  - `DashboardLiveResponse(sensors: list[SensorLive], devices: list[DeviceLive])`

- [ ] **`command.py`**
  - `DeviceCommandCreate(command_value: str)`
  - `DeviceCommandOut(id, device_id, command_value, status, created_at)`

- [ ] **`reading.py`**
  - Keep existing: `ReadingSeriesPoint`, `ReadingsSummary`, `ReadingsResponse`

- [ ] **`diagnosis.py`**
  - `DiagnosisOut(id, image_url, disease_name, confidence, severity, description, treatment, inference_time_ms, created_at)`
  - `DiagnosisListOut(items: list[DiagnosisOut], total: int)`

---

### 1.3 Core: Auth & Security (Day 1 — 1 hour)

> File: `backend/app/core/security.py` — already partially built

- [ ] Verify `hash_password()` and `verify_password()` work correctly
- [ ] Verify `create_access_token()` and `decode_access_token()` work correctly
- [ ] Update `backend/app/api/deps.py`:
  - `get_db` — DB session dependency (exists, verify)
  - `get_current_user` — Extract JWT from `Authorization: Bearer <token>`, decode, fetch user
  - `require_role(roles: list[str])` — Role-checking dependency

---

### 1.4 Adafruit IO Integration (Day 1 — 2 hours)

> File: `backend/app/integrations/adafruit/`

- [ ] **`client.py`** — Adafruit IO REST client
  ```python
  class AdafruitIOClient:
      def __init__(self, username: str, key: str, base_url: str):
          ...

      async def get_feed_last_value(self, feed_key: str) -> dict:
          """GET /feeds/{feed_key}/data/last"""

      async def get_feed_data(self, feed_key: str, start_time: str, end_time: str) -> list[dict]:
          """GET /feeds/{feed_key}/data"""

      async def publish_to_feed(self, feed_key: str, value: str) -> dict:
          """POST /feeds/{feed_key}/data  {value: ...}"""
  ```
  - Uses `httpx.AsyncClient` with proper headers (`X-AIO-Key`)

- [ ] **`parser.py`** — Parse Adafruit IO responses into domain objects
  - `parse_sensor_reading(feed_data: dict) -> (value: float, recorded_at: datetime)`

- [ ] **`publisher.py`** — Convenience functions for publishing commands
  - `publish_device_command(feed_key: str, value: str)`

---

### 1.5 Services (Day 1 — 2 hours)

> File: `backend/app/services/`

- [ ] **`auth_service.py`** — Authentication logic
  - `register(data: RegisterRequest) -> UserOut` — Create user with `is_active=false`
  - `authenticate(username, password) -> User` — Validate credentials
  - `get_user_by_id(user_id) -> User`

- [ ] **`dashboard_service.py`** — Dashboard aggregation
  - `get_live_data() -> DashboardLiveResponse`
    1. For each sensor: call Adafruit IO `get_feed_last_value()`
    2. For each device: read `current_state` from DB
    3. Return combined response

- [ ] **`command_service.py`** — Device command orchestration
  - `send_command(device_id, command_value, user_id) -> DeviceCommandOut`
    1. Lookup device and its `feed_key`
    2. Publish to Adafruit IO via `AdafruitIOClient.publish_to_feed()`
    3. Save command record to DB with status `sent`
    4. Update device `current_state` in DB
    5. Return command record

- [ ] **`ingest_service.py`** — Sensor data ingestion
  - `sync_all_sensors()` — Called by scheduler job
    1. For each sensor: call Adafruit IO REST API to get recent data
    2. Filter out duplicates (avoid re-inserting readings)
    3. Bulk insert new readings into `sensor_readings`

- [ ] **`diagnosis_service.py`** — AI diagnosis orchestration
  - `analyze_image(image_file, user_id) -> DiagnosisOut`
    1. Save image to `./uploads/diagnoses/{uuid}.jpg`
    2. Forward image to AI service: `POST http://ai-plant-disease:8001/predict`
    3. Parse AI response
    4. Save diagnosis record to DB
    5. Return result

---

### 1.6 API Endpoints (Day 1 — 2 hours)

> File: `backend/app/api/v1/`

- [ ] **`auth.py`** — Auth routes
  - `POST /api/v1/auth/register` — Register new user
  - `POST /api/v1/auth/login` — Login, return JWT
  - `POST /api/v1/auth/logout` — (stateless JWT, just return success)
  - `GET /api/v1/auth/me` — Get current user (requires auth)

- [ ] **`dashboard.py`** — Dashboard routes
  - `GET /api/v1/dashboard/live` — Live sensor + device data

- [ ] **`devices.py`** — Device control routes
  - `GET /api/v1/devices` — List all devices with current state
  - `POST /api/v1/devices/{device_id}/command` — Send device command

- [ ] **`metrics.py`** — Sensor data routes (update existing)
  - `GET /api/v1/metrics/readings` — Historical readings with bucketing

- [ ] **`diagnoses.py`** — AI diagnosis routes
  - `POST /api/v1/diagnoses/analyze` — Upload image, get AI result
  - `GET /api/v1/diagnoses` — List diagnosis history (paginated)
  - `GET /api/v1/diagnoses/{id}` — Single diagnosis detail

- [ ] Update `backend/app/api/router.py` to include all new routers

---

### 1.7 Scheduled Jobs (Day 1 — 30 min)

> File: `backend/app/workers/jobs/`

- [ ] **`sync_ingest_job.py`** — Runs every 30 seconds
  - Calls `IngestService.sync_all_sensors()`
  - Pulls latest sensor data from Adafruit IO into PostgreSQL

- [ ] Update `backend/app/workers/scheduler.py`:
  - Register the ingest sync job on startup

---

### 1.8 AI Plant Disease Service (Day 1 — 2 hours)

> Directory: `backend/ai-services/plant-disease/`

- [ ] Create directory structure:
  ```
  ai-services/plant-disease/
  ├── Dockerfile
  ├── app.py
  ├── requirements.txt
  └── model/
      └── (placeholder.onnx or README for model placement)
  ```

- [ ] **`Dockerfile`**:
  ```dockerfile
  FROM python:3.11-slim
  WORKDIR /app
  COPY requirements.txt .
  RUN pip install --no-cache-dir -r requirements.txt
  COPY . .
  EXPOSE 8001
  CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8001"]
  ```

- [ ] **`requirements.txt`**:
  ```
  fastapi>=0.116.0
  uvicorn[standard]>=0.35.0
  onnxruntime>=1.19.0
  Pillow>=10.4.0
  numpy>=2.0.0
  python-multipart>=0.0.9
  ```

- [ ] **`app.py`** — FastAPI inference server:
  - `POST /predict` endpoint
    1. Accept `multipart/form-data` with `file` field
    2. Read image with PIL, resize to 640×640
    3. Convert to numpy array `(1, 3, 640, 640)`, float32, normalize [0,1]
    4. Run ONNX Runtime inference session
    5. Post-process output → class name + confidence
    6. Return JSON: `{ "class", "confidence", "inference_time_ms" }`
  - `GET /health` — Health check
  - If model file is missing, return a mock response with a warning flag
    (allows testing flow without a real model)

- [ ] **`model/README.md`** — Instructions for placing the ONNX model file

- [ ] Add `ai-plant-disease` service to `docker-compose.yml`:
  ```yaml
  ai-plant-disease:
    build:
      context: ./ai-services/plant-disease
    container_name: yolofarm-ai-plant-disease
    ports:
      - "8001:8001"
    volumes:
      - ./ai-services/plant-disease/model:/app/model
  ```

---

### 1.9 Frontend Integration (Day 2 — Full Day)

#### 1.9.1 API Client & Auth Layer (2 hours)
- [ ] Create `YoloFarm/src/app/lib/api.ts`:
  - `API_BASE_URL` constant
  - `apiClient.get()`, `apiClient.post()`, `apiClient.patch()`, `apiClient.delete()`
  - Automatic `Authorization: Bearer <token>` injection
  - 401 response → auto-redirect to `/login`

- [ ] Create `YoloFarm/src/app/hooks/useAuth.ts`:
  - `login(username, password)` → call `/api/v1/auth/login`, store token + user
  - `register(data)` → call `/api/v1/auth/register`
  - `logout()` → clear storage, redirect
  - `user` state from localStorage
  - `isAuthenticated` computed

- [ ] Update `Login.tsx`:
  - Wire login form to `useAuth().login()`
  - Wire signup form to `useAuth().register()`
  - Show "Account pending approval" message after signup
  - Remove mock authentication

#### 1.9.2 Dashboard / Overview Page (2 hours)
- [ ] Update `Overview.tsx`:
  - Replace `setInterval` mock data with API call to `GET /api/v1/dashboard/live`
  - Poll every 10 seconds
  - Display real sensor readings and device states
  - Show connection error state if API fails

#### 1.9.3 Device Control Page (1.5 hours)
- [ ] Update `DeviceControl.tsx`:
  - Replace mock toggle handlers with API calls to `POST /api/v1/devices/{id}/command`
  - Load initial device states from `GET /api/v1/devices`
  - Show pending/loading state while command is being sent
  - Show success/error toast from real API response

#### 1.9.4 AI Disease Page (2 hours)
- [ ] Update `AIDisease.tsx`:
  - Replace mock `setTimeout` analysis with actual API call:
    `POST /api/v1/diagnoses/analyze` (multipart/form-data)
  - Show real AI result (disease name, confidence, severity)
  - Wire "Lưu kết quả" button (already saved on analysis)
  - Handle error cases (model unavailable, bad image)

#### 1.9.5 Build & Serve from Backend (1 hour)
- [ ] Update `YoloFarm/vite.config.ts`:
  - Add `proxy` for dev: proxy `/api` to `http://localhost:8000`
- [ ] Add build script to deploy frontend:
  - `cd YoloFarm && npm run build`
  - Copy `YoloFarm/dist/` to `backend/static/`
- [ ] Update `backend/app/main.py`:
  - Mount `StaticFiles` at `/` to serve the built frontend
  - Catch-all route for SPA client-side routing
- [ ] Add CORS middleware to FastAPI (for dev mode)

#### 1.9.6 MVP Integration Test (1 hour)
- [ ] `docker-compose up` — All services start
- [ ] Navigate to `http://localhost:8000`
- [ ] Register a new user → see "pending" message
- [ ] Login as admin → see dashboard
- [ ] Dashboard shows live sensor data (or mock if no YoloBit)
- [ ] Toggle pump/LED → verify command hits Adafruit IO
- [ ] Upload plant image → get AI result (mock if no model)

---

## Phase 2: Full Build (Weeks 1–4)

---

### Week 1: Scheduling, Automation & Statistics

#### 2.1 Database Models — Schedules & Automation
- [ ] **`schedule.py`** — IrrigationSchedule model
  ```
  id, device_id (FK), action, days_of_week, start_time, end_time,
  is_active, created_by (FK), created_at
  ```
- [ ] **`moisture_rule.py`** — SoilMoistureRule model
  ```
  id, device_id (FK), threshold_low, threshold_high,
  is_active, created_by (FK)
  ```
- [ ] Run Alembic migration

#### 2.2 Schemas — Schedules & Automation
- [ ] **`schedule.py`**
  - `ScheduleCreate(device_id, action, days_of_week, start_time, end_time)`
  - `ScheduleUpdate(action?, days_of_week?, start_time?, end_time?, is_active?)`
  - `ScheduleOut(id, device_id, device_name, action, days_of_week, start_time, end_time, is_active, created_at)`
- [ ] **`automation.py`**
  - `MoistureRuleCreate(device_id, threshold_low, threshold_high)`
  - `MoistureRuleOut(id, device_id, threshold_low, threshold_high, is_active)`

#### 2.3 Services — UC06 Schedule & UC06.2 Auto-Irrigation
- [ ] **`schedule_service.py`**
  - CRUD operations for schedules
  - Validation: no overlapping schedules for same device
  - On create/update: register/update APScheduler job

- [ ] **`automation_service.py`**
  - CRUD for moisture rules
  - `evaluate_moisture_rules()` — Called by scheduler every 30s:
    1. Get latest soil moisture reading
    2. For each active rule: if moisture < `threshold_low` → turn ON pump
    3. If moisture > `threshold_high` → turn OFF pump
    4. Use `CommandService` to actually send commands

#### 2.4 Scheduled Jobs — UC06 & UC06.2
- [ ] **`run_schedule_job.py`**
  - Runs every minute
  - Check all active schedules
  - If current time matches schedule → send command via `CommandService`
- [ ] **`evaluate_moisture_job.py`**
  - Runs every 30 seconds (after sensor sync)
  - Calls `AutomationService.evaluate_moisture_rules()`

#### 2.5 API Endpoints — Schedules & Automation
- [ ] **`schedules.py`** — `backend/app/api/v1/schedules.py`
  - `GET /api/v1/schedules`
  - `POST /api/v1/schedules`
  - `PATCH /api/v1/schedules/{id}`
  - `DELETE /api/v1/schedules/{id}`
- [ ] **`automation.py`** — `backend/app/api/v1/automation.py`
  - `GET /api/v1/automation/moisture-rules`
  - `POST /api/v1/automation/moisture-rules`
  - `PATCH /api/v1/automation/moisture-rules/{id}`
  - `DELETE /api/v1/automation/moisture-rules/{id}`

#### 2.6 Frontend — UC06 Schedule Page
- [ ] Update `Schedule.tsx`:
  - Load schedules from `GET /api/v1/schedules`
  - Add schedule form (device selector, time picker, day checkboxes)
  - Edit/delete schedule buttons
  - Toggle schedule active/inactive
  - Replace all mock data

#### 2.7 Frontend — UC06.2 Auto-Irrigation Settings
- [ ] Add moisture rule configuration to `Schedule.tsx` or `DeviceControl.tsx`:
  - Slider/inputs for threshold_low and threshold_high
  - Save button wired to API
  - Show current moisture value for reference

#### 2.8 Frontend — UC07 Statistics Page
- [ ] Update `Statistics.tsx`:
  - Wire to `GET /api/v1/metrics/readings` with real parameters
  - Sensor type selector (temperature, humidity, soil_moisture, light)
  - Date range picker (from/to)
  - Bucket selector (5m, 15m, 1h, 1d, 1w)
  - Recharts line chart rendering real data
  - Summary stats display (avg, min, max, trend)

---

### Week 2: Alerts, User Management & Diagnosis History

#### 2.9 Database Models — Alerts
- [ ] **`alert_rule.py`** — AlertRule model
  ```
  id, sensor_type (enum), condition (above/below), threshold,
  is_active, created_by (FK)
  ```
- [ ] **`alert.py`** — Alert model
  ```
  id, alert_rule_id (FK), sensor_reading_id (FK),
  message, is_read, created_at
  ```
- [ ] Run Alembic migration

#### 2.10 Services — UC08 Alerts
- [ ] **`alert_service.py`**
  - `create_rule(data) -> AlertRuleOut`
  - `list_rules() -> list[AlertRuleOut]`
  - `list_alerts(is_read: bool | None) -> list[AlertOut]`
  - `mark_as_read(alert_id)`
  - `evaluate_alerts()` — Called by scheduler:
    1. Get latest sensor readings
    2. For each active rule: check if reading violates threshold
    3. If violation → create alert with deduplication (don't repeat same alert within 5 min)
    4. Mark alert as unread

#### 2.11 Scheduled Job — Alert Evaluation
- [ ] **`evaluate_alerts_job.py`**
  - Runs after every sensor sync (every 30 seconds)
  - Calls `AlertService.evaluate_alerts()`

#### 2.12 API Endpoints — Alerts
- [ ] **`alerts.py`** — `backend/app/api/v1/alerts.py`
  - `GET /api/v1/alerts` — List alerts (filterable by is_read)
  - `GET /api/v1/alerts/unread-count` — Count of unread alerts
  - `PATCH /api/v1/alerts/{id}/read` — Mark as read
  - `POST /api/v1/alerts/mark-all-read` — Mark all as read
  - `GET /api/v1/alerts/rules` — List alert rules
  - `POST /api/v1/alerts/rules` — Create alert rule
  - `PATCH /api/v1/alerts/rules/{id}` — Update alert rule
  - `DELETE /api/v1/alerts/rules/{id}` — Delete alert rule

#### 2.13 Frontend — UC08 Alerts Page
- [ ] Update `Alerts.tsx`:
  - Load alerts from `GET /api/v1/alerts`
  - Show unread count badge in sidebar (Dashboard.tsx)
  - Mark as read on click
  - "Mark all as read" button
  - Alert rules management section (create/edit/delete rules)
  - Replace all mock data

#### 2.14 API Endpoints — User Management (Admin)
- [ ] **`users.py`** — `backend/app/api/v1/users.py`
  - `GET /api/v1/users` — List all users (admin only)
  - `PATCH /api/v1/users/{id}` — Update user (role, name, email)
  - `PATCH /api/v1/users/{id}/activate` — Activate user
  - `PATCH /api/v1/users/{id}/deactivate` — Deactivate user
  - `DELETE /api/v1/users/{id}` — Delete user
  - All endpoints require admin role

#### 2.15 Frontend — UC02 User Management Page
- [ ] Update `UserManagement.tsx`:
  - Load users from `GET /api/v1/users`
  - Show pending (inactive) users at top with Activate button
  - Edit user dialog (change role, name)
  - Delete user with confirmation
  - Search/filter by role, name, status
  - Replace all mock data

#### 2.16 Frontend — UC12 Diagnosis History Page
- [ ] Update `DiagnosisHistory.tsx`:
  - Load from `GET /api/v1/diagnoses` (paginated)
  - Grid/list view of past diagnoses (thumbnail, disease name, date, confidence)
  - Click to view full detail (full image, all diagnosis info)
  - Filter by date range, disease type
  - Replace all mock data

---

### Week 3: AI Feedback, Device Management & Polish

#### 2.17 Database Models — Diagnosis Feedback
- [ ] **`diagnosis_feedback.py`** — DiagnosisFeedback model
  ```
  id, diagnosis_id (FK), user_id (FK), is_correct, corrected_label, created_at
  ```
- [ ] Run Alembic migration

#### 2.18 Services & API — UC13 AI Feedback
- [ ] **`diagnosis_service.py`** — Add feedback methods:
  - `submit_feedback(diagnosis_id, user_id, is_correct, corrected_label)`
  - `get_feedback_stats()` — Aggregate accuracy stats

- [ ] **`diagnoses.py`** — Add feedback endpoint:
  - `POST /api/v1/diagnoses/{id}/feedback` — Submit feedback

#### 2.19 Frontend — UC13 AI Feedback
- [ ] Update `AIDisease.tsx` — After diagnosis result:
  - Add "Đúng" / "Sai" feedback buttons
  - If "Sai": show dropdown to select correct label
  - Submit feedback to API
  - Show "Cảm ơn phản hồi" message

#### 2.20 Frontend — Device Management Page
- [ ] Update `DeviceManagement.tsx`:
  - Show all devices with their current state, feed key, type
  - Show connection status (based on last data timestamp)
  - Show device command history (last N commands)
  - Replace all mock data

#### 2.21 Voice Recognition — UC14
> This is handled on-device by YoloBit. The web frontend can optionally use the
> Web Speech API for convenience, but this is low priority.

- [ ] (Optional) Add voice control button to `DeviceControl.tsx`
  - Use `window.SpeechRecognition` (Web Speech API)
  - Parse Vietnamese commands: "Bật máy bơm", "Tắt đèn", etc.
  - Map to device commands and call the existing command API
  - This is browser-native, no backend work needed

#### 2.22 UI/UX Polish
- [ ] Review all pages for consistent styling
- [ ] Add loading skeletons for all data-fetching pages
- [ ] Add error boundary / fallback UI
- [ ] Ensure responsive design works on mobile
- [ ] Add proper 404 page content
- [ ] Add favicon and app title

---

### Week 4: Testing, Optimization & Documentation

#### 2.23 Backend Tests
- [ ] **Unit tests** — `backend/app/tests/`
  - `test_auth_service.py` — Registration, login, password hashing
  - `test_command_service.py` — Command creation and Adafruit IO publishing
  - `test_reading_service.py` — Readings bucketing and summary
  - `test_diagnosis_service.py` — Image upload and AI proxying
  - `test_alert_service.py` — Alert rule evaluation and deduplication
  - `test_schedule_service.py` — Schedule validation and overlap detection

- [ ] **Integration tests**
  - `test_api_auth.py` — Full auth flow (register → login → me)
  - `test_api_devices.py` — Device command flow
  - `test_api_diagnoses.py` — Image upload → AI result flow

#### 2.24 Frontend Build & Deployment
- [ ] Create production build script:
  ```bash
  cd YoloFarm && npm run build
  cp -r dist/ ../backend/static/
  ```
- [ ] Verify FastAPI serves SPA correctly (all routes → index.html)
- [ ] Test full docker-compose deployment:
  ```bash
  docker-compose up --build
  ```
- [ ] Verify all services start and communicate

#### 2.25 Documentation
- [ ] Update `backend/README.md`:
  - Setup instructions (Docker, env file, migrations)
  - API documentation link (FastAPI auto-docs at `/docs`)
  - Development workflow
- [ ] Update `YoloFarm/README.md`:
  - Frontend development setup
  - Build and deploy instructions
- [ ] Create `backend/docs/api-contracts.md`:
  - Auto-generate from FastAPI OpenAPI schema
  - Or link to `/docs` endpoint

#### 2.26 YoloBit Integration Testing
- [ ] Create Adafruit IO group and feeds
- [ ] Configure YoloBit firmware with Adafruit IO credentials
- [ ] Test sensor data flow: YoloBit → Adafruit IO → Backend → Frontend
- [ ] Test command flow: Frontend → Backend → Adafruit IO → YoloBit
- [ ] Test scheduled commands
- [ ] Test moisture-based auto-irrigation
- [ ] Test alert generation

---

## Appendix A: File-by-File Changes Summary

### Backend — New Files
| File | Purpose |
|---|---|
| `app/db/models/diagnosis.py` | Diagnosis ORM model |
| `app/db/models/diagnosis_feedback.py` | Feedback ORM model |
| `app/db/models/moisture_rule.py` | Moisture rule ORM model |
| `app/db/models/alert_rule.py` | Alert rule ORM model |
| `app/db/models/alert.py` | Alert ORM model |
| `app/db/repositories/diagnoses.py` | Diagnosis data access |
| `app/db/repositories/devices.py` | Device data access |
| `app/db/repositories/schedules.py` | Schedule data access |
| `app/db/repositories/alerts.py` | Alert data access |
| `app/schemas/diagnosis.py` | Diagnosis Pydantic schemas |
| `app/schemas/schedule.py` | Schedule Pydantic schemas |
| `app/schemas/automation.py` | Automation Pydantic schemas |
| `app/schemas/alert.py` | Alert Pydantic schemas |
| `app/services/diagnosis_service.py` | AI diagnosis orchestration |
| `app/services/automation_service.py` | Moisture rule evaluation |
| `app/api/v1/diagnoses.py` | Diagnosis API routes |
| `app/api/v1/schedules.py` | Schedule API routes |
| `ai-services/plant-disease/` | Complete AI service |
| `scripts/seed.py` | Database seeder |
| `uploads/` | Image upload directory |

### Backend — Modified Files
| File | Change |
|---|---|
| `app/main.py` | Add static file serving, CORS |
| `app/core/config.py` | Add AI service URL, upload dir settings |
| `app/api/router.py` | Add new routers (diagnoses, schedules) |
| `app/api/deps.py` | Add role-checking dependency |
| `app/api/v1/auth.py` | Add register endpoint |
| `app/api/v1/users.py` | Full admin CRUD |
| `app/api/v1/devices.py` | Real command sending |
| `app/api/v1/dashboard.py` | Real Adafruit IO data |
| `app/api/v1/metrics.py` | Keep, verify working |
| `app/api/v1/alerts.py` | Full alert management |
| `app/api/v1/automation.py` | Moisture rules |
| `docker-compose.yml` | Add AI service |
| `.env.example` | New variables |

### Frontend — Modified Files
| File | Change |
|---|---|
| `src/app/pages/Login.tsx` | Real API auth |
| `src/app/pages/Dashboard.tsx` | Unread alert badge |
| `src/app/pages/Overview.tsx` | Real sensor data |
| `src/app/pages/DeviceControl.tsx` | Real MQTT commands |
| `src/app/pages/Schedule.tsx` | Real schedule CRUD |
| `src/app/pages/Statistics.tsx` | Real chart data |
| `src/app/pages/Alerts.tsx` | Real alert management |
| `src/app/pages/AIDisease.tsx` | Real AI analysis |
| `src/app/pages/DiagnosisHistory.tsx` | Real diagnosis list |
| `src/app/pages/UserManagement.tsx` | Real user CRUD |
| `src/app/pages/DeviceManagement.tsx` | Real device info |

### Frontend — New Files
| File | Purpose |
|---|---|
| `src/app/lib/api.ts` | API client with auth |
| `src/app/hooks/useAuth.ts` | Auth hook |

---

## Appendix B: Quick Reference Commands

```bash
# Start all services
cd backend && docker-compose up --build

# Run backend only (dev mode, outside Docker)
cd backend && uvicorn app.main:app --reload --port 8000

# Run frontend dev server (with proxy to backend)
cd YoloFarm && npm run dev

# Run database migrations
cd backend && alembic upgrade head

# Create new migration
cd backend && alembic revision --autogenerate -m "description"

# Seed database
cd backend && python -m scripts.seed

# Run backend tests
cd backend && pytest

# Build frontend for production
cd YoloFarm && npm run build

# View API docs
open http://localhost:8000/docs
```
