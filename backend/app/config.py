import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_NAME: str = "TripMate API"
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://root:@localhost:3306/tripmate_database",
    )
    USE_SQLITE_FALLBACK: bool = os.getenv("USE_SQLITE_FALLBACK", "false").lower() in (
        "1",
        "true",
        "yes",
    )
    SQLITE_PATH: str = os.getenv("SQLITE_PATH", str(BASE_DIR / "tripmate_local.db"))
    SECRET_KEY: str = os.getenv("SECRET_KEY", "tripmate-dev-secret-change-in-production")
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if o.strip()
    ]
    UPLOAD_DIR: Path = Path(os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads")))


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
