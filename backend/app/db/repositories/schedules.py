from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.schedule import IrrigationSchedule


class ScheduleRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[IrrigationSchedule]:
        stmt = select(IrrigationSchedule).order_by(IrrigationSchedule.start_time, IrrigationSchedule.id)
        return list(self.db.execute(stmt).scalars().all())

    def list_active(self) -> list[IrrigationSchedule]:
        stmt = (
            select(IrrigationSchedule)
            .where(IrrigationSchedule.is_active.is_(True))
            .order_by(IrrigationSchedule.start_time, IrrigationSchedule.id)
        )
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, schedule_id: int) -> IrrigationSchedule | None:
        stmt = select(IrrigationSchedule).where(IrrigationSchedule.id == schedule_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def create(self, schedule: IrrigationSchedule) -> IrrigationSchedule:
        self.db.add(schedule)
        self.db.commit()
        self.db.refresh(schedule)
        return schedule

    def update(self, schedule: IrrigationSchedule) -> IrrigationSchedule:
        self.db.commit()
        self.db.refresh(schedule)
        return schedule

    def delete(self, schedule: IrrigationSchedule) -> None:
        self.db.delete(schedule)
        self.db.commit()
