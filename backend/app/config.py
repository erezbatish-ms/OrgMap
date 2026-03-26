from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql+asyncpg://orgmap:orgmap_dev_password@localhost:5432/orgmap"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # Azure OpenAI
    azure_openai_endpoint: str = ""
    azure_openai_api_key: str = ""
    azure_openai_deployment: str = "gpt-4o"
    azure_openai_api_version: str = "2024-10-21"

    # OutX API
    outx_api_key: str = ""

    # Google Custom Search
    google_api_key: str = ""
    google_cse_id: str = ""

    # Application
    cors_origins: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"

    model_config = {"env_file": "../.env", "env_file_encoding": "utf-8"}


settings = Settings()
