# OrgMap - Copilot Instructions

## Project Overview
OrgMap is an AI-powered organizational chart builder. It takes a company name, scrapes public data sources (LinkedIn via OutX API, company websites, Google search), uses Azure OpenAI GPT-4o to infer reporting hierarchies, and displays an interactive org chart.

## Tech Stack
- **Frontend**: Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui, React Flow, TanStack Query, Zustand
- **Backend**: Python 3.13, FastAPI, SQLAlchemy 2.0 (async), Alembic, Pydantic v2
- **Database**: PostgreSQL 16 (Azure Flexible Server)
- **AI**: Azure OpenAI GPT-4o for hierarchy inference
- **Infrastructure**: Azure Container Apps, Bicep IaC, GitHub Actions CI/CD
- **Data Sources**: OutX API (LinkedIn, free tier), BeautifulSoup (web scraping), Google Custom Search

## Coding Conventions

### Python (Backend)
- Use async/await everywhere — FastAPI handlers, SQLAlchemy queries, HTTP calls
- Use Pydantic v2 models for all request/response schemas
- Use SQLAlchemy 2.0 mapped_column style (not legacy Column())
- Type hints on all functions
- Use `ruff` for linting and formatting (line length: 100)
- Keep services in `app/services/`, routes in `app/api/routes/`
- Database sessions via dependency injection (`Depends(get_db)`)

### TypeScript (Frontend)
- Use Next.js App Router with Server Components where possible
- Client components must have `'use client'` directive
- Use shadcn/ui components — don't create custom UI primitives
- Use TanStack Query for all server state (no raw useEffect + fetch)
- Use Zustand for client-only UI state
- Use `@/` path aliases for imports
- Tailwind classes for all styling — no CSS modules or styled-components

### Database
- All tables use UUID primary keys
- Use Alembic for ALL schema changes — never modify DB directly
- Recursive CTEs for org tree queries
- JSONB for flexible metadata fields

### API Design
- RESTful endpoints under `/api/`
- Consistent error responses with FastAPI HTTPException
- Pagination for list endpoints
- UUID path parameters for resource IDs

## Key Architecture Decisions
1. **Scraping runs as FastAPI BackgroundTasks** (not Celery) for simplicity in MVP
2. **AI inference uses GPT-4o** with a fallback to rule-based inference if Azure OpenAI is unavailable
3. **Manual edits override AI-inferred data** — `is_manually_edited` flag prevents re-scrapes from overwriting user corrections
4. **React Flow for org chart** — handles zoom, pan, node rendering, edge connections efficiently
5. **No authentication in MVP** — open access, designed to add Azure AD later

## Common Tasks

### Adding a new data source
1. Create a new scraper in `backend/app/services/scraping/`
2. Implement the same `ScrapedPerson` dataclass interface
3. Add it to `orchestrator.py` pipeline
4. Update the `.github/skills/scraping-pipeline/SKILL.md`

### Adding a new API endpoint
1. Create route in `backend/app/api/routes/`
2. Add Pydantic schemas in `backend/app/schemas/`
3. Include router in `backend/app/main.py`
4. Add frontend API client method in `frontend/src/lib/api.ts`

### Modifying the database schema
1. Update SQLAlchemy model in `backend/app/models/`
2. Run `alembic revision --autogenerate -m "description"`
3. Run `alembic upgrade head`
4. Update corresponding Pydantic schemas

### Deploying changes
1. Push to `main` branch
2. GitHub Actions CI runs lint + tests
3. CD workflows build Docker images and deploy to Azure Container Apps
