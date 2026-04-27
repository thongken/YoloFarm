# Backend Architecture

## Core Services
- API Service (`app/main.py`): FastAPI endpoints, auth, RBAC, query APIs.
- Ingest Bridge (`app/services/ingest_service.py` + `app/integrations/adafruit`): consumes Adafruit feed events and mirrors to PostgreSQL.
- Scheduler (`app/workers/scheduler.py`): in-process APScheduler jobs for ingest sync, schedule execution, alert checks, and notification retries.

## Runtime Topology (On-Prem)
- `api` container: FastAPI + scheduler.
- `postgres` container: system-of-record for backend history/reporting.
- `redis` container: reserved for retry buffer/integration expansion.

## Design Notes
- Adafruit IO remains mandatory broker/intermediate channel.
- PostgreSQL is authoritative for dashboard history and audits.
- AI use cases are intentionally excluded in this phase.
