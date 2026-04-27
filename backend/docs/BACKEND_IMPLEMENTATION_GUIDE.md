# YoloFarm Backend Implementation Guide

## 1. Project Goals and Core-MVP Scope
This backend implements YoloFarm Core MVP for UC01-UC08 and UC06.2:
- UC01: Login/Logout
- UC02: Account management
- UC03: Dashboard overview
- UC04: Sensor data sync
- UC05: Remote device control
- UC06: Scheduled control
- UC06.2: Soil moisture automatic irrigation thresholds
- UC07: Historical charting
- UC08: Environmental alerting

Out of scope in this phase:
- AI image upload/diagnosis/history/feedback (UC10-UC13)
- Voice recognition backend processing

## 2. Final Architecture and Responsibilities
Services:
- API Service (FastAPI): auth, RBAC, read/write APIs.
- Ingest Bridge: Adafruit feed ingestion and dual-write mirror into PostgreSQL.
- APScheduler jobs: periodic ingest sync, schedule dispatch, alert evaluation, retry notifications.

Deployment mode:
- Single on-prem node (Docker Compose).
- In-process scheduler (single instance only in Phase 1).

Primary flows:
1. Sensor ingest: Adafruit feed -> parse -> idempotency check -> `sensor_readings`.
2. Control command: API request -> `device_commands(created)` -> publish -> ack -> status transition.
3. Schedule loop: evaluate due schedules -> create command -> publish.
4. Alert loop: compare latest reading vs rule -> create/dedup alert -> enqueue notification retry.

## 3. Local Setup (uv, Env, Docker)
Prerequisites:
- Python 3.11+
- `uv`
- Docker Desktop (for compose)

Local run:
```powershell
cd backend
Copy-Item .env.example .env
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

Docker run:
```powershell
cd backend
Copy-Item .env.example .env
docker compose up --build
```

Core env vars:
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `ADAFRUIT_AIO_USERNAME`
- `ADAFRUIT_AIO_KEY`
- `ADAFRUIT_FEED_PREFIX`
- `SCHEDULER_TIMEZONE`

## 4. Frontend Compatibility (Authoritative)
Primary integration specs:
- `docs/api-contracts.md` (canonical API shapes)
- `docs/frontend-integration.md` (route mapping, field mapping, polling cadence)
- `docs/prototype-handoff-checklist.md` (implementation checklist for prototype replacement)

Locked compatibility decisions:
- Login identity is `username` for Phase 1.
- Frontend stores `access_token` and backend `user` profile from `/auth/login`.
- Session restore must call `/auth/me`; on `401`, clear session and redirect to `/login`.
- CORS must allow configured frontend origin (`VITE_API_BASE_URL` consumer app).
- Supabase prototype artifacts are deprecated for Core runtime integration.

Frontend pages intentionally excluded from backend wiring in this phase:
- AI diagnosis and diagnosis history pages remain mock only.

## 5. Database Design
### Identity and Access
- `users`: account credentials and activation state.
- `roles`: role catalog (`admin`, `manager`, `farmer`).
- `user_role_map`: many-to-many role assignment.

### Farm Topology
- `farms`: farm grouping.
- `plots`: areas/segments within a farm.
- `devices`: actuator/gateway records per plot.
- `sensors`: logical sensor channels mapped to feed keys.

### Time-Series and Control
- `sensor_readings`: canonical mirrored readings with index (`sensor_id`, `recorded_at`).
- `device_commands`: command intent and lifecycle state.
- `device_command_events`: append-only event trail (published, acked, timeout, failed).

### Automation and Alerts
- `irrigation_schedules`: calendar-based ON/OFF automation.
- `soil_moisture_rules`: threshold automation per plot.
- `alert_rules`: min/max boundary per sensor.
- `alerts`: alert instances with state (`open`, `acked`, `resolved`).
- `alert_notifications`: delivery attempts + retry count.

Key indexes to enforce:
- `sensor_readings(sensor_id, recorded_at)`
- Unique `sensors.feed_key`
- Unique `soil_moisture_rules.plot_id`
- Unique `user_role_map(user_id, role_id)`

## 6. Alembic Workflow
Bootstrap:
```powershell
uv run alembic upgrade head
```

Create migration after model changes:
```powershell
uv run alembic revision --autogenerate -m "add <feature>"
uv run alembic upgrade head
```

Rollback one step:
```powershell
uv run alembic downgrade -1
```

Rules:
- Never edit applied migration files.
- Use new revision for each schema change.
- Keep DDL deterministic and backward-safe.

## 7. API Contracts, RBAC, and Error Model
Use `/api/v1/*` namespace.

RBAC policy:
- `admin`: user management, full visibility.
- `manager`: schedules/rules/alerts and farm-level analytics.
- `farmer`: dashboard and manual control only (unless expanded).

Response conventions:
- Success: 2xx JSON.
- Validation: 422.
- Unauthorized: 401.
- Forbidden: 403.
- Not found: 404.
- Conflict: 409.

Reference endpoints are documented in `docs/api-contracts.md`.

## 8. Adafruit IO Integration Design
Feed mapping convention:
- Sensor feeds: `{prefix}.{plot}.{sensor_type}`
- Command feed: `{prefix}.{plot}.commands`
- Ack/status feed: `{prefix}.{plot}.acks`

Payload patterns:
- Sensor ingest: `{"value": <float>, "timestamp": "<iso8601>"}`
- Command publish: `{"command_id": <int>, "device": "pump", "action": "on"}`
- Ack publish: `{"command_id": <int>, "status": "acked"}`

Idempotency policy:
- Use `(sensor_id, recorded_at)` window checks to ignore duplicates.
- Track source offset/message hash in future extension table if broker replay is common.

Retry policy:
- Publish failures: exponential backoff (e.g., 1s, 2s, 4s, 8s, cap).
- Hard failure after max attempts marks command `failed`.

## 9. Device Command Lifecycle
States:
- `created` -> `published` -> `acked`
- failure branches: `created/published` -> `timeout` -> `failed`

Flow:
1. API writes `device_commands(created)`.
2. Publisher sends payload to Adafruit command feed.
3. On successful publish, append event and set `published`.
4. Await ack up to timeout window (default 2s target, configurable).
5. If ack received, set `acked`; else mark `timeout` and retry policy decides final `failed`.

Audit requirement:
- Every state transition writes one `device_command_events` row.

## 10. Scheduling and Auto-Irrigation Logic
### Schedule Validation
- Time format `HH:MM` 24-hour.
- `start_time != end_time`.
- Weekday set must be non-empty and normalized (`Mon,Tue,...`).
- Reject overlaps for same `device_id` + weekday if intervals conflict.

### Schedule Execution
- Scheduler tick every 30s.
- Trigger command when current local time enters active interval.
- Drift constraint: execution delay <= 60 seconds.

### Soil Auto-Irrigation
- If moisture < `lower_threshold`: pump ON.
- If moisture > `upper_threshold`: pump OFF.
- Hysteresis enforced by lower/upper band to avoid rapid toggling.

## 11. Alert Engine Behavior
Rule evaluation:
- Trigger alert when reading breaches `min_value` or `max_value`.

Dedup policy:
- If same `rule_id` has open alert within dedup window, update timestamp/context instead of creating new alert.

Notification retry:
- Record in `alert_notifications` with `pending`.
- Retry each minute, increment `retry_count`.
- Move to `failed` after max attempts.

Ack flow:
- User acknowledges via API -> alert status `acked`.

## 12. Observability
Logging:
- Structured line format with timestamp, level, logger, message.
- Add request correlation ID in middleware (next iteration).

Health endpoints:
- `/health`: process liveness.
- `/ready`: readiness (extend with DB check in next iteration).

Minimal metrics to capture:
- Command publish latency and ack latency
- Ingest throughput per minute
- Scheduler job duration and failures
- Alert creation and notification failure counts

## 13. Testing Strategy and NFR Checks
Test layers:
- Unit: parsers, validators, lifecycle transitions.
- Integration: API + DB + mocked Adafruit IO.
- Contract: endpoint request/response schema lock.

Priority scenarios:
- Login success/failure and RBAC denial.
- Ingest duplicate suppression.
- Command timeout and retry transitions.
- Schedule overlap rejection.
- Alert dedup and ack flow.

NFR checks (from report):
- Command response <= 2s (lab network target).
- Sensor sync cadence stable 10-30s.
- Schedule trigger delay <= 1 minute.

## 14. On-Prem Deployment Guide
Compose services:
- `api`
- `postgres`
- `redis`

Operational checklist:
1. Populate `.env` secrets.
2. Start compose stack.
3. Run migrations.
4. Seed baseline roles/admin.
5. Verify `/health` and `/ready`.

Backup/restore:
- Daily `pg_dump` to local NAS or secure storage.
- Restore drill monthly on staging/lab clone.

Upgrade strategy:
- Pull new image/code.
- Run migrations.
- Restart API container.
- Validate health and key endpoint smoke tests.

## 15. Security Baseline
- Password hashing: bcrypt via Passlib.
- Token auth: JWT with short-lived access token.
- Secrets from env, never hardcode AIO key.
- Add audit logs for login, role changes, and command dispatch.
- Enforce least privilege on DB user and network ports.

## 16. Milestone Plan (4 Weeks)
### Week 1
- Finalize schema + migration + auth foundations.
- Deliverables: working login endpoint, migrated DB, role seed script.

### Week 2
- Implement ingest mirror + dashboard/metrics read APIs.
- Deliverables: sensor ingestion pipeline, chart query endpoint.

### Week 3
- Implement manual device command lifecycle + schedules + soil rules.
- Deliverables: command API, publish/ack handling, scheduler jobs.

### Week 4
- Implement alert engine + retries + integration tests + deployment hardening.
- Deliverables: alert APIs, notification retry loop, compose runbook, test report.

---
This guide is decision-complete for Core MVP and synchronized with frontend integration contracts in `docs/frontend-integration.md`.
