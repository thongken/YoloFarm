import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.sensor import Sensor
from app.db.models.sensor_reading import SensorReading
from app.db.repositories.readings import ReadingsRepository
from app.integrations.adafruit.client import adafruit_client
from app.integrations.adafruit.feed_map import resolve_sensor_feed_key
from app.integrations.adafruit.parser import parse_sensor_reading

logger = logging.getLogger(__name__)


class IngestService:
    """Sensor feed ingestion — pulls data from Adafruit IO into PostgreSQL."""

    def __init__(self, db: Session):
        self.db = db
        self.readings_repo = ReadingsRepository(db)

    async def sync_all_sensors(self) -> int:
        """Pull latest sensor data from Adafruit IO and store new readings.

        Returns the number of new readings inserted.
        """
        sensors = list(
            self.db.execute(select(Sensor).order_by(Sensor.id)).scalars().all()
        )
        total_new = 0

        for sensor in sensors:
            try:
                new_count = await self._sync_sensor(sensor)
                total_new += new_count
            except Exception as exc:
                logger.error(
                    "Error syncing sensor %s (%s): %s",
                    sensor.name, sensor.feed_key, exc,
                )

        if total_new:
            logger.info("Ingested %d new sensor readings", total_new)
        return total_new

    async def _sync_sensor(self, sensor: Sensor) -> int:
        """Sync a single sensor's data from Adafruit IO."""
        # Get the latest data point from Adafruit IO
        feed_data = await adafruit_client.get_feed_last_value(
            resolve_sensor_feed_key(sensor.sensor_type, sensor.feed_key)
        )
        if not feed_data:
            return 0

        parsed = parse_sensor_reading(feed_data)
        if parsed is None:
            return 0

        value, recorded_at = parsed

        # Check if this reading already exists (dedup by timestamp)
        latest_in_db = self.readings_repo.get_latest_by_sensor(sensor.id)
        if latest_in_db and latest_in_db.recorded_at >= recorded_at:
            return 0  # Already have this or newer data

        # Insert new reading
        reading = SensorReading(
            sensor_id=sensor.id,
            value=value,
            recorded_at=recorded_at,
        )
        self.readings_repo.bulk_create([reading])
        return 1
