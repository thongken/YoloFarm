from fastapi import APIRouter

from app.api.deps import CurrentUserDep, DBSessionDep
from app.schemas.dashboard import DashboardLiveResponse
from app.services.dashboard_service import DashboardService

router = APIRouter()


@router.get("/live", response_model=DashboardLiveResponse)
async def get_live_data(
    db: DBSessionDep,
    current_user: CurrentUserDep,
) -> DashboardLiveResponse:
    """Get live sensor readings + device states for the dashboard."""
    service = DashboardService(db)
    return await service.get_live_data()
