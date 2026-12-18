from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

MuscleGroup = Literal[
    "Chest",
    "Back",
    "Shoulders",
    "Quads",
    "Hamstrings",
    "Glutes",
    "Biceps",
    "Triceps",
    "Core",
    "Calves",
]

Equipment = Literal[
    "Barbell",
    "Dumbbell",
    "Machine",
    "Cable",
    "Bodyweight",
    "Other",
]


class ExerciseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    muscle_group: MuscleGroup
    equipment: Equipment
    cues: Optional[str] = Field(default=None, max_length=400)


class ExerciseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    muscle_group: Optional[MuscleGroup] = None
    equipment: Optional[Equipment] = None
    cues: Optional[str] = Field(default=None, max_length=400)


class ExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    muscle_group: str
    equipment: str
    cues: Optional[str] = None
    is_custom: bool
    log_count: int = 0


class RoutineExerciseIn(BaseModel):
    exercise_id: str
    default_sets: int = Field(default=3, ge=1, le=12)
    rest_seconds: int = Field(default=90, ge=15, le=600)


class RoutineExerciseOut(BaseModel):
    exercise_id: str
    exercise_name: str
    muscle_group: str
    equipment: str
    cues: Optional[str] = None
    default_sets: int
    rest_seconds: int


class RoutineCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: Literal["Gym", "Home"] = "Gym"
    notes: Optional[str] = Field(default=None, max_length=400)
    exercises: list[RoutineExerciseIn] = Field(..., min_length=1)


class RoutineOut(BaseModel):
    id: str
    name: str
    category: str = "Gym"
    notes: Optional[str] = None
    created_at: str
    exercises: list[RoutineExerciseOut]


class WorkoutSetIn(BaseModel):
    id: Optional[str] = None
    weight: float = Field(..., ge=0, le=1000)
    reps: int = Field(..., ge=1, le=200)
    rpe: Optional[float] = Field(default=None, ge=5.0, le=10.0)
    is_warmup: bool = False
    completed: bool = True


class WorkoutExerciseIn(BaseModel):
    exercise_id: str
    sets: list[WorkoutSetIn] = Field(..., min_length=1)


class WorkoutSessionCreate(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    duration_minutes: int = Field(default=45, ge=1, le=600)
    routine_id: Optional[str] = None
    routine_name: str = Field(..., min_length=1, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=600)
    exercises: list[WorkoutExerciseIn] = Field(..., min_length=1)


class WorkoutSetOut(BaseModel):
    id: str
    weight: float
    reps: int
    rpe: Optional[float] = None
    is_warmup: bool
    completed: bool


class WorkoutExerciseOut(BaseModel):
    exercise_id: str
    exercise_name: str
    muscle_group: str
    sets: list[WorkoutSetOut]
    volume_kg: float
    max_weight: float
    best_e1rm: float


class WorkoutSessionSummary(BaseModel):
    id: str
    date: str
    duration_minutes: int
    routine_id: Optional[str] = None
    routine_name: str
    notes: Optional[str] = None
    exercise_count: int
    working_sets: int
    total_volume_kg: float
    avg_rpe: Optional[float] = None


class WorkoutSessionDetail(WorkoutSessionSummary):
    started_at: str
    ended_at: str
    exercises: list[WorkoutExerciseOut]


class SessionPR(BaseModel):
    exercise_id: str
    exercise_name: str
    pr_type: Literal["Weight PR", "e1RM PR", "Volume PR"]
    value: float
    previous_value: float
    date: str


class CreateSessionResponse(BaseModel):
    session: WorkoutSessionDetail
    prs: list[SessionPR]


class BodyweightCreate(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    weight_kg: float = Field(..., ge=20, le=350)
    note: Optional[str] = Field(default=None, max_length=200)


class BodyweightPointOut(BaseModel):
    id: str
    date: str
    weight_kg: float
    moving_avg_7d: float
    note: Optional[str] = None


class BodyweightResponse(BaseModel):
    entries: list[BodyweightPointOut]
    latest_kg: Optional[float] = None
    delta_kg: Optional[float] = None
    min_kg: Optional[float] = None
    max_kg: Optional[float] = None


class PlateBreakdown(BaseModel):
    target_weight_kg: float
    barbell_weight_kg: float
    per_side_kg: float
    plates_per_side: list[float]
    achievable_weight_kg: float
    remainder_kg: float


RunType = Literal["Easy", "Tempo", "Intervals", "Long Run", "Recovery", "Race"]


class RunSessionCreate(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    run_type: RunType = "Easy"
    distance_km: float = Field(..., gt=0.05, le=300.0)
    duration_seconds: int = Field(..., ge=10, le=86400)
    elevation_m: Optional[int] = Field(default=None, ge=0, le=10000)
    avg_hr: Optional[int] = Field(default=None, ge=40, le=240)
    perceived_effort: Optional[int] = Field(default=None, ge=1, le=10)
    shoe: Optional[str] = Field(default=None, max_length=80)
    notes: Optional[str] = Field(default=None, max_length=500)


class RunSessionOut(BaseModel):
    id: str
    date: str
    run_type: str
    distance_km: float
    duration_seconds: int
    duration_formatted: str
    pace_sec_per_km: float
    pace_formatted: str
    speed_kmh: float
    elevation_m: Optional[int] = None
    avg_hr: Optional[int] = None
    perceived_effort: Optional[int] = None
    shoe: Optional[str] = None
    notes: Optional[str] = None


class RunPR(BaseModel):
    pr_type: Literal["Distance PR", "Pace PR", "5K+ Pace PR"]
    value: str
    previous_value: str
    date: str


class CreateRunResponse(BaseModel):
    run: RunSessionOut
    prs: list[RunPR]


PhaseGoal = Literal["Bulk", "Cut", "Maintain", "Recomp"]
ExperienceLevel = Literal["Beginner", "Intermediate", "Advanced"]
ActivityStatus = Literal[
    "Sedentary",
    "Lightly Active",
    "Moderately Active",
    "Very Active",
    "Athlete",
]
TrainingEnvironment = Literal["Gym", "Home", "Hybrid"]
GenderOption = Literal["Male", "Female", "Other", "Prefer not to say"]


class UserProfileIn(BaseModel):
    name: str = Field(default="Athlete", min_length=1, max_length=100)
    age: Optional[int] = Field(default=None, ge=13, le=100)
    gender: GenderOption = "Prefer not to say"
    height_cm: Optional[float] = Field(default=None, ge=100, le=250)
    starting_weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    current_weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    target_weight_kg: Optional[float] = Field(default=None, ge=25, le=350)
    phase_goal: PhaseGoal = "Maintain"
    experience_level: ExperienceLevel = "Intermediate"
    activity_status: ActivityStatus = "Moderately Active"
    training_environment: TrainingEnvironment = "Hybrid"
    primary_focus: str = Field(default="Strength & Hypertrophy", min_length=1, max_length=80)
    weekly_workout_target: int = Field(default=4, ge=1, le=14)
    weekly_run_km_target: float = Field(default=15.0, ge=0, le=250)
    daily_calorie_target: Optional[int] = Field(default=None, ge=800, le=8000)
    protein_target_g: Optional[int] = Field(default=None, ge=20, le=500)
    bio_notes: Optional[str] = Field(default=None, max_length=500)
    # Privacy controls
    share_workouts_with_friends: bool = True
    share_runs_with_friends: bool = True
    share_prs_with_friends: bool = True
    share_bodyweight: bool = False
    share_calories: bool = False
    discoverable_by_search: bool = True


class UserProfileOut(BaseModel):
    name: str
    age: Optional[int] = None
    gender: str
    height_cm: Optional[float] = None
    starting_weight_kg: Optional[float] = None
    current_weight_kg: Optional[float] = None
    target_weight_kg: Optional[float] = None
    phase_goal: str
    experience_level: str
    activity_status: str
    training_environment: str
    primary_focus: str
    weekly_workout_target: int
    weekly_run_km_target: float
    daily_calorie_target: Optional[int] = None
    protein_target_g: Optional[int] = None
    bio_notes: Optional[str] = None
    share_workouts_with_friends: bool = True
    share_runs_with_friends: bool = True
    share_prs_with_friends: bool = True
    share_bodyweight: bool = False
    share_calories: bool = False
    discoverable_by_search: bool = True
    is_configured: bool
    updated_at: str
    # Computed metrics
    bmi: Optional[float] = None
    estimated_tdee_kcal: Optional[int] = None
    recommended_calories_kcal: Optional[int] = None
    recommended_protein_g: Optional[int] = None
    weight_change_so_far_kg: Optional[float] = None
    weight_remaining_kg: Optional[float] = None
    weight_goal_progress_pct: Optional[int] = None


# ------------------------------------------------------------------
# AUTH & EMAIL VERIFICATION
# ------------------------------------------------------------------
class RegisterRequest(BaseModel):
    email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=160)
    username: str = Field(..., pattern=r"^[a-zA-Z0-9_]{3,30}$")
    password: str = Field(..., min_length=6, max_length=128)
    name: Optional[str] = Field(default=None, max_length=100)
    claim_local_data: bool = False


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=160)
    password: str = Field(..., min_length=1, max_length=128)


class VerifyEmailRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=160)
    code: str = Field(..., min_length=4, max_length=16)


class ResendVerificationRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=160)


class UserAccountOut(BaseModel):
    id: str
    email: str
    username: str
    friend_code: str
    email_verified: bool
    is_demo: bool
    is_local_default: bool
    display_name: str


# ------------------------------------------------------------------
# FRIENDS & SOCIAL FEED
# ------------------------------------------------------------------
class FriendRequestIn(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=160)


class FriendRespondIn(BaseModel):
    action: Literal["accept", "decline"]


class KudosIn(BaseModel):
    target_type: Literal["session", "run"]
    target_id: str = Field(..., min_length=1, max_length=64)
