# OrgMap Project Memory

## What is OrgMap?
An AI-powered web application that automatically builds organizational reporting trees from public data. Users enter a company name, and the system scrapes public sources, uses AI to infer hierarchy, and renders an interactive org chart.

## Owner
- GitHub: erezbatish-ms
- Repository: https://github.com/erezbatish-ms/OrgMap

## Architecture
- **Frontend**: Next.js 14+ (App Router) + Tailwind CSS + shadcn/ui + React Flow
- **Backend**: Python FastAPI (async) + SQLAlchemy 2.0 + Alembic
- **Database**: Azure PostgreSQL Flexible Server
- **AI**: Azure OpenAI GPT-4o for hierarchy inference
- **Data**: OutX API (LinkedIn), BeautifulSoup (websites), Google Custom Search
- **Infra**: Azure Container Apps + Bicep IaC + GitHub Actions CI/CD

## Key Design Decisions
1. No authentication in MVP (add Azure AD later)
2. Manual edits are preserved across re-scrapes (is_manually_edited flag)
3. FastAPI BackgroundTasks for scraping (not Celery, for MVP simplicity)
4. Rule-based fallback when Azure OpenAI is unavailable
5. Free-tier data sources only for LinkedIn/scraping
6. Azure budget: $2000/month

## Important Files
- `backend/app/services/scraping/orchestrator.py` — Main scraping pipeline
- `backend/app/services/ai/hierarchy_inference.py` — AI hierarchy inference
- `backend/app/api/routes/org_chart.py` — Org chart tree endpoint
- `frontend/src/stores/orgChartStore.ts` — Client state management
- `frontend/src/hooks/useOrgChart.ts` — Data fetching hooks
- `infra/main.bicep` — Azure infrastructure definition

## Environment Variables
See `.env.example` for all required variables. Key ones:
- `DATABASE_URL` — PostgreSQL connection string
- `AZURE_OPENAI_ENDPOINT` + `AZURE_OPENAI_API_KEY` — AI service
- `OUTX_API_KEY` — LinkedIn data (free tier)
- `GOOGLE_API_KEY` + `GOOGLE_CSE_ID` — Google search (free tier)
