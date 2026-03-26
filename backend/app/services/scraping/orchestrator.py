import logging
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select

from app.db.database import async_session
from app.models.company import Company
from app.models.employee import Employee
from app.models.relationship import ReportingRelationship
from app.models.scraping_job import ScrapingJob
from app.services.ai.hierarchy_inference import infer_hierarchy
from app.services.scraping.google_search import search_company_team_pages
from app.services.scraping.linkedin_scraper import fetch_linkedin_profiles
from app.services.scraping.website_scraper import ScrapedPerson, scrape_company_website

logger = logging.getLogger(__name__)


async def run_scraping_pipeline(job_id: str, company_id: str, company_name: str):
    """Main scraping pipeline orchestrator."""
    async with async_session() as db:
        try:
            # Update job status
            job = await db.get(ScrapingJob, UUID(job_id))
            if not job:
                return
            job.status = "running"
            job.started_at = datetime.now(timezone.utc)
            await db.commit()

            all_persons: list[ScrapedPerson] = []

            # Step 1: Scrape company website
            logger.info(f"[{company_name}] Step 1: Scraping company website...")
            company = await db.get(Company, UUID(company_id))
            website_persons = await scrape_company_website(
                company_name, company.website_url if company else None
            )
            all_persons.extend(website_persons)
            logger.info(f"[{company_name}] Found {len(website_persons)} people from website")

            # Step 2: Google search for additional pages
            logger.info(f"[{company_name}] Step 2: Searching Google for team pages...")
            team_page_urls = await search_company_team_pages(company_name)
            for url in team_page_urls[:5]:
                additional = await scrape_company_website(company_name, url)
                all_persons.extend(additional)

            # Step 3: LinkedIn enrichment
            logger.info(f"[{company_name}] Step 3: LinkedIn enrichment...")
            known_names = [p.full_name for p in all_persons]
            linkedin_persons = await fetch_linkedin_profiles(company_name, known_names)
            all_persons.extend(linkedin_persons)

            # Deduplicate by name
            seen_names: set[str] = set()
            unique_persons: list[ScrapedPerson] = []
            for person in all_persons:
                normalized = person.full_name.strip().lower()
                if normalized not in seen_names:
                    seen_names.add(normalized)
                    unique_persons.append(person)

            logger.info(f"[{company_name}] Total unique people found: {len(unique_persons)}")

            # Step 4: Store employees in DB
            employees: list[Employee] = []
            for person in unique_persons:
                emp = Employee(
                    company_id=UUID(company_id),
                    full_name=person.full_name,
                    title=person.title,
                    department=person.department,
                    linkedin_url=person.linkedin_url,
                    profile_image_url=person.profile_image_url,
                    source=person.source,
                    confidence_score=0.5,
                )
                db.add(emp)
                employees.append(emp)

            await db.flush()

            # Step 5: AI hierarchy inference
            hierarchy: list[dict] = []
            if employees:
                logger.info(f"[{company_name}] Step 5: AI hierarchy inference...")
                employee_data = [
                    {"id": str(e.id), "name": e.full_name, "title": e.title, "department": e.department}
                    for e in employees
                ]
                hierarchy = await infer_hierarchy(company_name, employee_data)

                # Store relationships
                for rel in hierarchy:
                    relationship = ReportingRelationship(
                        employee_id=UUID(rel["employee_id"]),
                        manager_id=UUID(rel["manager_id"]) if rel.get("manager_id") else None,
                        relationship_type=rel.get("type", "direct"),
                        source="ai_inferred",
                        confidence_score=rel.get("confidence", 0.5),
                    )
                    db.add(relationship)

                    # Update employee seniority
                    for emp in employees:
                        if str(emp.id) == rel["employee_id"]:
                            emp.seniority_level = rel.get("seniority_level")
                            break

            # Update job as completed
            job.status = "completed"
            job.completed_at = datetime.now(timezone.utc)
            job.results_summary = {
                "total_found": len(unique_persons),
                "from_website": len(website_persons),
                "from_linkedin": len(linkedin_persons),
                "relationships_inferred": len(hierarchy) if employees else 0,
            }
            await db.commit()
            logger.info(f"[{company_name}] Pipeline completed successfully")

        except Exception as e:
            logger.error(f"[{company_name}] Pipeline failed: {e}", exc_info=True)
            async with async_session() as error_db:
                job = await error_db.get(ScrapingJob, UUID(job_id))
                if job:
                    job.status = "failed"
                    job.error_message = str(e)
                    job.completed_at = datetime.now(timezone.utc)
                    await error_db.commit()
