import uuid
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.employee import Employee


class ReportingRelationship(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "reporting_relationships"

    employee_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("employees.id", ondelete="CASCADE")
    )
    manager_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL")
    )
    relationship_type: Mapped[str] = mapped_column(String(50), default="direct")
    source: Mapped[str] = mapped_column(String(50), default="ai_inferred")
    confidence_score: Mapped[float] = mapped_column(Float, default=0.0)

    employee: Mapped["Employee"] = relationship(
        back_populates="managed_relationships",
        foreign_keys=[employee_id],
    )
    manager: Mapped[Optional["Employee"]] = relationship(foreign_keys=[manager_id])
