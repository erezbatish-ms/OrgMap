from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class EmployeeCreate(BaseModel):
    company_id: UUID
    full_name: str
    title: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    linkedin_url: Optional[str] = None
    profile_image_url: Optional[str] = None
    seniority_level: Optional[str] = None
    source: str = "manual"


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    title: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    linkedin_url: Optional[str] = None
    profile_image_url: Optional[str] = None
    seniority_level: Optional[str] = None
    is_manually_edited: bool = True


class ManagerUpdate(BaseModel):
    manager_id: Optional[UUID] = None


class EmployeeResponse(BaseModel):
    id: UUID
    company_id: UUID
    full_name: str
    title: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    linkedin_url: Optional[str] = None
    profile_image_url: Optional[str] = None
    seniority_level: Optional[str] = None
    source: str
    confidence_score: float
    is_manually_edited: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
