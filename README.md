# OrgMap - AI-Powered Organizational Chart Builder

🏗️ **Automatically build organizational reporting trees from public data sources**

OrgMap takes a company name as input, discovers employees from public sources (LinkedIn, company websites, Google), and uses AI to infer the organizational hierarchy. The result is an interactive, editable org chart visualization.

## ✨ Features

- **Company Search** — Enter any company name to generate an org chart
- **Multi-Source Data Collection** — Aggregates data from LinkedIn (OutX API), company websites, and Google Search
- **AI-Powered Hierarchy Inference** — Uses Azure OpenAI GPT-4o to infer reporting relationships from job titles and departments
- **Interactive Org Chart** — Zoom, pan, and explore the organizational tree with React Flow
- **Manual Editing** — Drag-and-drop employees, edit details, add missing people, fix reporting lines
- **Confidence Scoring** — AI-inferred relationships show confidence levels; low-confidence links are flagged
- **Persistent Storage** — All data stored in PostgreSQL; org charts update incrementally
- **Azure Deployment** — Fully deployed on Azure Container Apps with CI/CD via GitHub Actions

## 🏛️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Azure Cloud                           │
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────────┐  │
│  │  Next.js App  │───▶│  FastAPI      │───▶│  PostgreSQL   │  │
│  │  (Container   │    │  (Container   │    │  Flexible     │  │
│  │   Apps)       │    │   Apps)       │    │  Server       │  │
│  └──────────────┘    └──────┬───────┘    └───────────────┘  │
│                              │                                 │
│                    ┌─────────┼──────────┐                     │
│                    ▼         ▼          ▼                     │
│              Azure OpenAI  OutX API  Web Scraper              │
│              (GPT-4o)      (Free)    (Custom)                 │
│                                                               │
│  Azure Key Vault │ Azure Redis Cache │ Azure Container Registry│
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 14+ (App Router), Tailwind CSS, shadcn/ui, React Flow, TanStack Query, Zustand |
| **Backend** | Python FastAPI, SQLAlchemy 2.0, Alembic, Celery |
| **Database** | Azure PostgreSQL Flexible Server |
| **AI** | Azure OpenAI GPT-4o |
| **Data Sources** | OutX API (LinkedIn), BeautifulSoup (websites), Google Custom Search |
| **Infrastructure** | Azure Container Apps, Bicep IaC, GitHub Actions CI/CD |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Docker and Docker Compose
- Azure CLI (for deployment)

### Local Development

```bash
# Clone the repository
git clone https://github.com/erezbatish-ms/OrgMap.git
cd OrgMap

# Copy environment variables
cp .env.example .env
# Edit .env with your API keys

# Start all services with Docker Compose
docker compose up -d

# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Frontend Only

```bash
cd frontend
npm install
npm run dev
```

### Backend Only

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/companies` | Create a new company and trigger data collection |
| `GET` | `/api/companies/{id}` | Get company details |
| `GET` | `/api/companies/{id}/org-chart` | Get the org chart tree (nested JSON) |
| `POST` | `/api/companies/{id}/scrape` | Trigger a new scraping job |
| `GET` | `/api/companies/{id}/employees` | List all employees |
| `PUT` | `/api/employees/{id}` | Update employee details |
| `PUT` | `/api/employees/{id}/manager` | Change an employee's manager |
| `GET` | `/api/jobs/{id}` | Get scraping job status |

## 🌐 Deployment

Infrastructure is managed with Azure Bicep and deployed via GitHub Actions.

```bash
# Deploy infrastructure
az deployment group create \
  --resource-group orgmap-rg \
  --template-file infra/main.bicep \
  --parameters infra/parameters/prod.bicepparam

# Or use GitHub Actions (automatic on push to main)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed deployment instructions.

## 📁 Project Structure

```
OrgMap/
├── frontend/          # Next.js 14+ React application
├── backend/           # Python FastAPI backend
├── infra/             # Azure Bicep IaC templates
├── .github/
│   ├── workflows/     # CI/CD pipelines
│   └── skills/        # Custom Copilot skills
├── .copilot/          # Copilot memory and context
├── docker-compose.yml # Local development setup
└── README.md
```

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines, coding standards, and PR workflow.

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.
