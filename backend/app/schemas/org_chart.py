from typing import Optional
from uuid import UUID

from pydantic import BaseModel

from app.schemas.employee import EmployeeResponse


class OrgChartNode(BaseModel):
    employee: EmployeeResponse
    children: list["OrgChartNode"] = []
    relationship_type: str = "direct"
    confidence_score: float = 0.0


class ScrapingJobCreate(BaseModel):
    company_id: UUID


class ScrapingJobResponse(BaseModel):
    id: UUID
    company_id: UUID
    status: str
    source: Optional[str] = None
    results_summary: Optional[dict] = None
    error_message: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None

    model_config = {"from_attributes": True}
