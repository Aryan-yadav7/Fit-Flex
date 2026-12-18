from __future__ import annotations

import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BodyweightEntry, User, UserProfile
from app.schemas import UserProfileIn, UserProfileOut
from app.services.analytics import serialize_profile
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=UserProfileOut)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileOut:
    profile = db.get(UserProfile, current_user.id)
    bw_entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == current_user.id)
    ).all()
    return serialize_profile(profile, bw_entries)


@router.put("", response_model=UserProfileOut)
def upsert_profile(
    payload: UserProfileIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileOut:
    profile = db.get(UserProfile, current_user.id)
    now_iso = datetime.now(timezone.utc).isoformat()
    if profile is None:
        profile = UserProfile(id=current_user.id)
        db.add(profile)

    profile.name = payload.name.strip() or "Athlete"
    profile.age = payload.age
    profile.gender = payload.gender
    profile.height_cm = payload.height_cm
    profile.starting_weight_kg = payload.starting_weight_kg
    profile.current_weight_kg = payload.current_weight_kg
    profile.target_weight_kg = payload.target_weight_kg
    profile.phase_goal = payload.phase_goal
    profile.experience_level = payload.experience_level
    profile.activity_status = payload.activity_status
    profile.training_environment = payload.training_environment
    profile.primary_focus = payload.primary_focus.strip() or "Strength & Hypertrophy"
    profile.weekly_workout_target = payload.weekly_workout_target
    profile.weekly_run_km_target = payload.weekly_run_km_target
    profile.daily_calorie_target = payload.daily_calorie_target
    profile.protein_target_g = payload.protein_target_g
    profile.bio_notes = payload.bio_notes.strip() if payload.bio_notes else None
    profile.share_workouts_with_friends = payload.share_workouts_with_friends
    profile.share_runs_with_friends = payload.share_runs_with_friends
    profile.share_prs_with_friends = payload.share_prs_with_friends
    profile.share_bodyweight = payload.share_bodyweight
    profile.share_calories = payload.share_calories
    profile.discoverable_by_search = payload.discoverable_by_search
    profile.is_configured = True
    profile.updated_at = now_iso

    if payload.current_weight_kg is not None:
        today_str = date.today().isoformat()
        existing_bw = db.scalar(
            select(BodyweightEntry).where(
                BodyweightEntry.user_id == current_user.id,
                BodyweightEntry.date == today_str,
            )
        )
        if existing_bw:
            existing_bw.weight_kg = round(payload.current_weight_kg, 1)
        else:
            db.add(
                BodyweightEntry(
                    id=f"bw-{uuid.uuid4().hex[:8]}",
                    user_id=current_user.id,
                    date=today_str,
                    weight_kg=round(payload.current_weight_kg, 1),
                    note="Profile update",
                )
            )

    db.commit()
    db.refresh(profile)
    bw_entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == current_user.id)
    ).all()
    return serialize_profile(profile, bw_entries)
