from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.schemas import UploadResponse
from app.utils.file_storage import public_file_url, write_upload
from app.utils.security import get_current_user
from app.models.user import User

router = APIRouter(prefix="/upload", tags=["upload"])


@router.post("", response_model=UploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    current: User = Depends(get_current_user),
) -> UploadResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are supported.")
    content = await file.read()
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 15MB).")
    name, _ = write_upload(content, suffix=Path(file.filename or "image.jpg").suffix or ".jpg")
    return UploadResponse(file_url=public_file_url(name), filename=name)
