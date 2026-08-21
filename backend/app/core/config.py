from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

class Settings(BaseSettings):
    PROJECT_NAME: str = "HydraWatch AI Water Body Monitoring Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    SECRET_KEY: str = "3b363d6869fd4679228daaddef64d8d32bc3501180ed559886d75194a4a9c90d"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours (1 day)
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30         # 30 days

    DATABASE_URL: str = "sqlite:///./hydrawatch.db" # Default fallback for local dev
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:8000", "https://hydrawatch.vercel.app"]

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

settings = Settings()
