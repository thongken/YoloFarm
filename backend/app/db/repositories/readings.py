from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading


class ReadingsRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_readings(
        self,
        *,
        sensor_type: str,
        start_at: datetime,
        end_at: datetime,
    ) -> list[SensorReading]:
        stmt = (
            select(SensorReading)
            .join(Sensor, SensorReading.sensor_id == Sensor.id)
            .where(Sensor.sensor_type == sensor_type)
            .where(SensorReading.recorded_at >= start_at)
            .where(SensorReading.recorded_at <= end_at)
            .order_by(SensorReading.recorded_at.asc())
        )
        return list(self.db.execute(stmt).scalars().all())

    def get_latest_by_sensor(self, sensor_id: int) -> SensorReading | None:
        stmt = (
            select(SensorReading)
            .where(SensorReading.sensor_id == sensor_id)
            .order_by(SensorReading.recorded_at.desc())
            .limit(1)
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def bulk_create(self, readings: list[SensorReading]) -> None:
        self.db.add_all(readings)
        self.db.commit()
