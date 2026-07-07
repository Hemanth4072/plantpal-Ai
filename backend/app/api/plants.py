from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.care_log import CareLog
from app.models.plant import Plant
from app.models.user import User
from app.schemas import CareLogCreate, CareLogPublic, PlantCreate, PlantPublic, PlantUpdate
from app.utils.security import get_current_user

router = APIRouter(prefix="/plants", tags=["plants"])


@router.get("", response_model=list[PlantPublic])
async def list_plants(
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Plant]:
    res = await db.execute(select(Plant).where(Plant.owner_id == current.id).order_by(Plant.name))
    return list(res.scalars().all())


@router.post("", response_model=PlantPublic, status_code=status.HTTP_201_CREATED)
async def create_plant(
    body: PlantCreate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Plant:
    plant = Plant(
        owner_id=current.id,
        name=body.name.strip(),
        species=body.species.strip() if body.species else None,
        location=body.location.strip() if body.location else None,
        watering_interval_days=body.watering_interval_days,
        notes=body.notes,
        health_status="healthy",
    )
    db.add(plant)
    await db.commit()
    await db.refresh(plant)
    return plant


@router.get("/{plant_id}", response_model=PlantPublic)
async def get_plant(
    plant_id: int,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Plant:
    res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
    plant = res.scalar_one_or_none()
    if plant is None:
        raise HTTPException(status_code=404, detail="Plant not found")
    return plant


@router.patch("/{plant_id}", response_model=PlantPublic)
async def update_plant(
    plant_id: int,
    body: PlantUpdate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Plant:
    res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
    plant = res.scalar_one_or_none()
    if plant is None:
        raise HTTPException(status_code=404, detail="Plant not found")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        if v is None and k in ("species", "location", "notes", "image_url"):
            setattr(plant, k, v)
        elif v is not None:
            if isinstance(v, str):
                setattr(plant, k, v.strip())
            else:
                setattr(plant, k, v)
    await db.commit()
    await db.refresh(plant)
    return plant


@router.delete("/{plant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_plant(
    plant_id: int,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
    plant = res.scalar_one_or_none()
    if plant is None:
        raise HTTPException(status_code=404, detail="Plant not found")
    await db.delete(plant)
    await db.commit()


@router.post("/{plant_id}/care-logs", response_model=CareLogPublic, status_code=status.HTTP_201_CREATED)
async def add_care_log(
    plant_id: int,
    body: CareLogCreate,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CareLog:
    res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
    plant = res.scalar_one_or_none()
    if plant is None:
        raise HTTPException(status_code=404, detail="Plant not found")
    log = CareLog(plant_id=plant.id, action=body.action.strip(), detail=body.detail)
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return log


@router.get("/{plant_id}/care-logs", response_model=list[CareLogPublic])
async def list_care_logs(
    plant_id: int,
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[CareLog]:
    res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
    plant = res.scalar_one_or_none()
    if plant is None:
        raise HTTPException(status_code=404, detail="Plant not found")
    lr = await db.execute(select(CareLog).where(CareLog.plant_id == plant.id).order_by(CareLog.created_at.desc()))
    return list(lr.scalars().all())
