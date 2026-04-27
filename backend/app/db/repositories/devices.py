from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.device import Device
from app.db.models.device_command import DeviceCommand


class DeviceRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[Device]:
        stmt = select(Device).order_by(Device.id)
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, device_id: int) -> Device | None:
        stmt = select(Device).where(Device.id == device_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def update_state(self, device: Device, new_state: str) -> Device:
        device.current_state = new_state
        self.db.commit()
        self.db.refresh(device)
        return device

    def create_command(self, command: DeviceCommand) -> DeviceCommand:
        self.db.add(command)
        self.db.commit()
        self.db.refresh(command)
        return command
