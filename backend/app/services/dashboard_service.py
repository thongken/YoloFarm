import logging

from sqlalchemy.orm import Session

from app.db.models.sensor import Sensor
from app.db.repositories.devices import DeviceRepository
from app.db.repositories.readings import ReadingsRepository
from app.integrations.adafruit.client import adafruit_client
from app.integrations.adafruit.feed_map import resolve_sensor_feed_key
from app.integrations.adafruit.parser import parse_sensor_reading
from app.schemas.dashboard import DashboardLiveResponse, DeviceLive, SensorLive

logger = logging.getLogger(__name__)


class DashboardService:
    """Dashboard aggregation — live sensor + device data."""

    def __init__(self, db: Session):
        self.db = db
        self.devices_repo = DeviceRepository(db)
        self.readings_repo = ReadingsRepository(db)

    async def get_live_data(self) -> DashboardLiveResponse:
        """Fetch latest sensor values from Adafruit IO and device states from DB."""
        sensors = list(self.db.execute(
            self.db.query(Sensor).statement
        ).scalars().all()) if False else self._get_all_sensors()

        sensor_live: list[SensorLive] = []
        for sensor in self._get_all_sensors():
            feed_data = await adafruit_client.get_feed_last_value(
                resolve_sensor_feed_key(sensor.sensor_type, sensor.feed_key)
            )
            if feed_data:
                parsed = parse_sensor_reading(feed_data)
                if parsed:
                    value, recorded_at = parsed
                    sensor_live.append(SensorLive(
                        sensor_type=sensor.sensor_type,
                        value=value,
                        unit=sensor.unit,
                        recorded_at=recorded_at,
                    ))
                    continue
            # Fallback: try latest from DB
            latest = self.readings_repo.get_latest_by_sensor(sensor.id)
            sensor_live.append(SensorLive(
                sensor_type=sensor.sensor_type,
                value=latest.value if latest else None,
                unit=sensor.unit,
                recorded_at=latest.recorded_at if latest else None,
            ))

        devices = self.devices_repo.list_all()
        device_live = [
            DeviceLive(
                id=d.id,
                device_type=d.device_type,
                name=d.name,
                feed_key=d.feed_key,
                current_state=d.current_state,
            )
            for d in devices
        ]

        return DashboardLiveResponse(sensors=sensor_live, devices=device_live)

    def _get_all_sensors(self) -> list[Sensor]:
        from sqlalchemy import select
        stmt = select(Sensor).order_by(Sensor.id)
        return list(self.db.execute(stmt).scalars().all())
