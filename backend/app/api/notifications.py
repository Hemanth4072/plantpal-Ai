from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.notification import Notification
from app.models.user import User
from app.utils.security import get_current_user

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
async def list_notifications(
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    res = await db.execute(
        select(Notification).where(Notification.user_id == current.id).order_by(Notification.created_at.desc())
    )
    rows = res.scalars().all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
        }
        for n in rows
    ]


@router.patch("/{notif_id}/read")
async def mark_read(
    notif_id: int,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(
        select(Notification).where(Notification.id == notif_id, Notification.user_id == current.id)
    )
    n = res.scalar_one_or_none()
    if n is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    await db.commit()
    return {"id": n.id, "is_read": True}


@router.post("/mark-all-read")
async def mark_all(
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    await db.execute(update(Notification).where(Notification.user_id == current.id).values(is_read=True))
    await db.commit()
    return {"ok": True}
