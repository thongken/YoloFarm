from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models.alert import Alert
from app.db.models.alert_rule import AlertRule


class AlertRuleRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[AlertRule]:
        stmt = select(AlertRule).order_by(AlertRule.id)
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, rule_id: int) -> AlertRule | None:
        stmt = select(AlertRule).where(AlertRule.id == rule_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_active(self) -> list[AlertRule]:
        stmt = select(AlertRule).where(AlertRule.is_active.is_(True)).order_by(AlertRule.id)
        return list(self.db.execute(stmt).scalars().all())

    def create(self, rule: AlertRule) -> AlertRule:
        self.db.add(rule)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def update(self, rule: AlertRule) -> AlertRule:
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def delete(self, rule: AlertRule) -> None:
        self.db.delete(rule)
        self.db.commit()


class AlertRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self, *, is_read: bool | None = None) -> list[Alert]:
        stmt = select(Alert).order_by(Alert.created_at.desc(), Alert.id.desc())
        if is_read is not None:
            stmt = stmt.where(Alert.is_read.is_(is_read))
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, alert_id: int) -> Alert | None:
        stmt = select(Alert).where(Alert.id == alert_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def count_unread(self) -> int:
        stmt = select(func.count(Alert.id)).where(Alert.is_read.is_(False))
        return int(self.db.execute(stmt).scalar_one() or 0)

    def create(self, alert: Alert) -> Alert:
        self.db.add(alert)
        self.db.commit()
        self.db.refresh(alert)
        return alert

    def update(self, alert: Alert) -> Alert:
        self.db.commit()
        self.db.refresh(alert)
        return alert

    def mark_all_read(self) -> int:
        alerts = self.list_all(is_read=False)
        for alert in alerts:
            alert.is_read = True
        if alerts:
            self.db.commit()
        return len(alerts)

    def has_recent_duplicate(
        self,
        *,
        rule_id: int,
        reading_id: int,
        since: datetime,
    ) -> bool:
        stmt = select(Alert).where(
            Alert.alert_rule_id == rule_id,
            Alert.sensor_reading_id == reading_id,
            Alert.created_at >= since,
        )
        return self.db.execute(stmt).scalar_one_or_none() is not None
