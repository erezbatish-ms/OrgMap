import uuid
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.company import Company
    from app.models.relationship import ReportingRelationship


class Employee(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "employees"

    company_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"))
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String(255))
    department: Mapped[Optional[str]] = mapped_column(String(255))
    email: Mapped[Optional[str]] = mapped_column(String(255))
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(2048))
    profile_image_url: Mapped[Optional[str]] = mapped_column(String(2048))
    seniority_level: Mapped[Optional[str]] = mapped_column(String(50))
    source: Mapped[str] = mapped_column(String(50), default="manual")
    confidence_score: Mapped[float] = mapped_column(Float, default=0.0)
    is_manually_edited: Mapped[bool] = mapped_column(Boolean, default=False)

    company: Mapped["Company"] = relationship(back_populates="employees")
    managed_relationships: Mapped[list["ReportingRelationship"]] = relationship(
        back_populates="employee",
        foreign_keys="ReportingRelationship.employee_id",
        cascade="all, delete-orphan",
    )
