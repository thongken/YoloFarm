import asyncio
import logging

from app.db.session import SessionLocal
from app.services.automation_service import AutomationService

logger = logging.getLogger(__name__)


def evaluate_moisture_rules() -> None:
    db = SessionLocal()
    try:
        service = AutomationService(db)
        command_count = asyncio.run(service.evaluate_moisture_rules())
        if command_count:
            logger.info("Moisture automation dispatched %s command(s)", command_count)
    except Exception as exc:
        logger.error("evaluate_moisture_rules job failed: %s", exc)
    finally:
        db.close()
