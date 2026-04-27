from pydantic import BaseModel


class MoistureRuleCreate(BaseModel):
    device_id: int
    threshold_low: float
    threshold_high: float


class MoistureRuleUpdate(BaseModel):
    threshold_low: float | None = None
    threshold_high: float | None = None
    is_active: bool | None = None


class MoistureRuleOut(BaseModel):
    id: int
    device_id: int
    device_name: str
    threshold_low: float
    threshold_high: float
    is_active: bool

    model_config = {"from_attributes": True}
