from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.api.routes import companies, employees, org_chart, scraping

app = FastAPI(
    title="OrgMap API",
    description="AI-Powered Organizational Chart Builder",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(companies.router, prefix="/api", tags=["companies"])
app.include_router(employees.router, prefix="/api", tags=["employees"])
app.include_router(org_chart.router, prefix="/api", tags=["org-chart"])
app.include_router(scraping.router, prefix="/api", tags=["scraping"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "0.1.0"}
