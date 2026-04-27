from typing import Annotated

from fastapi import APIRouter

from app.api.deps import CurrentUserDep, DBSessionDep, require_role
from app.schemas.schedule import ScheduleCreate, ScheduleOut, ScheduleUpdate
from app.services.schedule_service import ScheduleService

router = APIRouter()

ManagerDep = Annotated[None, require_role(["manager", "admin"])]


@router.get("", response_model=list[ScheduleOut])
def list_schedules(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> list[ScheduleOut]:
    service = ScheduleService(db)
    return service.list_schedules()


@router.post("", response_model=ScheduleOut, status_code=201)
def create_schedule(
    payload: ScheduleCreate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> ScheduleOut:
    service = ScheduleService(db)
    return service.create_schedule(payload, current_user.id)


@router.patch("/{schedule_id}", response_model=ScheduleOut)
def update_schedule(
    schedule_id: int,
    payload: ScheduleUpdate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> ScheduleOut:
    service = ScheduleService(db)
    return service.update_schedule(schedule_id, payload)


@router.delete("/{schedule_id}", status_code=204)
def delete_schedule(
    schedule_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> None:
    service = ScheduleService(db)
    service.delete_schedule(schedule_id)
