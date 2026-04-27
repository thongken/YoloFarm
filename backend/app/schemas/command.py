from datetime import datetime

from pydantic import BaseModel


class DeviceCommandCreate(BaseModel):
    command_value: str


class DeviceCommandOut(BaseModel):
    id: int
    device_id: int
    command_value: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
