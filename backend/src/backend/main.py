from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.database import init_db
from backend.routers import admin_auth, admin_dashboard, student_kiosk, student_auth
from backend.seed import seed_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database & seed initial data on startup
    init_db()
    seed_data()
    yield


app = FastAPI(
    title="ASAPS API - Automatic School Account Payment System",
    description="Backend API for ASAPS Student Kiosk Flow & Admin Dashboard",
    version="1.0.0",
    lifespan=lifespan,
)

# Enable CORS for Next.js frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins in development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(student_kiosk.router)
app.include_router(admin_auth.router)
app.include_router(admin_dashboard.router)
app.include_router(student_auth.router)


@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "ASAPS (Automatic School Account Payment System)",
        "version": "1.0.0",
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}