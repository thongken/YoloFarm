from typing import Annotated

from fastapi import APIRouter

from app.api.deps import CurrentUserDep, DBSessionDep, require_role
from app.schemas.automation import MoistureRuleCreate, MoistureRuleOut, MoistureRuleUpdate
from app.services.automation_service import AutomationService

router = APIRouter()

ManagerDep = Annotated[None, require_role(["manager", "admin"])]


@router.get("/moisture-rules", response_model=list[MoistureRuleOut])
def list_moisture_rules(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> list[MoistureRuleOut]:
    service = AutomationService(db)
    return service.list_rules()


@router.post("/moisture-rules", response_model=MoistureRuleOut, status_code=201)
def create_moisture_rule(
    payload: MoistureRuleCreate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> MoistureRuleOut:
    service = AutomationService(db)
    return service.create_rule(payload, current_user.id)


@router.patch("/moisture-rules/{rule_id}", response_model=MoistureRuleOut)
def update_moisture_rule(
    rule_id: int,
    payload: MoistureRuleUpdate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> MoistureRuleOut:
    service = AutomationService(db)
    return service.update_rule(rule_id, payload)


@router.delete("/moisture-rules/{rule_id}", status_code=204)
def delete_moisture_rule(
    rule_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> None:
    service = AutomationService(db)
    service.delete_rule(rule_id)
