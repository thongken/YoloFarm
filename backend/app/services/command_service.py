import logging
from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.device_command import DeviceCommand
from app.db.repositories.devices import DeviceRepository
from app.integrations.adafruit.feed_map import resolve_device_feed_key
from app.integrations.adafruit.publisher import publish_device_command
from app.schemas.command import DeviceCommandOut

logger = logging.getLogger(__name__)


class CommandService:
    """Device command orchestration and status tracking."""

    def __init__(self, db: Session):
        self.db = db
        self.devices_repo = DeviceRepository(db)

    async def send_command(
        self, device_id: int, command_value: str, user_id: int
    ) -> DeviceCommandOut:
        """Send a command to a device via Adafruit IO and record it.

        1. Look up device and its feed_key
        2. Publish to Adafruit IO
        3. Save command record to DB with status 'sent'
        4. Update device current_state in DB
        5. Return command record
        """
        device = self.devices_repo.get_by_id(device_id)
        if device is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Device {device_id} not found",
            )

        # Publish to Adafruit IO
        success = await publish_device_command(
            resolve_device_feed_key(device.device_type, device.feed_key),
            command_value,
        )

        # Create command record
        command = DeviceCommand(
            device_id=device_id,
            command_value=command_value,
            status="sent" if success else "failed",
            created_by=user_id,
            executed_at=datetime.now(UTC) if success else None,
        )
        command = self.devices_repo.create_command(command)

        # Update device state if successful
        if success:
            self.devices_repo.update_state(device, command_value)
            logger.info(
                "Command sent to device %s (%s): value=%s",
                device.name, device.feed_key, command_value,
            )

        return DeviceCommandOut(
            id=command.id,
            device_id=command.device_id,
            command_value=command.command_value,
            status=command.status,
            created_at=command.created_at,
        )

    async def send_command_by_type(
        self, device_type: str, command_value: str, user_id: int
    ) -> DeviceCommandOut:
        """Look up a device by device_type and send a command to it.

        Used by the voice command flow where we know the type ('pump', 'led',
        'servo') but not the specific device_id.
        """
        device = self.devices_repo.get_by_type(device_type)
        if device is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No device found with type '{device_type}'",
            )
        return await self.send_command(
            device_id=device.id,
            command_value=command_value,
            user_id=user_id,
        )
