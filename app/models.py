from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(160), nullable=False, unique=True, index=True)
    username: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)
    friend_code: Mapped[str] = mapped_column(String(20), nullable=False, unique=True, index=True)
    password_hash: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verification_code: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    verification_token: Mapped[Optional[str]] = mapped_column(String(128), nullable=True, index=True)
    verification_expires_at: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_local_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)


class PendingRegistration(Base):
    __tablename__ = "pending_registrations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(160), nullable=False, unique=True, index=True)
    username: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    display_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    claim_local_data: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verification_code: Mapped[str] = mapped_column(String(16), nullable=False)
    verification_token: Mapped[str] = mapped_column(String(128), nullable=False, unique=True, index=True)
    verification_expires_at: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)


class Friendship(Base):
    __tablename__ = "friendships"
    __table_args__ = (
        UniqueConstraint("requester_id", "addressee_id", name="uq_friendship_pair"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    requester_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    addressee_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)


class ActivityKudos(Base):
    __tablename__ = "activity_kudos"
    __table_args__ = (
        UniqueConstraint("user_id", "target_type", "target_id", name="uq_kudos_user_target"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_type: Mapped[str] = mapped_column(String(20), nullable=False)
    target_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    created_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    muscle_group: Mapped[str] = mapped_column(String(40), nullable=False)
    equipment: Mapped[str] = mapped_column(String(40), nullable=False)
    cues: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_custom: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class Routine(Base):
    __tablename__ = "routines"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), default="user-default", nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(20), default="Gym", nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)

    items: Mapped[list[RoutineExercise]] = relationship(
        "RoutineExercise",
        back_populates="routine",
        cascade="all, delete-orphan",
        order_by="RoutineExercise.order_index",
    )


class RoutineExercise(Base):
    __tablename__ = "routine_exercises"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    routine_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("routines.id", ondelete="CASCADE"), nullable=False
    )
    exercise_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    default_sets: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    rest_seconds: Mapped[int] = mapped_column(Integer, default=90, nullable=False)

    routine: Mapped[Routine] = relationship("Routine", back_populates="items")
    exercise: Mapped[Exercise] = relationship("Exercise")


class WorkoutSession(Base):
    __tablename__ = "workout_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), default="user-default", nullable=False, index=True
    )
    date: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    started_at: Mapped[str] = mapped_column(String(64), nullable=False)
    ended_at: Mapped[str] = mapped_column(String(64), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    routine_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    routine_name: Mapped[str] = mapped_column(String(120), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sets: Mapped[list[WorkoutSet]] = relationship(
        "WorkoutSet",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="WorkoutSet.exercise_order, WorkoutSet.set_order",
    )


class WorkoutSet(Base):
    __tablename__ = "workout_sets"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    session_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("workout_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    exercise_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False, index=True
    )
    exercise_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    set_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    weight: Mapped[float] = mapped_column(Float, nullable=False)
    reps: Mapped[int] = mapped_column(Integer, nullable=False)
    rpe: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_warmup: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    session: Mapped[WorkoutSession] = relationship("WorkoutSession", back_populates="sets")
    exercise: Mapped[Exercise] = relationship("Exercise")


class BodyweightEntry(Base):
    __tablename__ = "bodyweight_entries"
    __table_args__ = (
        UniqueConstraint("user_id", "date", name="uq_bw_user_date"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), default="user-default", nullable=False, index=True
    )
    date: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    note: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)


class RunSession(Base):
    __tablename__ = "run_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), default="user-default", nullable=False, index=True
    )
    date: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    run_type: Mapped[str] = mapped_column(String(30), default="Easy", nullable=False)
    distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    elevation_m: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    avg_hr: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    perceived_effort: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    shoe: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class UserProfile(Base):
    __tablename__ = "user_profile"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default="user-default")
    name: Mapped[str] = mapped_column(String(100), default="Athlete", nullable=False)
    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    gender: Mapped[str] = mapped_column(String(30), default="Prefer not to say", nullable=False)
    height_cm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    starting_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    current_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    target_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    phase_goal: Mapped[str] = mapped_column(String(20), default="Maintain", nullable=False)
    experience_level: Mapped[str] = mapped_column(String(30), default="Intermediate", nullable=False)
    activity_status: Mapped[str] = mapped_column(String(30), default="Moderately Active", nullable=False)
    training_environment: Mapped[str] = mapped_column(String(30), default="Hybrid", nullable=False)
    primary_focus: Mapped[str] = mapped_column(String(80), default="Strength & Hypertrophy", nullable=False)
    weekly_workout_target: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    weekly_run_km_target: Mapped[float] = mapped_column(Float, default=15.0, nullable=False)
    daily_calorie_target: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    protein_target_g: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    bio_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Friend Privacy Settings
    share_workouts_with_friends: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    share_runs_with_friends: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    share_prs_with_friends: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    share_bodyweight: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    share_calories: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    discoverable_by_search: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_configured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), default=utc_now_iso, nullable=False)
