from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base

if TYPE_CHECKING:
    from app.models.plant import Plant
    from app.models.user import User


class DiseaseHistory(Base):
    __tablename__ = "disease_history"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    plant_id: Mapped[Optional[int]] = mapped_column(ForeignKey("plants.id", ondelete="SET NULL"), nullable=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    image_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    disease: Mapped[str] = mapped_column(String(160), nullable=False)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    causes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    prevention: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    organic_treatment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    chemical_medicine: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    fertilizer: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    highlight_image_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    plant: Mapped[Optional["Plant"]] = relationship(back_populates="disease_history")
    owner: Mapped[Optional["User"]] = relationship("User", foreign_keys=[user_id])
