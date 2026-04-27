import asyncio
import logging

from app.db.session import SessionLocal
from app.services.ingest_service import IngestService

logger = logging.getLogger(__name__)


def sync_ingest() -> None:
    """Scheduled job: pull latest sensor data from Adafruit IO into PostgreSQL."""
    try:
        db = SessionLocal()
        try:
            service = IngestService(db)
            asyncio.run(service.sync_all_sensors())
        finally:
            db.close()
    except Exception as exc:
        logger.error("sync_ingest job failed: %s", exc)
