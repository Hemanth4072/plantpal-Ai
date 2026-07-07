from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import Notification
from app.models.plant import Plant
from app.models.user import User


async def alert_unhealthy_plant(db: AsyncSession, user: User, plant: Plant, disease_label: str) -> None:
    n = Notification(
        user_id=user.id,
        title=f"Health alert: {plant.name}",
        message=f"Latest scan suggests {disease_label}. Review care steps and re-scan after treatment.",
        category="health",
    )
    db.add(n)


async def water_reminder(db: AsyncSession, user: User, plant: Plant) -> None:
    n = Notification(
        user_id=user.id,
        title=f"Water reminder: {plant.name}",
        message="Your schedule indicates watering may be due soon.",
        category="water",
    )
    db.add(n)
