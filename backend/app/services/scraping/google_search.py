import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


async def search_company_team_pages(company_name: str) -> list[str]:
    """Use Google Custom Search to find team/leadership pages."""
    if not settings.google_api_key or not settings.google_cse_id:
        logger.warning("Google API key or CSE ID not configured")
        return []

    urls = []
    queries = [
        f'"{company_name}" team leadership page',
        f'site:linkedin.com/company "{company_name}"',
    ]

    async with httpx.AsyncClient(timeout=15) as client:
        for query in queries:
            try:
                response = await client.get(
                    "https://www.googleapis.com/customsearch/v1",
                    params={
                        "key": settings.google_api_key,
                        "cx": settings.google_cse_id,
                        "q": query,
                        "num": 5,
                    },
                )
                if response.status_code == 200:
                    data = response.json()
                    for item in data.get("items", []):
                        urls.append(item["link"])
            except Exception as e:
                logger.error(f"Google search error for '{query}': {e}")

    return urls


async def search_linkedin_profiles(company_name: str, names: list[str]) -> dict[str, str]:
    """Search for LinkedIn profile URLs for known employee names."""
    name_to_url: dict[str, str] = {}

    if not settings.google_api_key or not settings.google_cse_id:
        return name_to_url

    async with httpx.AsyncClient(timeout=15) as client:
        for name in names[:10]:  # Limit to conserve free quota
            try:
                response = await client.get(
                    "https://www.googleapis.com/customsearch/v1",
                    params={
                        "key": settings.google_api_key,
                        "cx": settings.google_cse_id,
                        "q": f'site:linkedin.com/in "{name}" "{company_name}"',
                        "num": 1,
                    },
                )
                if response.status_code == 200:
                    data = response.json()
                    items = data.get("items", [])
                    if items and "linkedin.com/in/" in items[0]["link"]:
                        name_to_url[name] = items[0]["link"]
            except Exception as e:
                logger.error(f"LinkedIn search error for {name}: {e}")

    return name_to_url
