from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Exercise, Routine, RoutineExercise, User
from app.schemas import RoutineCreate, RoutineExerciseOut, RoutineOut
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/routines", tags=["Routines"])


def _serialize_routine(r: Routine) -> RoutineOut:
    items = sorted(r.items, key=lambda i: i.order_index)
    return RoutineOut(
        id=r.id,
        name=r.name,
        category=r.category,
        notes=r.notes,
        created_at=r.created_at,
        exercises=[
            RoutineExerciseOut(
                exercise_id=i.exercise_id,
                exercise_name=i.exercise.name if i.exercise else "Unknown",
                muscle_group=i.exercise.muscle_group if i.exercise else "Other",
                equipment=i.exercise.equipment if i.exercise else "Other",
                cues=i.exercise.cues if i.exercise else None,
                default_sets=i.default_sets,
                rest_seconds=i.rest_seconds,
            )
            for i in items
        ],
    )


@router.get("", response_model=list[RoutineOut])
def list_routines(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RoutineOut]:
    routines = db.scalars(
        select(Routine)
        .where(Routine.user_id == current_user.id)
        .options(selectinload(Routine.items).selectinload(RoutineExercise.exercise))
        .order_by(Routine.created_at.asc())
    ).all()
    return [_serialize_routine(r) for r in routines]


@router.post("", response_model=RoutineOut, status_code=status.HTTP_201_CREATED)
def create_routine(
    payload: RoutineCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoutineOut:
    ex_ids = {item.exercise_id for item in payload.exercises}
    found = db.scalars(select(Exercise).where(Exercise.id.in_(ex_ids))).all()
    if len(found) != len(ex_ids):
        raise HTTPException(status_code=400, detail="One or more exercises do not exist.")

    routine = Routine(
        id=f"rt-{uuid.uuid4().hex[:8]}",
        user_id=current_user.id,
        name=payload.name.strip(),
        category=payload.category,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(routine)
    db.flush()

    for idx, item in enumerate(payload.exercises):
        db.add(
            RoutineExercise(
                routine_id=routine.id,
                exercise_id=item.exercise_id,
                order_index=idx,
                default_sets=item.default_sets,
                rest_seconds=item.rest_seconds,
            )
        )

    db.commit()
    reloaded = db.scalar(
        select(Routine)
        .where(Routine.id == routine.id)
        .options(selectinload(Routine.items).selectinload(RoutineExercise.exercise))
    )
    return _serialize_routine(reloaded)


@router.put("/{routine_id}", response_model=RoutineOut)
def update_routine(
    routine_id: str,
    payload: RoutineCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoutineOut:
    routine = db.scalar(
        select(Routine)
        .where(Routine.id == routine_id, Routine.user_id == current_user.id)
        .options(selectinload(Routine.items))
    )
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found.")

    ex_ids = {item.exercise_id for item in payload.exercises}
    found = db.scalars(select(Exercise).where(Exercise.id.in_(ex_ids))).all()
    if len(found) != len(ex_ids):
        raise HTTPException(status_code=400, detail="One or more exercises do not exist.")

    routine.name = payload.name.strip()
    routine.category = payload.category
    routine.notes = payload.notes.strip() if payload.notes else None
    routine.items.clear()
    db.flush()

    for idx, item in enumerate(payload.exercises):
        routine.items.append(
            RoutineExercise(
                routine_id=routine.id,
                exercise_id=item.exercise_id,
                order_index=idx,
                default_sets=item.default_sets,
                rest_seconds=item.rest_seconds,
            )
        )

    db.commit()
    reloaded = db.scalar(
        select(Routine)
        .where(Routine.id == routine.id)
        .options(selectinload(Routine.items).selectinload(RoutineExercise.exercise))
    )
    return _serialize_routine(reloaded)


@router.delete("/{routine_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_routine(
    routine_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    routine = db.scalar(
        select(Routine).where(Routine.id == routine_id, Routine.user_id == current_user.id)
    )
    if not routine:
        raise HTTPException(status_code=404, detail="Routine not found.")
    db.delete(routine)
    db.commit()
