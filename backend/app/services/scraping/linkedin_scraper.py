import logging
from dataclasses import dataclass

import httpx

from app.config import settings
from app.services.scraping.website_scraper import ScrapedPerson

logger = logging.getLogger(__name__)


async def fetch_linkedin_profiles(company_name: str, known_names: list[str] | None = None) -> list[ScrapedPerson]:
    """Fetch LinkedIn profile data using available free APIs."""
    persons: list[ScrapedPerson] = []

    # Try OutX free tier if API key available
    if settings.outx_api_key:
        outx_results = await _fetch_from_outx(company_name, known_names)
        persons.extend(outx_results)

    return persons


async def _fetch_from_outx(company_name: str, known_names: list[str] | None = None) -> list[ScrapedPerson]:
    """Fetch data from OutX API free tier."""
    persons: list[ScrapedPerson] = []

    if not settings.outx_api_key:
        return persons

    headers = {
        "Authorization": f"Bearer {settings.outx_api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=30) as client:
        # If we have specific names, enrich them
        if known_names:
            for name in known_names[:10]:  # Limit to 10 on free tier
                try:
                    # Search for profile by name + company
                    response = await client.post(
                        "https://api.outx.ai/linkedin/fetch-profile",
                        headers=headers,
                        json={"query": f"{name} {company_name}"},
                    )
                    if response.status_code == 200:
                        data = response.json()
                        if data.get("full_name"):
                            persons.append(ScrapedPerson(
                                full_name=data["full_name"],
                                title=data.get("headline") or data.get("title"),
                                linkedin_url=data.get("linkedin_url"),
                                profile_image_url=data.get("profile_image_url"),
                                source="linkedin",
                            ))
                except Exception as e:
                    logger.error(f"OutX error for {name}: {e}")

    return persons
