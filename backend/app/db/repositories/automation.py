from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.moisture_rule import MoistureRule


class MoistureRuleRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[MoistureRule]:
        stmt = select(MoistureRule).order_by(MoistureRule.id)
        return list(self.db.execute(stmt).scalars().all())

    def list_active(self) -> list[MoistureRule]:
        stmt = (
            select(MoistureRule)
            .where(MoistureRule.is_active.is_(True))
            .order_by(MoistureRule.id)
        )
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, rule_id: int) -> MoistureRule | None:
        stmt = select(MoistureRule).where(MoistureRule.id == rule_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def create(self, rule: MoistureRule) -> MoistureRule:
        self.db.add(rule)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def update(self, rule: MoistureRule) -> MoistureRule:
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def delete(self, rule: MoistureRule) -> None:
        self.db.delete(rule)
        self.db.commit()
