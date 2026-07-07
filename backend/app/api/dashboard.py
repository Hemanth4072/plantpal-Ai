from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.user import User
from app.schemas import DashboardStats, PlantPublic
from app.services.dashboard_service import build_dashboard
from app.utils.security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardStats)
async def dashboard(
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DashboardStats:
    data = await build_dashboard(db, current)
    plants = [PlantPublic.model_validate(p) for p in data["plants"]]
    return DashboardStats(
        total_plants=data["total_plants"],
        healthy=data["healthy"],
        attention=data["attention"],
        critical=data["critical"],
        disease_counts=data["disease_counts"],
        recent_predictions=data["recent_predictions"],
        notifications=data["notifications"],
        plants=plants,
        trend=data["trend"],
        recommendations=data.get("recommendations", []),
    )
