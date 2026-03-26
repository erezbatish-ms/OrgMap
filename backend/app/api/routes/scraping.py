from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.company import Company
from app.models.scraping_job import ScrapingJob
from app.schemas.org_chart import ScrapingJobResponse
from app.services.scraping.orchestrator import run_scraping_pipeline

router = APIRouter()


@router.post("/companies/{company_id}/scrape", response_model=ScrapingJobResponse, status_code=201)
async def trigger_scraping(
    company_id: UUID,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    job = ScrapingJob(company_id=company_id, status="pending", source="all")
    db.add(job)
    await db.flush()
    await db.refresh(job)

    # Run scraping in background
    background_tasks.add_task(run_scraping_pipeline, str(job.id), str(company_id), company.name)

    return job


@router.get("/jobs/{job_id}", response_model=ScrapingJobResponse)
async def get_job_status(job_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ScrapingJob).where(ScrapingJob.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job
