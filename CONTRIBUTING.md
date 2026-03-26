# Contributing to OrgMap

## Development Setup

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+
- Docker and Docker Compose
- Azure CLI (optional, for deployment)

### Quick Start
```bash
# Clone and setup
git clone https://github.com/erezbatish-ms/OrgMap.git
cd OrgMap
cp .env.example .env

# Start infrastructure (PostgreSQL + Redis)
docker compose up db redis -d

# Backend
cd backend
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## Development Workflow

### Branch Strategy
- `main` — Production-ready code, auto-deploys to Azure
- `feature/*` — New features
- `fix/*` — Bug fixes
- `chore/*` — Maintenance tasks

### Pull Request Process
1. Create a feature branch from `main`
2. Make your changes
3. Ensure CI passes (lint + tests)
4. Request review
5. Merge to `main` (squash merge preferred)

### Commit Messages
Use conventional commits:
- `feat: add department filter to org chart`
- `fix: handle null manager_id in tree builder`
- `chore: update dependencies`
- `docs: add API endpoint documentation`

## Coding Standards

### Backend (Python)
```bash
# Lint
ruff check .

# Format
ruff format .

# Test
pytest tests/ -v
```

### Frontend (TypeScript)
```bash
# Lint
npm run lint

# Build (type check)
npm run build
```

## Architecture Guidelines

### Adding Features
1. Start with the database model (if needed)
2. Create Alembic migration
3. Add FastAPI route + Pydantic schemas
4. Add frontend API client method
5. Build UI component
6. Write tests

### Data Flow
```
User Input → Frontend (Next.js) → Backend API (FastAPI)
  → Scraping Pipeline → AI Inference → PostgreSQL
  → API Response → React Flow Visualization
```

## Deployment

### Local (Docker Compose)
```bash
docker compose up -d
```

### Azure
Infrastructure is managed with Bicep. See `.github/skills/azure-deployment/SKILL.md` for details.

GitHub Actions handles CI/CD automatically on push to `main`.

## Getting Help
- Check `.github/copilot-instructions.md` for Copilot-specific guidance
- Check `.github/skills/` for domain-specific knowledge
- Check `.copilot/memory.md` for project context
