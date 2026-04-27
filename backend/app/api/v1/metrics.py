from datetime import datetime

from fastapi import APIRouter, Query

from app.api.deps import CurrentUserDep, DBSessionDep
from app.db.repositories.readings import ReadingsRepository
from app.schemas.reading import ReadingsResponse
from app.services.reading_service import ReadingService

router = APIRouter()


@router.get("/readings", response_model=ReadingsResponse)
def get_readings(
    db: DBSessionDep,
    current_user: CurrentUserDep,
    sensor_type: str,
    bucket: str,
    from_: datetime = Query(alias="from"),
    to: datetime = Query(alias="to"),
) -> ReadingsResponse:
    """Get historical sensor readings with time bucketing."""
    repository = ReadingsRepository(db)
    service = ReadingService(repository)
    return service.get_readings(
        sensor_type=sensor_type,
        start_at=from_,
        end_at=to,
        bucket=bucket,
    )
