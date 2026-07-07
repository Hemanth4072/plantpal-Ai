from fastapi import APIRouter, Depends
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.disease_history import DiseaseHistory
from app.models.plant import Plant
from app.models.user import User
from app.schemas import DiseaseHistoryPublic
from app.utils.security import get_current_user

router = APIRouter(prefix="/history", tags=["history"])


@router.get("/diseases", response_model=list[DiseaseHistoryPublic])
async def disease_history(
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 100,
) -> list[DiseaseHistory]:
    scope = or_(DiseaseHistory.user_id == current.id, Plant.owner_id == current.id)
    res = await db.execute(
        select(DiseaseHistory)
        .outerjoin(Plant, DiseaseHistory.plant_id == Plant.id)
        .where(scope)
        .order_by(DiseaseHistory.created_at.desc())
        .limit(min(limit, 500))
    )
    return list(res.scalars().all())
