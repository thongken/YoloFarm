from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import CurrentUserDep, DBSessionDep, require_role
from app.schemas.alert import (
    AlertOut,
    AlertRuleCreate,
    AlertRuleOut,
    AlertRuleUpdate,
    AlertUnreadCountOut,
    MarkAllReadOut,
)
from app.services.alert_service import AlertService

router = APIRouter()

ManagerDep = Annotated[None, require_role(["manager", "admin"])]


@router.get("", response_model=list[AlertOut])
def list_alerts(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    is_read: bool | None = Query(default=None),
) -> list[AlertOut]:
    service = AlertService(db)
    return service.list_alerts(is_read=is_read)


@router.get("/unread-count", response_model=AlertUnreadCountOut)
def unread_count(
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> AlertUnreadCountOut:
    service = AlertService(db)
    return AlertUnreadCountOut(unread_count=service.unread_count())


@router.patch("/{alert_id}/read", response_model=AlertOut)
def mark_as_read(
    alert_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> AlertOut:
    service = AlertService(db)
    return service.mark_as_read(alert_id)


@router.post("/mark-all-read", response_model=MarkAllReadOut)
def mark_all_read(
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> MarkAllReadOut:
    service = AlertService(db)
    return MarkAllReadOut(updated=service.mark_all_read())


@router.get("/rules", response_model=list[AlertRuleOut])
def list_rules(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> list[AlertRuleOut]:
    service = AlertService(db)
    return service.list_rules()


@router.post("/rules", response_model=AlertRuleOut, status_code=201)
def create_rule(
    payload: AlertRuleCreate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> AlertRuleOut:
    service = AlertService(db)
    return service.create_rule(payload, current_user.id)


@router.patch("/rules/{rule_id}", response_model=AlertRuleOut)
def update_rule(
    rule_id: int,
    payload: AlertRuleUpdate,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> AlertRuleOut:
    service = AlertService(db)
    return service.update_rule(rule_id, payload)


@router.delete("/rules/{rule_id}", status_code=204)
def delete_rule(
    rule_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
    _manager: ManagerDep = None,
) -> None:
    service = AlertService(db)
    service.delete_rule(rule_id)
