from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.company import Company
from app.models.employee import Employee
from app.models.relationship import ReportingRelationship
from app.schemas.org_chart import OrgChartNode
from app.schemas.employee import EmployeeResponse

router = APIRouter()


async def build_org_tree(
    db: AsyncSession, company_id: UUID
) -> OrgChartNode | None:
    """Build org chart tree using recursive approach."""
    # Get all employees for this company
    emp_result = await db.execute(
        select(Employee).where(Employee.company_id == company_id)
    )
    employees = {e.id: e for e in emp_result.scalars().all()}

    if not employees:
        return None

    # Get all relationships
    emp_ids = list(employees.keys())
    rel_result = await db.execute(
        select(ReportingRelationship).where(
            ReportingRelationship.employee_id.in_(emp_ids)
        )
    )
    relationships = rel_result.scalars().all()

    # Build parent-child mapping
    children_map: dict[UUID | None, list[tuple[Employee, ReportingRelationship | None]]] = {}
    employees_with_manager = set()

    for rel in relationships:
        if rel.manager_id not in children_map:
            children_map[rel.manager_id] = []
        if rel.employee_id in employees:
            children_map[rel.manager_id].append((employees[rel.employee_id], rel))
            employees_with_manager.add(rel.employee_id)

    # Find root employees (no manager)
    root_employees = [e for eid, e in employees.items() if eid not in employees_with_manager]

    if not root_employees:
        # If everyone has a manager, pick the highest seniority
        seniority_order = ["c_suite", "vp", "director", "manager", "senior", "mid", "junior"]
        root_employees = sorted(
            employees.values(),
            key=lambda e: seniority_order.index(e.seniority_level) if e.seniority_level in seniority_order else 99,
        )[:1]

    def build_node(employee: Employee, rel: ReportingRelationship | None = None) -> OrgChartNode:
        child_entries = children_map.get(employee.id, [])
        children = [build_node(child_emp, child_rel) for child_emp, child_rel in child_entries]
        return OrgChartNode(
            employee=EmployeeResponse.model_validate(employee),
            children=children,
            relationship_type=rel.relationship_type if rel else "direct",
            confidence_score=rel.confidence_score if rel else 1.0,
        )

    if len(root_employees) == 1:
        return build_node(root_employees[0])

    # Multiple roots — create a virtual root or return first
    return build_node(root_employees[0])


@router.get("/companies/{company_id}/org-chart", response_model=OrgChartNode | None)
async def get_org_chart(company_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    tree = await build_org_tree(db, company_id)
    return tree
