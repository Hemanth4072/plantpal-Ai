from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str
    is_active: bool
    created_at: datetime


class PlantCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    species: Optional[str] = None
    location: Optional[str] = None
    watering_interval_days: int = Field(default=7, ge=1, le=90)
    notes: Optional[str] = None


class PlantUpdate(BaseModel):
    name: Optional[str] = None
    species: Optional[str] = None
    location: Optional[str] = None
    health_status: Optional[str] = None
    humidity_pct: Optional[int] = Field(default=None, ge=0, le=100)
    temperature_c: Optional[int] = Field(default=None, ge=-10, le=55)
    light_hours: Optional[int] = Field(default=None, ge=0, le=24)
    soil_ph: Optional[float] = Field(default=None, ge=3.0, le=10.0)
    watering_interval_days: Optional[int] = Field(default=None, ge=1, le=90)
    last_watered_at: Optional[date] = None
    next_water_due: Optional[date] = None
    notes: Optional[str] = None
    image_url: Optional[str] = None


class PlantPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    name: str
    species: Optional[str]
    location: Optional[str]
    health_status: str
    humidity_pct: Optional[int]
    temperature_c: Optional[int]
    light_hours: Optional[int]
    soil_ph: Optional[float]
    watering_interval_days: int
    last_watered_at: Optional[date]
    next_water_due: Optional[date]
    notes: Optional[str]
    image_url: Optional[str]
    created_at: datetime
    updated_at: datetime


class DiseasePredictResponse(BaseModel):
    disease: str
    confidence: float = Field(..., description="0-100 confidence percentage")
    description: str
    causes: str
    prevention: str
    organic_treatment: str
    chemical_medicine: str
    fertilizer: str
    medicine: str = Field(..., description="Alias summarizing chemical options")
    highlight_image_url: Optional[str] = None
    history_id: Optional[int] = None


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)


class ChatResponse(BaseModel):
    reply: str


class UploadResponse(BaseModel):
    file_url: str
    filename: str


class DashboardStats(BaseModel):
    total_plants: int
    healthy: int
    attention: int
    critical: int
    disease_counts: dict
    recent_predictions: List[dict]
    notifications: List[dict]
    plants: List[PlantPublic]
    trend: List[dict]
    recommendations: List[dict] = Field(default_factory=list)


class CareLogCreate(BaseModel):
    action: str = Field(min_length=1, max_length=120)
    detail: Optional[str] = None


class CareLogPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plant_id: int
    action: str
    detail: Optional[str]
    created_at: datetime


class DiseaseHistoryPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plant_id: Optional[int]
    disease: str
    confidence: float
    description: Optional[str]
    causes: Optional[str]
    prevention: Optional[str]
    organic_treatment: Optional[str]
    chemical_medicine: Optional[str]
    fertilizer: Optional[str]
    image_path: Optional[str]
    highlight_image_path: Optional[str]
    created_at: datetime
