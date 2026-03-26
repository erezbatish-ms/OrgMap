import logging
from dataclasses import dataclass

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)


@dataclass
class ScrapedPerson:
    full_name: str
    title: str | None = None
    department: str | None = None
    profile_image_url: str | None = None
    linkedin_url: str | None = None
    source: str = "website"


async def scrape_company_website(company_name: str, website_url: str | None = None) -> list[ScrapedPerson]:
    """Scrape company website for team/leadership information."""
    persons: list[ScrapedPerson] = []

    if not website_url:
        website_url = await _find_company_website(company_name)
        if not website_url:
            logger.warning(f"Could not find website for {company_name}")
            return persons

    team_pages = await _find_team_pages(website_url)

    async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
        for page_url in team_pages:
            try:
                response = await client.get(page_url)
                if response.status_code == 200:
                    page_persons = _extract_team_members(response.text, page_url)
                    persons.extend(page_persons)
            except Exception as e:
                logger.error(f"Error scraping {page_url}: {e}")

    return persons


async def _find_company_website(company_name: str) -> str | None:
    """Try to find the company's main website URL."""
    # Simple heuristic: try common patterns
    clean_name = company_name.lower().replace(" ", "").replace(",", "").replace(".", "")
    candidates = [
        f"https://www.{clean_name}.com",
        f"https://{clean_name}.com",
        f"https://www.{clean_name}.io",
    ]

    async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
        for url in candidates:
            try:
                response = await client.head(url)
                if response.status_code < 400:
                    return url
            except Exception:
                continue
    return None


async def _find_team_pages(base_url: str) -> list[str]:
    """Find team/about/leadership pages on a website."""
    team_keywords = ["team", "about", "leadership", "people", "staff", "management", "executives"]
    pages = []

    async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
        try:
            response = await client.get(base_url)
            soup = BeautifulSoup(response.text, "lxml")

            for link in soup.find_all("a", href=True):
                href = link["href"].lower()
                text = link.get_text().lower()

                if any(kw in href or kw in text for kw in team_keywords):
                    full_url = href if href.startswith("http") else f"{base_url.rstrip('/')}/{href.lstrip('/')}"
                    if full_url not in pages:
                        pages.append(full_url)
        except Exception as e:
            logger.error(f"Error finding team pages on {base_url}: {e}")

    # Always try common paths
    for path in ["/about", "/team", "/about-us", "/our-team", "/leadership"]:
        url = f"{base_url.rstrip('/')}{path}"
        if url not in pages:
            pages.append(url)

    return pages[:10]  # Limit to 10 pages


def _extract_team_members(html: str, source_url: str) -> list[ScrapedPerson]:
    """Extract team member information from HTML."""
    persons = []
    soup = BeautifulSoup(html, "lxml")

    # Look for common team member patterns
    # Pattern 1: Cards with name and title
    for card in soup.find_all(["div", "article", "li"], class_=lambda c: c and any(
        kw in str(c).lower() for kw in ["team", "member", "person", "staff", "card"]
    )):
        name_elem = card.find(["h2", "h3", "h4", "strong", "span"], class_=lambda c: c and "name" in str(c).lower()) or card.find(["h2", "h3", "h4"])
        title_elem = card.find(["p", "span", "div"], class_=lambda c: c and any(
            kw in str(c).lower() for kw in ["title", "role", "position", "job"]
        ))
        img_elem = card.find("img")

        if name_elem:
            name = name_elem.get_text(strip=True)
            if len(name.split()) >= 2 and len(name) < 100:  # Basic name validation
                person = ScrapedPerson(
                    full_name=name,
                    title=title_elem.get_text(strip=True) if title_elem else None,
                    profile_image_url=img_elem.get("src") if img_elem else None,
                    source="website",
                )

                # Look for LinkedIn link
                linkedin_link = card.find("a", href=lambda h: h and "linkedin.com" in h)
                if linkedin_link:
                    person.linkedin_url = linkedin_link["href"]

                persons.append(person)

    return persons
