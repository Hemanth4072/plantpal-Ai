from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.disease_history import DiseaseHistory
from app.models.plant import Plant
from app.models.user import User
from app.schemas import DiseasePredictResponse
from app.services.notification_service import alert_unhealthy_plant
from app.utils.file_storage import public_file_url, write_upload
from app.utils.security import get_current_user

router = APIRouter(tags=["disease"])


@router.post("/predict-disease", response_model=DiseasePredictResponse)
async def predict_disease(
    file: UploadFile = File(...),
    plant_id: int | None = Form(None),
    current: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DiseasePredictResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file.")

    content = await file.read()
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image too large (max 15MB).")

    _, path = write_upload(content, suffix=Path(file.filename or "upload.jpg").suffix or ".jpg")
    name = path.name

    plant: Plant | None = None
    if plant_id is not None:
        res = await db.execute(select(Plant).where(Plant.id == plant_id, Plant.owner_id == current.id))
        plant = res.scalar_one_or_none()
        if plant is None:
            raise HTTPException(status_code=404, detail="Plant not found")

    heat_name = f"heat_{path.name}"
    heat_rel = path.parent / heat_name

    try:
        from app.ml import predict as ml_predict
    except ImportError as e:
        raise HTTPException(
            status_code=503,
            detail=f"ML dependencies missing: {e}. pip install -r requirements.txt",
        ) from e

    try:
        out = ml_predict.predict_image_bytes(content, save_highlight_path=heat_rel)
    except FileNotFoundError as e:
        raise HTTPException(
            status_code=503,
            detail=str(e),
        ) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model inference failed: {e!s}") from e

    highlight_url = public_file_url(heat_name) if heat_rel.exists() else None

    dh = DiseaseHistory(
        plant_id=plant.id if plant else None,
        user_id=current.id,
        image_path=name,
        disease=out["disease_label"],
        confidence=out["confidence"],
        description=out["description"],
        causes=out["causes"],
        prevention=out["prevention"],
        organic_treatment=out["organic_treatment"],
        chemical_medicine=out["chemical_medicine"],
        fertilizer=out["fertilizer"],
        highlight_image_path=heat_name if heat_rel.exists() else None,
    )
    db.add(dh)

    if plant:
        label_lower = out["disease_key"].lower()
        if label_lower != "healthy":
            plant.health_status = "watch"
            alert_unhealthy_plant(db, current, plant, out["disease_label"])
        else:
            plant.health_status = "healthy"

    await db.commit()
    await db.refresh(dh)

    return DiseasePredictResponse(
        disease=out["disease_label"],
        confidence=out["confidence"],
        description=out["description"],
        causes=out["causes"],
        prevention=out["prevention"],
        organic_treatment=out["organic_treatment"],
        chemical_medicine=out["chemical_medicine"],
        fertilizer=out["fertilizer"],
        medicine=out["medicine"],
        highlight_image_url=highlight_url,
        history_id=dh.id,
    )
