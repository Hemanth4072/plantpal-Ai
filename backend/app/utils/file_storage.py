import uuid
from pathlib import Path

from app.config import get_settings

settings = get_settings()


def ensure_upload_dir() -> Path:
    root = Path(__file__).resolve().parents[2]
    up = root / settings.upload_dir
    up.mkdir(parents=True, exist_ok=True)
    return up


def write_upload(content: bytes, suffix: str = ".jpg") -> tuple[str, Path]:
    uploads = ensure_upload_dir()
    name = f"{uuid.uuid4().hex}{suffix}"
    path = uploads / name
    path.write_bytes(content)
    return name, path


def public_file_url(filename: str) -> str:
    return f"/static/uploads/{filename}"
