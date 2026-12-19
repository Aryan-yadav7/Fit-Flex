from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

APP_DIR = Path(__file__).resolve().parent
BACKEND_DIR = APP_DIR.parent
ROOT_DIR = BACKEND_DIR.parent
FRONTEND_DIST_DIR = ROOT_DIR / "frontend" / "dist"

for _env_candidate in (BACKEND_DIR / ".env", ROOT_DIR / ".env"):
    if _env_candidate.exists():
        load_dotenv(dotenv_path=_env_candidate)
        break

from app.database import Base, SessionLocal, engine
from app.migrations import ensure_sqlite_schema
from app.routers import (
    auth,
    bodyweight,
    exercises,
    friends,
    overview,
    profile,
    routines,
    runs,
    sessions,
    tools,
)
from app.seed import ensure_seeded


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_schema(engine)
    with SessionLocal() as db:
        ensure_seeded(db)
    yield


app = FastAPI(
    title="Fit&Flex — Personal Fitness & Training Tracker",
    description="FastAPI + SQLite/PostgreSQL backend for Fit&Flex React frontend.",
    version="3.0.0",
    lifespan=lifespan,
)

raw_cors = os.environ.get(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
)
cors_origins = [o.strip() for o in raw_cors.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(overview.router)
app.include_router(profile.router)
app.include_router(friends.router)
app.include_router(exercises.router)
app.include_router(routines.router)
app.include_router(sessions.router)
app.include_router(runs.router)
app.include_router(bodyweight.router)
app.include_router(tools.router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


if (FRONTEND_DIST_DIR / "assets").is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="assets",
    )


@app.get("/", response_model=None)
def spa_root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return JSONResponse(
        {
            "service": "Fit&Flex API",
            "status": "ok",
            "docs": "/docs",
        }
    )


@app.get("/{full_path:path}", response_model=None)
def spa_fallback(full_path: str):
    if full_path.startswith(("api/", "docs", "redoc", "openapi.json", "health")):
        raise HTTPException(status_code=404, detail="Not found")
    candidate = FRONTEND_DIST_DIR / full_path
    if candidate.is_file():
        return FileResponse(candidate)
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="Frontend build not found")
