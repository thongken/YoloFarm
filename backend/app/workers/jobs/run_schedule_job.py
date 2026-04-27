import logging
import asyncio
from datetime import datetime

from app.db.session import SessionLocal
from app.services.command_service import CommandService
from app.services.schedule_service import ScheduleService

logger = logging.getLogger(__name__)


def run_schedules() -> None:
    """Scheduled job: check and execute active irrigation schedules.

    Executes schedule start/end transitions once per minute.
    """
    db = SessionLocal()
    try:
        now = datetime.now()
        current_day = now.strftime("%a").lower()
        current_time = now.strftime("%H:%M")

        schedule_service = ScheduleService(db)
        command_service = CommandService(db)

        async def execute() -> None:
            for schedule in schedule_service.list_active_schedules():
                if current_day not in schedule.days_of_week.split(","):
                    continue

                if schedule.start_time.strftime("%H:%M") == current_time:
                    await command_service.send_command(
                        schedule.device_id, schedule.action, schedule.created_by or 1
                    )
                    logger.info("Executed schedule start for schedule_id=%s", schedule.id)

                if schedule.end_time.strftime("%H:%M") == current_time:
                    stop_value = "0" if schedule.action in {"1", "on", "ON"} else "1"
                    await command_service.send_command(
                        schedule.device_id, stop_value, schedule.created_by or 1
                    )
                    logger.info("Executed schedule end for schedule_id=%s", schedule.id)

        asyncio.run(execute())
    except Exception as exc:
        logger.error("run_schedules job failed: %s", exc)
    finally:
        db.close()
