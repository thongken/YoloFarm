from fastapi import APIRouter

from app.api.v1 import alerts, auth, automation, dashboard, devices, diagnoses, metrics, schedules, users, voice

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/v1/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/v1/users", tags=["users"])
api_router.include_router(dashboard.router, prefix="/v1/dashboard", tags=["dashboard"])
api_router.include_router(metrics.router, prefix="/v1/metrics", tags=["metrics"])
api_router.include_router(devices.router, prefix="/v1/devices", tags=["devices"])
api_router.include_router(schedules.router, prefix="/v1/schedules", tags=["schedules"])
api_router.include_router(diagnoses.router, prefix="/v1/diagnoses", tags=["diagnoses"])
api_router.include_router(automation.router, prefix="/v1/automation", tags=["automation"])
api_router.include_router(alerts.router, prefix="/v1/alerts", tags=["alerts"])
api_router.include_router(voice.router, prefix="/v1/voice", tags=["voice"])
