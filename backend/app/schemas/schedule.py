from datetime import datetime, time

from pydantic import BaseModel


class ScheduleCreate(BaseModel):
    device_id: int
    action: str
    days_of_week: list[str]
    start_time: time
    end_time: time


class ScheduleUpdate(BaseModel):
    action: str | None = None
    days_of_week: list[str] | None = None
    start_time: time | None = None
    end_time: time | None = None
    is_active: bool | None = None


class ScheduleOut(BaseModel):
    id: int
    device_id: int
    device_name: str
    action: str
    days_of_week: list[str]
    start_time: time
    end_time: time
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
