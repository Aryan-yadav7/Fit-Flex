from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BodyweightEntry, User, UserProfile
from app.schemas import BodyweightCreate, BodyweightResponse
from app.services.analytics import compute_bodyweight_response
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/bodyweight", tags=["Bodyweight"])


@router.get("", response_model=BodyweightResponse)
def list_bodyweight(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BodyweightResponse:
    entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == current_user.id)
    ).all()
    return compute_bodyweight_response(entries)


@router.post("", response_model=BodyweightResponse, status_code=status.HTTP_201_CREATED)
def upsert_bodyweight(
    payload: BodyweightCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BodyweightResponse:
    existing = db.scalar(
        select(BodyweightEntry).where(
            BodyweightEntry.user_id == current_user.id,
            BodyweightEntry.date == payload.date,
        )
    )
    if existing:
        existing.weight_kg = round(payload.weight_kg, 1)
        existing.note = payload.note.strip() if payload.note else None
    else:
        db.add(
            BodyweightEntry(
                id=f"bw-{uuid.uuid4().hex[:8]}",
                user_id=current_user.id,
                date=payload.date,
                weight_kg=round(payload.weight_kg, 1),
                note=payload.note.strip() if payload.note else None,
            )
        )
    db.flush()
    entries = db.scalars(
        select(BodyweightEntry)
        .where(BodyweightEntry.user_id == current_user.id)
        .order_by(BodyweightEntry.date.asc())
    ).all()
    profile = db.get(UserProfile, current_user.id)
    if profile and entries:
        profile.current_weight_kg = entries[-1].weight_kg
    db.commit()
    return compute_bodyweight_response(entries)


@router.delete("/{entry_id}", response_model=BodyweightResponse)
def delete_bodyweight(
    entry_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BodyweightResponse:
    entry = db.scalar(
        select(BodyweightEntry).where(
            BodyweightEntry.id == entry_id,
            BodyweightEntry.user_id == current_user.id,
        )
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Bodyweight entry not found.")
    db.delete(entry)
    db.commit()
    entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == current_user.id)
    ).all()
    return compute_bodyweight_response(entries)
