from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.employee import Employee
from app.models.relationship import ReportingRelationship
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeResponse,
    EmployeeUpdate,
    ManagerUpdate,
)

router = APIRouter()


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
async def create_employee(data: EmployeeCreate, db: AsyncSession = Depends(get_db)):
    employee = Employee(**data.model_dump())
    db.add(employee)
    await db.flush()
    await db.refresh(employee)
    return employee


@router.get("/companies/{company_id}/employees", response_model=list[EmployeeResponse])
async def list_employees(company_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Employee).where(Employee.company_id == company_id).order_by(Employee.full_name)
    )
    return result.scalars().all()


@router.get("/employees/{employee_id}", response_model=EmployeeResponse)
async def get_employee(employee_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Employee).where(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
async def update_employee(
    employee_id: UUID, data: EmployeeUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Employee).where(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(employee, key, value)
    employee.is_manually_edited = True

    await db.flush()
    await db.refresh(employee)
    return employee


@router.put("/employees/{employee_id}/manager")
async def update_manager(
    employee_id: UUID, data: ManagerUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Employee).where(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Remove existing direct report relationship
    existing = await db.execute(
        select(ReportingRelationship).where(
            ReportingRelationship.employee_id == employee_id,
            ReportingRelationship.relationship_type == "direct",
        )
    )
    for rel in existing.scalars().all():
        await db.delete(rel)

    # Create new relationship if manager specified
    if data.manager_id:
        relationship = ReportingRelationship(
            employee_id=employee_id,
            manager_id=data.manager_id,
            relationship_type="direct",
            source="manual",
            confidence_score=1.0,
        )
        db.add(relationship)

    await db.flush()
    return {"status": "updated", "employee_id": str(employee_id), "manager_id": str(data.manager_id) if data.manager_id else None}


@router.delete("/employees/{employee_id}", status_code=204)
async def delete_employee(employee_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Employee).where(Employee.id == employee_id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    await db.delete(employee)
