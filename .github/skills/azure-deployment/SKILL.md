---
name: azure-deployment
description: Knowledge about OrgMap's Azure deployment and infrastructure
---

# OrgMap Azure Deployment

## Architecture
- **Azure Container Apps** — Hosts both frontend (Next.js) and backend (FastAPI) as separate containers
- **Azure PostgreSQL Flexible Server** — Primary database (Burstable B1ms, 32GB storage)
- **Azure OpenAI Service** — GPT-4o deployment for hierarchy inference
- **Azure Redis Cache** — Session caching and future Celery broker
- **Azure Key Vault** — Secrets management (DB connection, API keys)
- **Azure Container Registry** — Docker image storage
- **Azure Log Analytics** — Centralized logging

## Infrastructure as Code
All infrastructure is defined in Bicep templates under `infra/`:
- `main.bicep` — Orchestrates all modules
- `modules/container-apps.bicep` — Container Apps environment
- `modules/postgresql.bicep` — PostgreSQL Flexible Server + database + firewall
- `modules/openai.bicep` — Azure OpenAI + GPT-4o deployment
- `modules/redis.bicep` — Redis Cache
- `modules/keyvault.bicep` — Key Vault + secrets
- `modules/container-registry.bicep` — Container Registry
- `modules/log-analytics.bicep` — Log Analytics workspace

## Deployment
```bash
# Create resource group
az group create --name orgmap-prod-rg --location eastus2

# Deploy all infrastructure
az deployment group create \
  --resource-group orgmap-prod-rg \
  --template-file infra/main.bicep \
  --parameters infra/parameters/prod.bicepparam
```

## CI/CD (GitHub Actions)
- `.github/workflows/ci.yml` — Runs on PR: lint + test backend and frontend
- `.github/workflows/deploy-backend.yml` — On push to main (backend changes): build + push Docker image + deploy to Container Apps
- `.github/workflows/deploy-frontend.yml` — On push to main (frontend changes): build + push + deploy
- `.github/workflows/deploy-infra.yml` — On push to main (infra changes): deploy Bicep templates

## Required GitHub Secrets
- `AZURE_CREDENTIALS` — Service principal JSON for Azure login
- `ACR_USERNAME` / `ACR_PASSWORD` — Container Registry credentials
- `POSTGRES_ADMIN_PASSWORD` — PostgreSQL admin password
- `AZURE_OPENAI_API_KEY` — Azure OpenAI API key
- `API_URL` — Backend API URL for frontend build
