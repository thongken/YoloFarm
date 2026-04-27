from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models.diagnosis import Diagnosis


class DiagnosisRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, diagnosis: Diagnosis) -> Diagnosis:
        self.db.add(diagnosis)
        self.db.commit()
        self.db.refresh(diagnosis)
        return diagnosis

    def get_by_id(self, diagnosis_id: int) -> Diagnosis | None:
        stmt = select(Diagnosis).where(Diagnosis.id == diagnosis_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def list_by_user(
        self, user_id: int, *, offset: int = 0, limit: int = 20
    ) -> tuple[list[Diagnosis], int]:
        count_stmt = (
            select(func.count()).select_from(Diagnosis).where(Diagnosis.user_id == user_id)
        )
        total = self.db.execute(count_stmt).scalar_one()

        stmt = (
            select(Diagnosis)
            .where(Diagnosis.user_id == user_id)
            .order_by(Diagnosis.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.db.execute(stmt).scalars().all())
        return items, total

    def list_all(self, *, offset: int = 0, limit: int = 20) -> tuple[list[Diagnosis], int]:
        count_stmt = select(func.count()).select_from(Diagnosis)
        total = self.db.execute(count_stmt).scalar_one()

        stmt = (
            select(Diagnosis)
            .order_by(Diagnosis.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self.db.execute(stmt).scalars().all())
        return items, total
