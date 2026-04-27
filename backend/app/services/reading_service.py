from collections import defaultdict
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status

from app.db.models.sensor_reading import SensorReading
from app.db.repositories.readings import ReadingsRepository
from app.schemas.reading import ReadingSeriesPoint, ReadingsResponse, ReadingsSummary

ALLOWED_SENSOR_TYPES = {"temperature", "humidity", "soil_moisture", "light"}
BUCKET_TO_DELTA = {
    "5m": timedelta(minutes=5),
    "15m": timedelta(minutes=15),
    "1h": timedelta(hours=1),
    "1d": timedelta(days=1),
    "1w": timedelta(weeks=1),
}


class ReadingService:
    def __init__(self, repository: ReadingsRepository):
        self.repository = repository

    def get_readings(
        self,
        *,
        sensor_type: str,
        start_at: datetime,
        end_at: datetime,
        bucket: str,
    ) -> ReadingsResponse:
        if sensor_type not in ALLOWED_SENSOR_TYPES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Unsupported sensor type",
            )
        if bucket not in BUCKET_TO_DELTA:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Unsupported bucket",
            )
        if start_at >= end_at:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="'from' must be earlier than 'to'",
            )

        readings = self.repository.list_readings(
            sensor_type=sensor_type,
            start_at=self._to_utc(start_at),
            end_at=self._to_utc(end_at),
        )
        series = self._bucketize(readings, bucket)
        summary = self._build_summary(readings, series)
        return ReadingsResponse(sensor_type=sensor_type, series=series, summary=summary)

    @staticmethod
    def _to_utc(value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    def _bucketize(self, readings: list[SensorReading], bucket: str) -> list[ReadingSeriesPoint]:
        delta = BUCKET_TO_DELTA[bucket]
        groups: dict[datetime, list[float]] = defaultdict(list)
        for reading in readings:
            bucket_start = self._floor_datetime(self._to_utc(reading.recorded_at), delta)
            groups[bucket_start].append(reading.value)

        return [
            ReadingSeriesPoint(
                timestamp=timestamp,
                value=round(sum(values) / len(values), 2),
            )
            for timestamp, values in sorted(groups.items())
        ]

    @staticmethod
    def _floor_datetime(value: datetime, delta: timedelta) -> datetime:
        seconds = int(delta.total_seconds())
        epoch_seconds = int(value.timestamp())
        floored = epoch_seconds - (epoch_seconds % seconds)
        return datetime.fromtimestamp(floored, tz=UTC)

    @staticmethod
    def _build_summary(
        readings: list[SensorReading],
        series: list[ReadingSeriesPoint],
    ) -> ReadingsSummary:
        if not readings:
            return ReadingsSummary(avg=0.0, min=0.0, max=0.0, trend_delta_pct=0.0)

        values = [reading.value for reading in readings]
        trend_delta_pct = 0.0
        if len(series) >= 2 and series[0].value != 0:
            trend_delta_pct = ((series[-1].value - series[0].value) / series[0].value) * 100

        return ReadingsSummary(
            avg=round(sum(values) / len(values), 2),
            min=round(min(values), 2),
            max=round(max(values), 2),
            trend_delta_pct=round(trend_delta_pct, 2),
        )
