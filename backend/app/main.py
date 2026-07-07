import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import auth, chat, dashboard, disease, history, notifications, plants, upload
from app.config import get_settings
from app.database.session import init_db
from app.services.ollama_service import check_ollama_available, warmup_ollama
from app.utils.file_storage import ensure_upload_dir

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    ensure_upload_dir()
    asyncio.create_task(warmup_ollama())
    yield


app = FastAPI(
    title="Plant Pal AI",
    description="Intelligent Plant Health Monitoring and Care Recommendation System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(disease.router)
app.include_router(chat.router)
app.include_router(dashboard.router)
app.include_router(upload.router)
app.include_router(plants.router)
app.include_router(notifications.router)
app.include_router(history.router)

uploads = ensure_upload_dir()
app.mount("/static/uploads", StaticFiles(directory=str(uploads)), name="uploads")


@app.get("/health")
async def health() -> dict:
    ollama_ok, ollama_detail = await check_ollama_available()
    return {
        "status": "ok",
        "service": "plant-pal-ai",
        "ollama": {"available": ollama_ok, "detail": ollama_detail},
    }
