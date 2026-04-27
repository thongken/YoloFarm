from datetime import datetime

from pydantic import BaseModel


class ReadingsSummary(BaseModel):
    avg: float
    min: float
    max: float
    trend_delta_pct: float


class ReadingSeriesPoint(BaseModel):
    timestamp: datetime
    value: float


class ReadingsResponse(BaseModel):
    sensor_type: str
    series: list[ReadingSeriesPoint]
    summary: ReadingsSummary
