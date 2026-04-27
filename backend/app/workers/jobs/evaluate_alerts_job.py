import logging

from app.db.session import SessionLocal
from app.services.alert_service import AlertService

logger = logging.getLogger(__name__)


def evaluate_alerts() -> None:
    db = SessionLocal()
    try:
        created = AlertService(db).evaluate_alerts()
        if created:
            logger.info("Alert evaluation created %s alert(s)", created)
    finally:
        db.close()
