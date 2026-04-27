from datetime import datetime

from pydantic import BaseModel


class SensorLive(BaseModel):
    sensor_type: str
    value: float | None
    unit: str
    recorded_at: datetime | None


class DeviceLive(BaseModel):
    id: int
    device_type: str
    name: str
    feed_key: str
    current_state: str


class DashboardLiveResponse(BaseModel):
    sensors: list[SensorLive]
    devices: list[DeviceLive]
