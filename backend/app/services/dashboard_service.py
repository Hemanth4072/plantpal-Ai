from datetime import date, timedelta
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.disease_history import DiseaseHistory
from app.models.notification import Notification
from app.models.plant import Plant
from app.models.user import User


async def build_dashboard(db: AsyncSession, user: User) -> dict[str, Any]:
    plants_result = await db.execute(
        select(Plant)
        .where(Plant.owner_id == user.id)
        .options(selectinload(Plant.disease_history))
        .order_by(Plant.updated_at.desc())
    )
    plants = list(plants_result.scalars().unique().all())

    total = len(plants)
    healthy = sum(1 for p in plants if (p.health_status or "").lower() == "healthy")
    attention = sum(1 for p in plants if (p.health_status or "").lower() in ("watch", "warning", "monitor"))
    critical = sum(1 for p in plants if (p.health_status or "").lower() in ("critical", "diseased", "infected"))

    scope = or_(DiseaseHistory.user_id == user.id, Plant.owner_id == user.id)

    dh_result = await db.execute(
        select(DiseaseHistory.disease, func.count(DiseaseHistory.id))
        .outerjoin(Plant, DiseaseHistory.plant_id == Plant.id)
        .where(scope)
        .group_by(DiseaseHistory.disease)
    )
    disease_counts = {row[0]: row[1] for row in dh_result.all()}

    recent_pred_result = await db.execute(
        select(DiseaseHistory)
        .outerjoin(Plant, DiseaseHistory.plant_id == Plant.id)
        .where(scope)
        .order_by(DiseaseHistory.created_at.desc())
        .limit(8)
    )
    recent_predictions = [
        {
            "id": r.id,
            "disease": r.disease,
            "confidence": r.confidence,
            "created_at": r.created_at.isoformat(),
            "plant_id": r.plant_id,
        }
        for r in recent_pred_result.scalars().all()
    ]

    notif_result = await db.execute(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(15)
    )
    notifications = [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
        }
        for n in notif_result.scalars().all()
    ]

    # Simple 14-day trend from disease_history counts
    trend_start = date.today() - timedelta(days=13)
    trend_result = await db.execute(
        select(func.date(DiseaseHistory.created_at), func.count(DiseaseHistory.id))
        .outerjoin(Plant, DiseaseHistory.plant_id == Plant.id)
        .where(scope)
        .where(func.date(DiseaseHistory.created_at) >= trend_start)
        .group_by(func.date(DiseaseHistory.created_at))
        .order_by(func.date(DiseaseHistory.created_at))
    )
    trend_map = {str(row[0]): row[1] for row in trend_result.all()}
    trend = []
    for i in range(14):
        d = trend_start + timedelta(days=i)
        key = d.isoformat()
        trend.append({"date": key, "scans": trend_map.get(key, 0)})

    recommendations = await smart_recommendations(plants)

    return {
        "total_plants": total,
        "healthy": healthy,
        "attention": attention,
        "critical": critical,
        "disease_counts": disease_counts,
        "recent_predictions": recent_predictions,
        "notifications": notifications,
        "plants": plants,
        "trend": trend,
        "recommendations": recommendations,
    }


async def smart_recommendations(plants: list[Plant]) -> list[dict[str, Any]]:
    tips: list[dict[str, Any]] = []
    today = date.today()
    for p in plants:
        status = (p.health_status or "healthy").lower()
        if status in ("critical", "diseased", "infected"):
            tips.append(
                {
                    "plant_id": p.id,
                    "plant_name": p.name,
                    "type": "health",
                    "title": "Urgent plant check",
                    "detail": f"{p.name} may need inspection and possible treatment.",
                }
            )
        if p.next_water_due and p.next_water_due <= today:
            tips.append(
                {
                    "plant_id": p.id,
                    "plant_name": p.name,
                    "type": "water",
                    "title": "Watering due",
                    "detail": f"Water {p.name} and log the care event in the dashboard.",
                }
            )
        if p.soil_ph is not None and (p.soil_ph < 5.5 or p.soil_ph > 7.5):
            tips.append(
                {
                    "plant_id": p.id,
                    "plant_name": p.name,
                    "type": "soil",
                    "title": "Soil pH adjustment",
                    "detail": "Test soil and amend with lime (raise pH) or sulfur/peat (lower pH) per species.",
                }
            )
        if p.humidity_pct is not None and p.humidity_pct < 40:
            tips.append(
                {
                    "plant_id": p.id,
                    "plant_name": p.name,
                    "type": "humidity",
                    "title": "Low humidity",
                    "detail": "Group plants, use pebble trays or a humidifier for sensitive foliage.",
                }
            )
    return tips[:12]
