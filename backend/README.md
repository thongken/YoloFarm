# YoloFarm Backend

Core MVP backend skeleton for UC01-UC08 and UC06.2.

## Stack
- FastAPI
- PostgreSQL + SQLAlchemy + Alembic
- APScheduler (in-process)
- Adafruit IO integration stubs

## Quick Start
```powershell
cd backend
Copy-Item .env.example .env
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

## Docker
```powershell
cd backend
docker compose up --build
```

## Structure
See `docs/BACKEND_IMPLEMENTATION_GUIDE.md`.
