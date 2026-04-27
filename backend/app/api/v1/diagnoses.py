from fastapi import APIRouter, File, UploadFile

from app.api.deps import CurrentUserDep, DBSessionDep
from app.schemas.diagnosis import DiagnosisListOut, DiagnosisOut
from app.services.diagnosis_service import DiagnosisService

router = APIRouter()


@router.post("/analyze", response_model=DiagnosisOut)
async def analyze_image(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    file: UploadFile = File(...),
) -> DiagnosisOut:
    """Upload a plant leaf image and get AI disease diagnosis."""
    service = DiagnosisService(db)
    return await service.analyze_image(file, current_user.id)


@router.get("", response_model=DiagnosisListOut)
def list_diagnoses(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    offset: int = 0,
    limit: int = 20,
) -> DiagnosisListOut:
    """List diagnosis history (paginated)."""
    service = DiagnosisService(db)
    return service.list_diagnoses(user_id=current_user.id, offset=offset, limit=limit)


@router.get("/{diagnosis_id}", response_model=DiagnosisOut)
def get_diagnosis(
    diagnosis_id: int,
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> DiagnosisOut:
    """Get a single diagnosis detail."""
    service = DiagnosisService(db)
    return service.get_diagnosis(diagnosis_id)
