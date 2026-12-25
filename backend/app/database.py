import logging
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings, BASE_DIR

logger = logging.getLogger("tripmate.db")

Base = declarative_base()

ACTIVE_DB_DIALECT = "mysql"


def _build_engine():
    global ACTIVE_DB_DIALECT
    db_url = settings.DATABASE_URL

    if db_url.startswith("sqlite"):
        ACTIVE_DB_DIALECT = "sqlite"
        return create_engine(db_url, connect_args={"check_same_thread": False})

    # Try configured MySQL database first
    try:
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_recycle=1800,
        )
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        ACTIVE_DB_DIALECT = "mysql"
        logger.info("Connected to MySQL database successfully.")
        return engine
    except Exception as exc:
        if not settings.USE_SQLITE_FALLBACK:
            logger.error("Failed to connect to MySQL database: %s", exc)
            raise
        sqlite_path = Path(settings.SQLITE_PATH)
        if not sqlite_path.is_absolute():
            sqlite_path = BASE_DIR / sqlite_path
        sqlite_url = f"sqlite:///{sqlite_path.as_posix()}"
        ACTIVE_DB_DIALECT = "sqlite"
        logger.warning(
            "MySQL connection unavailable (%s). Falling back to SQLite at %s because USE_SQLITE_FALLBACK=true.",
            exc,
            sqlite_path,
        )
        return create_engine(sqlite_url, connect_args={"check_same_thread": False})


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
