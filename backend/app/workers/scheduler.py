import logging

from app.core.config import settings
from app.workers.jobs.evaluate_alerts_job import evaluate_alerts
from app.workers.jobs.evaluate_moisture_job import evaluate_moisture_rules
from app.workers.jobs.run_schedule_job import run_schedules
from app.workers.jobs.sync_ingest_job import sync_ingest

logger = logging.getLogger(__name__)

try:
    from apscheduler.schedulers.background import BackgroundScheduler
except ModuleNotFoundError:  # pragma: no cover - exercised indirectly in lean test envs
    BackgroundScheduler = None


class SchedulerManager:
    def __init__(self) -> None:
        self.started = False
        self.scheduler = (
            BackgroundScheduler(timezone=settings.scheduler_timezone)
            if BackgroundScheduler is not None
            else None
        )

    def start(self) -> None:
        if self.started:
            return
        if self.scheduler is None:
            logger.warning("APScheduler is not installed; scheduled jobs are disabled.")
            self.started = True
            return

        # Sensor data ingestion - every 30 seconds
        self.scheduler.add_job(
            sync_ingest, "interval", seconds=30,
            id="sync_ingest", replace_existing=True,
        )
        # Irrigation schedule checker - every 60 seconds (Phase 2)
        self.scheduler.add_job(
            run_schedules, "interval", seconds=60,
            id="run_schedules", replace_existing=True,
        )
        # Moisture rule evaluation - every 30 seconds (Phase 2)
        self.scheduler.add_job(
            evaluate_moisture_rules, "interval", seconds=30,
            id="evaluate_moisture_rules", replace_existing=True,
        )
        # Alert evaluation - every 30 seconds (Phase 2)
        self.scheduler.add_job(
            evaluate_alerts, "interval", seconds=30,
            id="evaluate_alerts", replace_existing=True,
        )
        self.scheduler.start()
        self.started = True

    def shutdown(self) -> None:
        if not self.started:
            return
        if self.scheduler is not None:
            self.scheduler.shutdown(wait=False)
        self.started = False


scheduler_manager = SchedulerManager()
