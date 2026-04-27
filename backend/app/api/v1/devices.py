from fastapi import APIRouter

from app.api.deps import CurrentUserDep, DBSessionDep
from app.db.repositories.devices import DeviceRepository
from app.schemas.command import DeviceCommandCreate, DeviceCommandOut
from app.schemas.dashboard import DeviceLive
from app.services.command_service import CommandService

router = APIRouter()


@router.get("", response_model=list[DeviceLive])
def list_devices(
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> list[DeviceLive]:
    """List all devices with their current state."""
    repo = DeviceRepository(db)
    devices = repo.list_all()
    return [
        DeviceLive(
            id=d.id,
            device_type=d.device_type,
            name=d.name,
            feed_key=d.feed_key,
            current_state=d.current_state,
        )
        for d in devices
    ]


@router.post("/{device_id}/command", response_model=DeviceCommandOut)
async def send_command(
    device_id: int,
    payload: DeviceCommandCreate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> DeviceCommandOut:
    """Send a command to a device (publishes to Adafruit IO)."""
    service = CommandService(db)
    return await service.send_command(
        device_id=device_id,
        command_value=payload.command_value,
        user_id=current_user.id,
    )
