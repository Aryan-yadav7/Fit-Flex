from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Exercise, User, WorkoutSession, WorkoutSet
from app.schemas import (
    CreateSessionResponse,
    WorkoutSessionCreate,
    WorkoutSessionDetail,
    WorkoutSessionSummary,
)
from app.services.analytics import (
    build_session_detail,
    build_session_summary,
    detect_session_prs,
)
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


@router.get("", response_model=list[WorkoutSessionSummary])
def list_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[WorkoutSessionSummary]:
    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
        .order_by(WorkoutSession.date.desc(), WorkoutSession.started_at.desc())
    ).all()
    return [build_session_summary(s) for s in sessions]


@router.get("/{session_id}", response_model=WorkoutSessionDetail)
def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkoutSessionDetail:
    session = db.scalar(
        select(WorkoutSession)
        .where(WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    exercises_map = {e.id: e for e in db.scalars(select(Exercise)).all()}
    return build_session_detail(session, exercises_map)


@router.post("", response_model=CreateSessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: WorkoutSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CreateSessionResponse:
    exercises = db.scalars(select(Exercise)).all()
    exercises_map = {e.id: e for e in exercises}

    for ex_in in payload.exercises:
        if ex_in.exercise_id not in exercises_map:
            raise HTTPException(
                status_code=400, detail=f"Exercise '{ex_in.exercise_id}' does not exist."
            )

    prior_sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
    ).all()

    now_iso = datetime.now(timezone.utc).isoformat()
    sess_id = f"sess-{uuid.uuid4().hex[:8]}"
    sess = WorkoutSession(
        id=sess_id,
        user_id=current_user.id,
        date=payload.date,
        started_at=payload.started_at or now_iso,
        ended_at=payload.ended_at or now_iso,
        duration_minutes=payload.duration_minutes,
        routine_id=payload.routine_id,
        routine_name=payload.routine_name.strip(),
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(sess)
    db.flush()

    for ex_idx, ex_in in enumerate(payload.exercises):
        for set_idx, s_in in enumerate(ex_in.sets):
            db.add(
                WorkoutSet(
                    id=s_in.id or f"set-{uuid.uuid4().hex[:8]}",
                    session_id=sess_id,
                    exercise_id=ex_in.exercise_id,
                    exercise_order=ex_idx,
                    set_order=set_idx,
                    weight=s_in.weight,
                    reps=s_in.reps,
                    rpe=s_in.rpe,
                    is_warmup=s_in.is_warmup,
                    completed=s_in.completed,
                )
            )

    db.commit()
    reloaded = db.scalar(
        select(WorkoutSession)
        .where(WorkoutSession.id == sess_id)
        .options(selectinload(WorkoutSession.sets))
    )
    prs = detect_session_prs(reloaded, prior_sessions, exercises_map)
    return CreateSessionResponse(
        session=build_session_detail(reloaded, exercises_map),
        prs=prs,
    )


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    session = db.scalar(
        select(WorkoutSession).where(
            WorkoutSession.id == session_id, WorkoutSession.user_id == current_user.id
        )
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    db.delete(session)
    db.commit()
