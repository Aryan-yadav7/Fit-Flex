from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

load_dotenv()

from app.database import Base, SessionLocal, engine
from app.migrations import ensure_sqlite_schema
from app.routers import auth, bodyweight, exercises, friends, overview, profile, routines, runs, sessions, tools
from app.seed import ensure_seeded

APP_DIR = Path(__file__).resolve().parent


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_schema(engine)
    with SessionLocal() as db:
        ensure_seeded(db)
    yield


app = FastAPI(
    title="IronLog — Personal Workout Logger",
    description="FastAPI + SQLite personal strength tracker with exercise comparison, plateau detection, and hypertrophy analytics.",
    version="2.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=str(APP_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(APP_DIR / "templates"))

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


@app.get("/", response_class=HTMLResponse)
def index(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(request=request, name="index.html")
