from datetime import date, datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.disease_history import DiseaseHistory
    from app.models.care_log import CareLog


class Plant(Base):
    __tablename__ = "plants"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    species: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    health_status: Mapped[str] = mapped_column(String(32), default="healthy")
    humidity_pct: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    temperature_c: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    light_hours: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    soil_ph: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    watering_interval_days: Mapped[int] = mapped_column(Integer, default=7)
    last_watered_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    next_water_due: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner: Mapped["User"] = relationship(back_populates="plants")
    disease_history: Mapped[List["DiseaseHistory"]] = relationship(
        back_populates="plant", cascade="all, delete-orphan"
    )
    care_logs: Mapped[List["CareLog"]] = relationship(back_populates="plant", cascade="all, delete-orphan")
