import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import ACTIVE_DB_DIALECT, Base, SessionLocal, engine
from app.routers import attendance, auth, community, destinations, itinerary, trips
from app.services.seed import seed_sample_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("tripmate")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist & seed sample demo trip on first boot
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_sample_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="REST API for TripMate – College Industrial Visit (IV) Companion PWA",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded memory photos & destination images
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

# Register API routers
app.include_router(auth.router)
app.include_router(trips.router)
app.include_router(itinerary.router)
app.include_router(destinations.router)
app.include_router(attendance.router)
app.include_router(community.router)


@app.get("/")
def root():
    return {
        "app": "TripMate API",
        "status": "running",
        "database_dialect": ACTIVE_DB_DIALECT,
        "docs": "/docs",
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "database": ACTIVE_DB_DIALECT}
