---
name: scraping-pipeline
description: Knowledge about OrgMap's data scraping pipeline and data sources
---

# OrgMap Scraping Pipeline

## Pipeline Stages
The scraping orchestrator (`backend/app/services/scraping/orchestrator.py`) runs these stages in sequence:

1. **Website Scraping** — Scrapes the company's website for team/leadership pages
2. **Google Search** — Finds additional team pages and LinkedIn profiles via Google Custom Search
3. **LinkedIn Enrichment** — Enriches known employees with LinkedIn data via OutX API
4. **Deduplication** — Merges records by normalized name
5. **AI Hierarchy Inference** — Sends all employees to Azure OpenAI GPT-4o to infer the reporting tree
6. **Storage** — Saves employees and relationships to PostgreSQL

## Data Sources

### Website Scraper (`website_scraper.py`)
- Uses `httpx` + `BeautifulSoup4` with `lxml` parser
- Finds team pages by crawling links with keywords: team, about, leadership, people, staff
- Extracts: name, title, image URL, LinkedIn URL from team member cards
- Respects rate limits (max 10 pages per company)

### Google Custom Search (`google_search.py`)
- Uses Google Custom Search API (free tier: 100 queries/day)
- Searches for: team pages, LinkedIn company page, individual LinkedIn profiles
- Requires `GOOGLE_API_KEY` and `GOOGLE_CSE_ID` environment variables

### LinkedIn Scraper (`linkedin_scraper.py`)
- Uses OutX API (free tier) for profile enrichment
- Enriches known names with LinkedIn data (title, profile image, URL)
- Limited to 10 profiles per run on free tier
- Requires `OUTX_API_KEY` environment variable

## Adding a New Data Source
1. Create `backend/app/services/scraping/your_source.py`
2. Implement an async function returning `list[ScrapedPerson]`
3. Add it to the pipeline in `orchestrator.py`
4. Add any new env vars to `.env.example` and `config.py`

## ScrapedPerson Data Structure
```python
@dataclass
class ScrapedPerson:
    full_name: str
    title: str | None = None
    department: str | None = None
    profile_image_url: str | None = None
    linkedin_url: str | None = None
    source: str = "website"  # website, linkedin, google, manual
```

## AI Hierarchy Inference
- Primary: Azure OpenAI GPT-4o with structured prompt
- Fallback: Rule-based inference from title keywords
- Seniority levels: c_suite > vp > director > manager > senior > mid > junior
- Confidence scores: AI=0.5-0.9, Rule-based=0.2-0.4, Manual=1.0
