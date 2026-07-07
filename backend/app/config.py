from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    secret_key: str = "dev-secret-change-in-production-min-32-chars-long"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    database_url: str = "sqlite+aiosqlite:///./plant_pal.db"

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    disease_model_path: str = Field(
        default="app/ml/artifacts/plant_disease_model.keras",
        validation_alias="MODEL_PATH",
    )
    class_names_path: str = "app/ml/artifacts/class_names.json"
    upload_dir: str = "uploads"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
