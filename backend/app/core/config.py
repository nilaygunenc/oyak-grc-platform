from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://grc_user:secure_password@localhost:5432/grc_platform"
    
    # JWT
    JWT_SECRET: str = "development-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # SMTP
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM: str = "noreply@grc.local"
    
    # File Storage
    UPLOAD_DIR: str = "/var/grc/uploads"
    MAX_FILE_SIZE_MB: int = 50

    # Otomatik Excel İçe Aktarma
    BACKUP_EXCEL_WATCH_PATH: str = "./data/backups.xlsx"   # İzlenecek dosya yolu
    BACKUP_EXCEL_SYNC_INTERVAL_MINUTES: int = 30           # Kaç dakikada bir kontrol edilsin
    
    # Redis
    REDIS_URL: str = "redis://redis:6379/0"
    
    # Celery
    CELERY_BROKER_URL: str = "redis://redis:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://redis:6379/0"
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
