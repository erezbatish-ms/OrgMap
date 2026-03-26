"""Celery tasks for background scraping (future use).

Currently, scraping runs via FastAPI BackgroundTasks.
This module will be activated when Celery + Redis are configured
for more robust job processing with retries and monitoring.
"""
import logging

logger = logging.getLogger(__name__)


# Future: Celery task definitions
# from celery import Celery
# celery_app = Celery("orgmap", broker=settings.redis_url)
#
# @celery_app.task
# def run_scraping_task(job_id: str, company_id: str, company_name: str):
#     import asyncio
#     from app.services.scraping.orchestrator import run_scraping_pipeline
#     asyncio.run(run_scraping_pipeline(job_id, company_id, company_name))
