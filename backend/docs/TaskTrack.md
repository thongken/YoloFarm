# YoloFarm Task Track

Last updated: 2026-04-09
Aligned against: `Planning.md`, `ProjectBrief.md`, and the current repository state

## Current Snapshot

The project has completed the core Phase 1 MVP path and part of the planned Week 1-2 follow-up work.

- Backend runtime now works in local Windows setup with `uv`, Docker Postgres, migrations, seeding, and FastAPI docs/health.
- Phase 1 user-facing flows are wired to real APIs:
  - auth
  - dashboard overview
  - device control
  - statistics
  - AI diagnosis
- Additional follow-up pages now wired to real backend data where APIs exist:
  - diagnosis history
  - user management
  - device management
- The first Phase 2 slices are now implemented:
  - schedules backend
  - schedules CRUD API
  - schedule execution job stub upgraded to real execution logic
  - `Schedule.tsx` wired to real CRUD
  - moisture automation backend
  - moisture rule evaluation job
  - moisture rule UI inside `Schedule.tsx`
- The next major planned gap is no longer "MVP pages"; it is the remaining Phase 2 work for alerts and diagnosis feedback.

## Finished

### Planning and architecture baseline
- `Planning.md` is present and remains the implementation source of truth.
- `ProjectBrief.md` is present and matches the simplified architecture currently implemented.

### Backend foundation
- `backend/app/main.py`
  - app startup/shutdown lifecycle
  - upload directory bootstrap
  - CORS
  - static frontend serving
  - `/health`
  - `/ready`
- `backend/docker-compose.yml`
  - `api`
  - `postgres`
  - `redis`
  - `ai-plant-disease`
- `backend/scripts/seed.py` exists and seeds:
  - admin user
  - sensors
  - devices

### Backend schema and Phase 1 domain
- Current ORM model set matches the simplified Phase 1 brief:
  - `User`
  - `Sensor`
  - `SensorReading`
  - `Device`
  - `DeviceCommand`
  - `Diagnosis`
- Initial migration was aligned to that simplified schema.

### Backend APIs and services already implemented
- Auth
  - register
  - login
  - logout
  - current user
- Dashboard live data
- Devices list
- Device command dispatch
- Metrics historical readings
- Diagnosis analyze
- Diagnosis list
- Diagnosis detail
- Users list
- Users activate
- Users deactivate
- Users delete
- Users update
- Schedules list
- Schedules create
- Schedules update
- Schedules delete
- Moisture rules list
- Moisture rules create
- Moisture rules update
- Moisture rules delete
- Alerts list
- Alerts unread count
- Alerts mark as read
- Alerts mark all as read
- Alert rules list
- Alert rules create
- Alert rules update
- Alert rules delete

### Frontend pages wired to real backend data
- `Login.tsx`
- `Dashboard.tsx`
- `Overview.tsx`
- `DeviceControl.tsx`
- `Statistics.tsx`
- `AIDisease.tsx`
- `DiagnosisHistory.tsx`
- `UserManagement.tsx`
- `DeviceManagement.tsx`
- `Schedule.tsx`
- `Alerts.tsx`

### Runtime and validation
- Local Windows run flow has been validated:
  - `uv sync`
  - `alembic upgrade head`
  - `python -m scripts.seed`
  - `uvicorn`
  - Vite dev proxy
- Backend tests pass in the current local branch after the latest slices
- Frontend production build passes

## In Progress / Partial

### Phase 1 and post-MVP pages that are only partially aligned
- `DeviceManagement.tsx`
  - now reads real device data
  - still limited by current API surface
  - missing command history
  - missing connection health based on latest telemetry timestamp

### Admin/user management
- User management page now uses real admin APIs.
- Remaining divergence from full plan:
  - no search/filter UI yet
  - no separate create-user admin flow
  - no created-at / last-login exposure in current API

### Diagnosis history
- Diagnosis history page now uses real diagnosis list/detail APIs.
- Remaining divergence from later plan:
  - no date filter
  - no disease filter
  - no AI feedback submission yet

### Schedules
- Schedules backend and frontend are now implemented for CRUD.
- Remaining divergence from the broader Phase 2 plan:
  - schedule execution is implemented, but still needs runtime verification against real Adafruit/YoloBit flow
  - no overlap-focused UI feedback beyond backend API errors

### Moisture automation
- Moisture rule backend and frontend are now implemented.
- Remaining divergence from the broader Phase 2 plan:
  - runtime behavior still needs validation against real soil moisture feed changes
  - current UI is embedded inside `Schedule.tsx`, not split into a dedicated automation view

### Alerts
- Alerts backend and frontend are now implemented for:
  - rule CRUD
  - alert list
  - unread count
  - mark-read / mark-all-read
  - unread badge in `Dashboard.tsx`
- Remaining divergence from the broader Phase 2 plan:
  - alert deduplication is currently simple and time-based
  - no richer filtering beyond read/unread
  - no push/notification channel beyond in-app UI

## Not Started / Still Placeholder

### Real Phase 2 backend features
- Diagnosis feedback model/service/route

### Frontend pages still backed by placeholders
- none among the core routed pages reviewed in this pass

## Corrected Reading Of The Plan

The old tracker over-emphasized "remaining MVP pages". That is no longer accurate.

According to `Planning.md`, the project should now move into the real Week 1-2 Phase 2 work:

1. alerts
2. remaining admin polish
3. diagnosis feedback

This is also consistent with `ProjectBrief.md`, which expects:
- schedules
- moisture rules
- alert rules
- alerts
- diagnosis feedback

## Next Up

### Priority 1
- Add diagnosis feedback backend and wire it into AI diagnosis / history views

### Priority 2
- Add remaining schedule runtime verification against real Adafruit feeds and YoloBit execution

### Priority 3
- Add admin page polish:
  - search/filter
  - richer metadata if backend exposes it

### Priority 4
- Improve alert UX:
  - richer filters
  - clearer severity grouping
  - optional notification delivery beyond in-app badge

## Recommended Resume Point

Resume from the next real Phase 2 backend slice: diagnosis feedback.

Reason:
- schedules, moisture automation, and alerts are now real
- the next still-missing Week 2-3 feature in `Planning.md` is diagnosis feedback
- after that, remaining work is mostly runtime verification and UX polish
