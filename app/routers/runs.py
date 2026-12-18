from __future__ import annotations

import csv
import io
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import RunSession, User
from app.schemas import CreateRunResponse, RunSessionCreate
from app.services.analytics import (
    compute_runs_dashboard,
    detect_run_prs,
    serialize_run,
)
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/runs", tags=["Running"])


@router.get("")
def list_runs(
    run_type: str = Query(default="ALL"),
    range: str = Query(default="ALL", pattern="^(1M|3M|6M|ALL)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return compute_runs_dashboard(
        db=db, user_id=current_user.id, run_type=run_type, range_key=range
    )


@router.post("", response_model=CreateRunResponse, status_code=status.HTTP_201_CREATED)
def create_run(
    payload: RunSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CreateRunResponse:
    prior_runs = db.scalars(
        select(RunSession).where(RunSession.user_id == current_user.id)
    ).all()
    run = RunSession(
        id=f"run-{uuid.uuid4().hex[:8]}",
        user_id=current_user.id,
        date=payload.date,
        run_type=payload.run_type,
        distance_km=round(payload.distance_km, 2),
        duration_seconds=payload.duration_seconds,
        elevation_m=payload.elevation_m,
        avg_hr=payload.avg_hr,
        perceived_effort=payload.perceived_effort,
        shoe=payload.shoe.strip() if payload.shoe else None,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    prs = detect_run_prs(run, prior_runs)
    return CreateRunResponse(run=serialize_run(run), prs=prs)


@router.delete("/{run_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_run(
    run_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    run = db.scalar(
        select(RunSession).where(RunSession.id == run_id, RunSession.user_id == current_user.id)
    )
    if not run:
        raise HTTPException(status_code=404, detail="Run session not found.")
    db.delete(run)
    db.commit()


@router.get("/export-csv")
def export_runs_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    runs = db.scalars(
        select(RunSession)
        .where(RunSession.user_id == current_user.id)
        .order_by(RunSession.date.desc())
    ).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "date",
            "run_type",
            "distance_km",
            "duration",
            "pace_per_km",
            "speed_kmh",
            "elevation_m",
            "avg_hr",
            "rpe",
            "shoe",
            "notes",
        ]
    )
    for r in runs:
        s = serialize_run(r)
        writer.writerow(
            [
                s.date,
                s.run_type,
                s.distance_km,
                s.duration_formatted,
                s.pace_formatted,
                s.speed_kmh,
                s.elevation_m if s.elevation_m is not None else "",
                s.avg_hr if s.avg_hr is not None else "",
                s.perceived_effort if s.perceived_effort is not None else "",
                s.shoe or "",
                s.notes or "",
            ]
        )

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="ironlog-runs.csv"'
        },
    )
