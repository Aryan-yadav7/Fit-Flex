from __future__ import annotations

import uuid
from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Exercise, User, WorkoutSession, WorkoutSet
from app.schemas import ExerciseCreate, ExerciseOut, ExerciseUpdate
from app.services.analytics import compute_exercise_progress
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/exercises", tags=["Exercises"])


@router.get("", response_model=list[ExerciseOut])
def list_exercises(
    muscle_group: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ExerciseOut]:
    exercises = db.scalars(
        select(Exercise)
        .where(or_(Exercise.user_id.is_(None), Exercise.user_id == current_user.id))
        .order_by(Exercise.name.asc())
    ).all()
    sets = db.scalars(
        select(WorkoutSet)
        .join(WorkoutSession, WorkoutSet.session_id == WorkoutSession.id)
        .where(WorkoutSession.user_id == current_user.id)
    ).all()
    sessions_per_ex: dict[str, set[str]] = defaultdict(set)
    for s in sets:
        if not s.is_warmup:
            sessions_per_ex[s.exercise_id].add(s.session_id)

    result: list[ExerciseOut] = []
    for ex in exercises:
        if muscle_group and muscle_group != "ALL" and ex.muscle_group != muscle_group:
            continue
        if q and q.strip().lower() not in ex.name.lower():
            continue
        result.append(
            ExerciseOut(
                id=ex.id,
                name=ex.name,
                muscle_group=ex.muscle_group,
                equipment=ex.equipment,
                cues=ex.cues,
                is_custom=ex.is_custom,
                log_count=len(sessions_per_ex[ex.id]),
            )
        )

    result.sort(key=lambda e: (-e.log_count, e.name))
    return result


@router.post("", response_model=ExerciseOut, status_code=status.HTTP_201_CREATED)
def create_exercise(
    payload: ExerciseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExerciseOut:
    existing = db.scalar(select(Exercise).where(Exercise.name.ilike(payload.name.strip())))
    if existing:
        raise HTTPException(status_code=400, detail="An exercise with this name already exists.")

    ex = Exercise(
        id=f"ex-custom-{uuid.uuid4().hex[:8]}",
        user_id=current_user.id,
        name=payload.name.strip(),
        muscle_group=payload.muscle_group,
        equipment=payload.equipment,
        cues=payload.cues.strip() if payload.cues else None,
        is_custom=True,
    )
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return ExerciseOut(
        id=ex.id,
        name=ex.name,
        muscle_group=ex.muscle_group,
        equipment=ex.equipment,
        cues=ex.cues,
        is_custom=ex.is_custom,
        log_count=0,
    )


@router.patch("/{exercise_id}", response_model=ExerciseOut)
def update_exercise(
    exercise_id: str,
    payload: ExerciseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExerciseOut:
    ex = db.get(Exercise, exercise_id)
    if not ex or (ex.user_id is not None and ex.user_id != current_user.id):
        raise HTTPException(status_code=404, detail="Exercise not found.")
    if payload.name is not None:
        ex.name = payload.name.strip()
    if payload.muscle_group is not None:
        ex.muscle_group = payload.muscle_group
    if payload.equipment is not None:
        ex.equipment = payload.equipment
    if payload.cues is not None:
        ex.cues = payload.cues.strip() or None
    db.commit()
    db.refresh(ex)

    session_ids = {
        s.session_id
        for s in db.scalars(
            select(WorkoutSet).where(WorkoutSet.exercise_id == exercise_id)
        ).all()
        if not s.is_warmup
    }
    return ExerciseOut(
        id=ex.id,
        name=ex.name,
        muscle_group=ex.muscle_group,
        equipment=ex.equipment,
        cues=ex.cues,
        is_custom=ex.is_custom,
        log_count=len(session_ids),
    )


@router.delete("/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exercise(
    exercise_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    ex = db.get(Exercise, exercise_id)
    if not ex or (ex.user_id is not None and ex.user_id != current_user.id):
        raise HTTPException(status_code=404, detail="Exercise not found.")
    if not ex.is_custom:
        raise HTTPException(status_code=400, detail="Default library exercises cannot be deleted.")
    db.delete(ex)
    db.commit()


@router.get("/{exercise_id}/progress")
def get_exercise_progress(
    exercise_id: str,
    range: str = Query(default="ALL", pattern="^(1M|3M|6M|ALL)$"),
    left_session_id: Optional[str] = None,
    right_session_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    data = compute_exercise_progress(
        db=db,
        exercise_id=exercise_id,
        user_id=current_user.id,
        range_key=range,
        left_session_id=left_session_id,
        right_session_id=right_session_id,
    )
    if not data:
        raise HTTPException(status_code=404, detail="Exercise not found.")
    return data


@router.get("/{exercise_id}/previous")
def get_previous_sets(
    exercise_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    ex = db.get(Exercise, exercise_id)
    if not ex:
        raise HTTPException(status_code=404, detail="Exercise not found.")

    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
        .order_by(WorkoutSession.date.desc(), WorkoutSession.started_at.desc())
    ).all()

    for sess in sessions:
        matched = [
            s
            for s in sorted(sess.sets, key=lambda x: x.set_order)
            if s.exercise_id == exercise_id and not s.is_warmup
        ]
        if matched:
            return {
                "exercise_id": exercise_id,
                "cues": ex.cues,
                "date": sess.date,
                "sets": [
                    {"weight": s.weight, "reps": s.reps, "rpe": s.rpe}
                    for s in matched
                ],
            }

    return {"exercise_id": exercise_id, "cues": ex.cues, "date": None, "sets": []}
