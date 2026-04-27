import logging
import time
import uuid
from pathlib import Path

import httpx
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models.diagnosis import Diagnosis
from app.db.repositories.diagnoses import DiagnosisRepository
from app.schemas.diagnosis import DiagnosisListOut, DiagnosisOut

logger = logging.getLogger(__name__)


class DiagnosisService:
    """AI plant disease diagnosis orchestration."""

    def __init__(self, db: Session):
        self.db = db
        self.repo = DiagnosisRepository(db)

    async def analyze_image(self, image_file: UploadFile, user_id: int) -> DiagnosisOut:
        """Upload image, forward to AI service, save result.

        1. Save image to ./uploads/diagnoses/{uuid}.jpg
        2. Forward image to AI service: POST http://ai-plant-disease:8001/predict
        3. Parse AI response
        4. Save diagnosis record to DB
        5. Return result
        """
        # 1. Save image to disk
        upload_dir = Path(settings.upload_dir) / "diagnoses"
        upload_dir.mkdir(parents=True, exist_ok=True)

        ext = Path(image_file.filename or "image.jpg").suffix or ".jpg"
        filename = f"{uuid.uuid4()}{ext}"
        file_path = upload_dir / filename

        content = await image_file.read()
        file_path.write_bytes(content)
        logger.info("Saved diagnosis image: %s", file_path)

        # 2. Forward to AI service
        ai_result = await self._call_ai_service(file_path, content)

        # 3 & 4. Save diagnosis to DB
        diagnosis = Diagnosis(
            user_id=user_id,
            image_path=str(file_path),
            disease_name=ai_result["class"],
            confidence=ai_result["confidence"],
            severity=ai_result.get("severity", "unknown"),
            description=ai_result.get("description", ""),
            treatment=ai_result.get("treatment", ""),
            inference_time_ms=ai_result.get("inference_time_ms", 0),
        )
        diagnosis = self.repo.create(diagnosis)

        # 5. Return result
        return self._to_out(diagnosis)

    async def _call_ai_service(
        self, file_path: Path, content: bytes
    ) -> dict:
        """Forward image to the AI plant disease service."""
        url = f"{settings.ai_plant_disease_url}/predict"
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    url,
                    files={"file": (file_path.name, content, "image/jpeg")},
                    timeout=30.0,
                )
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.error("AI service call failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI analysis service is currently unavailable. Please try again later.",
            ) from exc

    def get_diagnosis(self, diagnosis_id: int) -> DiagnosisOut:
        diagnosis = self.repo.get_by_id(diagnosis_id)
        if diagnosis is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Diagnosis not found",
            )
        return self._to_out(diagnosis)

    def list_diagnoses(
        self, *, user_id: int | None = None, offset: int = 0, limit: int = 20
    ) -> DiagnosisListOut:
        if user_id:
            items, total = self.repo.list_by_user(user_id, offset=offset, limit=limit)
        else:
            items, total = self.repo.list_all(offset=offset, limit=limit)
        return DiagnosisListOut(
            items=[self._to_out(d) for d in items],
            total=total,
        )

    @staticmethod
    def _to_out(d: Diagnosis) -> DiagnosisOut:
        # Convert file path to URL path
        image_url = f"/uploads/diagnoses/{Path(d.image_path).name}"
        return DiagnosisOut(
            id=d.id,
            image_url=image_url,
            disease_name=d.disease_name,
            confidence=d.confidence,
            severity=d.severity,
            description=d.description,
            treatment=d.treatment,
            inference_time_ms=d.inference_time_ms,
            created_at=d.created_at,
        )
