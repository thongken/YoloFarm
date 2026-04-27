from datetime import datetime

from pydantic import BaseModel


class AlertRuleCreate(BaseModel):
    sensor_type: str
    condition: str
    threshold: float


class AlertRuleUpdate(BaseModel):
    sensor_type: str | None = None
    condition: str | None = None
    threshold: float | None = None
    is_active: bool | None = None


class AlertRuleOut(BaseModel):
    id: int
    sensor_type: str
    condition: str
    threshold: float
    is_active: bool

    model_config = {"from_attributes": True}


class AlertOut(BaseModel):
    id: int
    alert_rule_id: int
    sensor_reading_id: int
    sensor_type: str
    condition: str
    threshold: float
    message: str
    value: float
    is_read: bool
    created_at: datetime


class AlertUnreadCountOut(BaseModel):
    unread_count: int


class MarkAllReadOut(BaseModel):
    updated: int
