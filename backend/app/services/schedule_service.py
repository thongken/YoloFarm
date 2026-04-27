from datetime import time

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.schedule import IrrigationSchedule
from app.db.repositories.devices import DeviceRepository
from app.db.repositories.schedules import ScheduleRepository
from app.schemas.schedule import ScheduleCreate, ScheduleOut, ScheduleUpdate

VALID_DAYS = {"mon", "tue", "wed", "thu", "fri", "sat", "sun"}


class ScheduleService:
    def __init__(self, db: Session):
        self.db = db
        self.devices = DeviceRepository(db)
        self.schedules = ScheduleRepository(db)

    def list_schedules(self) -> list[ScheduleOut]:
        schedules = self.schedules.list_all()
        return [self._to_out(schedule) for schedule in schedules]

    def create_schedule(self, data: ScheduleCreate, user_id: int) -> ScheduleOut:
        device = self.devices.get_by_id(data.device_id)
        if device is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found")

        normalized_days = self._normalize_days(data.days_of_week)
        self._validate_range(data.start_time, data.end_time)
        self._ensure_no_overlap(
            device_id=data.device_id,
            days_of_week=normalized_days,
            start_time=data.start_time,
            end_time=data.end_time,
        )

        schedule = IrrigationSchedule(
            device_id=data.device_id,
            action=data.action.strip(),
            days_of_week=",".join(normalized_days),
            start_time=data.start_time,
            end_time=data.end_time,
            is_active=True,
            created_by=user_id,
        )
        return self._to_out(self.schedules.create(schedule))

    def update_schedule(self, schedule_id: int, data: ScheduleUpdate) -> ScheduleOut:
        schedule = self.schedules.get_by_id(schedule_id)
        if schedule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Schedule not found")

        normalized_days = (
            self._normalize_days(data.days_of_week)
            if data.days_of_week is not None
            else schedule.days_of_week.split(",")
        )
        start_time = data.start_time or schedule.start_time
        end_time = data.end_time or schedule.end_time

        self._validate_range(start_time, end_time)
        self._ensure_no_overlap(
            device_id=schedule.device_id,
            days_of_week=normalized_days,
            start_time=start_time,
            end_time=end_time,
            exclude_schedule_id=schedule.id,
        )

        if data.action is not None:
            schedule.action = data.action.strip()
        if data.days_of_week is not None:
            schedule.days_of_week = ",".join(normalized_days)
        if data.start_time is not None:
            schedule.start_time = data.start_time
        if data.end_time is not None:
            schedule.end_time = data.end_time
        if data.is_active is not None:
            schedule.is_active = data.is_active

        return self._to_out(self.schedules.update(schedule))

    def delete_schedule(self, schedule_id: int) -> None:
        schedule = self.schedules.get_by_id(schedule_id)
        if schedule is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Schedule not found")
        self.schedules.delete(schedule)

    def list_active_schedules(self) -> list[IrrigationSchedule]:
        return self.schedules.list_active()

    def _ensure_no_overlap(
        self,
        *,
        device_id: int,
        days_of_week: list[str],
        start_time: time,
        end_time: time,
        exclude_schedule_id: int | None = None,
    ) -> None:
        for existing in self.schedules.list_all():
            if existing.device_id != device_id:
                continue
            if exclude_schedule_id is not None and existing.id == exclude_schedule_id:
                continue

            existing_days = set(existing.days_of_week.split(","))
            if not existing_days.intersection(days_of_week):
                continue

            if start_time < existing.end_time and existing.start_time < end_time:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Schedule overlaps with an existing schedule for this device",
                )

    @staticmethod
    def _normalize_days(days: list[str]) -> list[str]:
        normalized_days = [day.strip().lower() for day in days if day.strip()]
        if not normalized_days:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="At least one day of week is required",
            )
        if any(day not in VALID_DAYS for day in normalized_days):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="days_of_week must contain mon-sun values",
            )
        return list(dict.fromkeys(normalized_days))

    @staticmethod
    def _validate_range(start_time: time, end_time: time) -> None:
        if start_time >= end_time:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="start_time must be earlier than end_time",
            )

    def _to_out(self, schedule: IrrigationSchedule) -> ScheduleOut:
        device = self.devices.get_by_id(schedule.device_id)
        return ScheduleOut(
            id=schedule.id,
            device_id=schedule.device_id,
            device_name=device.name if device else f"Device {schedule.device_id}",
            action=schedule.action,
            days_of_week=schedule.days_of_week.split(","),
            start_time=schedule.start_time,
            end_time=schedule.end_time,
            is_active=schedule.is_active,
            created_at=schedule.created_at,
        )
