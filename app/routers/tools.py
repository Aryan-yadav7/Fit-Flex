from __future__ import annotations

import csv
import io
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import (
    BodyweightEntry,
    Exercise,
    Routine,
    RoutineExercise,
    RunSession,
    User,
    UserProfile,
    WorkoutSession,
    WorkoutSet,
)
from app.schemas import PlateBreakdown
from app.seed import seed_sample_history, seed_user_routines
from app.services.analytics import calc_e1rm, compute_plate_breakdown
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api", tags=["Tools & Backup"])


@router.get("/tools/plate-calculator", response_model=PlateBreakdown)
def plate_calculator(
    target_kg: float = Query(..., ge=0, le=500),
    barbell_kg: float = Query(default=20.0, ge=0, le=50),
) -> PlateBreakdown:
    return compute_plate_breakdown(target_kg, barbell_kg)


@router.get("/backup/export")
def export_json(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    exercises = db.scalars(
        select(Exercise).where(
            (Exercise.user_id.is_(None)) | (Exercise.user_id == current_user.id)
        )
    ).all()
    routines = db.scalars(
        select(Routine)
        .where(Routine.user_id == current_user.id)
        .options(selectinload(Routine.items))
    ).all()
    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
    ).all()
    bodyweight = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == current_user.id)
    ).all()
    runs = db.scalars(
        select(RunSession).where(RunSession.user_id == current_user.id)
    ).all()
    profile = db.get(UserProfile, current_user.id)

    payload = {
        "exported_at": date.today().isoformat(),
        "exercises": [
            {
                "id": e.id,
                "name": e.name,
                "muscle_group": e.muscle_group,
                "equipment": e.equipment,
                "cues": e.cues,
                "is_custom": e.is_custom,
            }
            for e in exercises
        ],
        "routines": [
            {
                "id": r.id,
                "name": r.name,
                "category": r.category,
                "notes": r.notes,
                "created_at": r.created_at,
                "exercises": [
                    {
                        "exercise_id": item.exercise_id,
                        "default_sets": item.default_sets,
                        "rest_seconds": item.rest_seconds,
                    }
                    for item in sorted(r.items, key=lambda x: x.order_index)
                ],
            }
            for r in routines
        ],
        "sessions": [
            {
                "id": s.id,
                "date": s.date,
                "started_at": s.started_at,
                "ended_at": s.ended_at,
                "duration_minutes": s.duration_minutes,
                "routine_id": s.routine_id,
                "routine_name": s.routine_name,
                "notes": s.notes,
                "sets": [
                    {
                        "id": st.id,
                        "exercise_id": st.exercise_id,
                        "exercise_order": st.exercise_order,
                        "set_order": st.set_order,
                        "weight": st.weight,
                        "reps": st.reps,
                        "rpe": st.rpe,
                        "is_warmup": st.is_warmup,
                        "completed": st.completed,
                    }
                    for st in sorted(s.sets, key=lambda x: (x.exercise_order, x.set_order))
                ],
            }
            for s in sessions
        ],
        "bodyweight": [
            {
                "id": b.id,
                "date": b.date,
                "weight_kg": b.weight_kg,
                "note": b.note,
            }
            for b in bodyweight
        ],
        "runs": [
            {
                "id": rn.id,
                "date": rn.date,
                "run_type": rn.run_type,
                "distance_km": rn.distance_km,
                "duration_seconds": rn.duration_seconds,
                "elevation_m": rn.elevation_m,
                "avg_hr": rn.avg_hr,
                "perceived_effort": rn.perceived_effort,
                "shoe": rn.shoe,
                "notes": rn.notes,
            }
            for rn in runs
        ],
        "profile": (
            {
                "name": profile.name,
                "age": profile.age,
                "gender": profile.gender,
                "height_cm": profile.height_cm,
                "starting_weight_kg": profile.starting_weight_kg,
                "current_weight_kg": profile.current_weight_kg,
                "target_weight_kg": profile.target_weight_kg,
                "phase_goal": profile.phase_goal,
                "experience_level": profile.experience_level,
                "activity_status": profile.activity_status,
                "training_environment": profile.training_environment,
                "primary_focus": profile.primary_focus,
                "weekly_workout_target": profile.weekly_workout_target,
                "weekly_run_km_target": profile.weekly_run_km_target,
                "daily_calorie_target": profile.daily_calorie_target,
                "protein_target_g": profile.protein_target_g,
                "bio_notes": profile.bio_notes,
                "is_configured": profile.is_configured,
            }
            if profile
            else None
        ),
    }

    import json

    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="ironlog-backup-{date.today().isoformat()}.json"'
        },
    )


@router.get("/backup/export-csv")
def export_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    exercises_map = {e.id: e for e in db.scalars(select(Exercise)).all()}
    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == current_user.id)
        .options(selectinload(WorkoutSession.sets))
        .order_by(WorkoutSession.date.desc())
    ).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "date",
            "routine_name",
            "duration_minutes",
            "exercise",
            "muscle_group",
            "set_number",
            "is_warmup",
            "weight_kg",
            "reps",
            "rpe",
            "est_1rm_kg",
        ]
    )

    for sess in sessions:
        for st in sorted(sess.sets, key=lambda x: (x.exercise_order, x.set_order)):
            ex = exercises_map.get(st.exercise_id)
            writer.writerow(
                [
                    sess.date,
                    sess.routine_name,
                    sess.duration_minutes,
                    ex.name if ex else st.exercise_id,
                    ex.muscle_group if ex else "",
                    st.set_order + 1,
                    "yes" if st.is_warmup else "no",
                    st.weight,
                    st.reps,
                    st.rpe if st.rpe is not None else "",
                    calc_e1rm(st.weight, st.reps) if not st.is_warmup else "",
                ]
            )

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="ironlog-workouts-{date.today().isoformat()}.csv"'
        },
    )


class BackupImportPayload(BaseModel):
    exercises: list[dict]
    routines: list[dict] = []
    sessions: list[dict] = []
    bodyweight: list[dict] = []
    runs: list[dict] = []
    profile: dict | None = None


@router.post("/backup/import")
def import_json(
    payload: BackupImportPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        user_sess_ids = [
            s.id
            for s in db.scalars(
                select(WorkoutSession).where(WorkoutSession.user_id == current_user.id)
            ).all()
        ]
        if user_sess_ids:
            db.query(WorkoutSet).filter(WorkoutSet.session_id.in_(user_sess_ids)).delete(
                synchronize_session=False
            )
        db.query(WorkoutSession).filter(WorkoutSession.user_id == current_user.id).delete()
        user_rt_ids = [
            r.id
            for r in db.scalars(select(Routine).where(Routine.user_id == current_user.id)).all()
        ]
        if user_rt_ids:
            db.query(RoutineExercise).filter(RoutineExercise.routine_id.in_(user_rt_ids)).delete(
                synchronize_session=False
            )
        db.query(Routine).filter(Routine.user_id == current_user.id).delete()
        db.query(BodyweightEntry).filter(BodyweightEntry.user_id == current_user.id).delete()
        db.query(RunSession).filter(RunSession.user_id == current_user.id).delete()
        db.query(UserProfile).filter(UserProfile.id == current_user.id).delete()
        db.flush()

        for ex in payload.exercises:
            if db.get(Exercise, ex["id"]) is None:
                db.add(
                    Exercise(
                        id=ex["id"],
                        user_id=current_user.id if ex.get("is_custom") else None,
                        name=ex["name"],
                        muscle_group=ex["muscle_group"],
                        equipment=ex["equipment"],
                        cues=ex.get("cues"),
                        is_custom=bool(ex.get("is_custom", False)),
                    )
                )
        db.flush()

        for r in payload.routines:
            rt_id = r["id"]
            if db.get(Routine, rt_id) is not None:
                rt_id = f"rt-{uuid.uuid4().hex[:8]}"
            db.add(
                Routine(
                    id=rt_id,
                    user_id=current_user.id,
                    name=r["name"],
                    category=r.get("category", "Gym"),
                    notes=r.get("notes"),
                    created_at=r.get("created_at") or date.today().isoformat(),
                )
            )
            db.flush()
            for idx, item in enumerate(r.get("exercises", [])):
                db.add(
                    RoutineExercise(
                        routine_id=rt_id,
                        exercise_id=item["exercise_id"],
                        order_index=idx,
                        default_sets=int(item.get("default_sets", 3)),
                        rest_seconds=int(item.get("rest_seconds", 90)),
                    )
                )

        for s in payload.sessions:
            sess_id = s["id"]
            if db.get(WorkoutSession, sess_id) is not None:
                sess_id = f"sess-{uuid.uuid4().hex[:8]}"
            db.add(
                WorkoutSession(
                    id=sess_id,
                    user_id=current_user.id,
                    date=s["date"],
                    started_at=s.get("started_at") or f"{s['date']}T18:00:00+00:00",
                    ended_at=s.get("ended_at") or f"{s['date']}T18:45:00+00:00",
                    duration_minutes=int(s.get("duration_minutes", 45)),
                    routine_id=s.get("routine_id"),
                    routine_name=s.get("routine_name", "Workout"),
                    notes=s.get("notes"),
                )
            )
            db.flush()
            for st in s.get("sets", []):
                set_id = st.get("id") or f"set-{uuid.uuid4().hex[:8]}"
                if db.get(WorkoutSet, set_id) is not None:
                    set_id = f"set-{uuid.uuid4().hex[:8]}"
                db.add(
                    WorkoutSet(
                        id=set_id,
                        session_id=sess_id,
                        exercise_id=st["exercise_id"],
                        exercise_order=int(st.get("exercise_order", 0)),
                        set_order=int(st.get("set_order", 0)),
                        weight=float(st["weight"]),
                        reps=int(st["reps"]),
                        rpe=float(st["rpe"]) if st.get("rpe") is not None else None,
                        is_warmup=bool(st.get("is_warmup", False)),
                        completed=bool(st.get("completed", True)),
                    )
                )

        for bw in payload.bodyweight:
            db.add(
                BodyweightEntry(
                    id=f"bw-{uuid.uuid4().hex[:8]}",
                    user_id=current_user.id,
                    date=bw["date"],
                    weight_kg=float(bw["weight_kg"]),
                    note=bw.get("note"),
                )
            )

        for rn in payload.runs:
            db.add(
                RunSession(
                    id=f"run-{uuid.uuid4().hex[:8]}",
                    user_id=current_user.id,
                    date=rn["date"],
                    run_type=rn.get("run_type", "Easy"),
                    distance_km=float(rn["distance_km"]),
                    duration_seconds=int(rn["duration_seconds"]),
                    elevation_m=int(rn["elevation_m"]) if rn.get("elevation_m") is not None else None,
                    avg_hr=int(rn["avg_hr"]) if rn.get("avg_hr") is not None else None,
                    perceived_effort=int(rn["perceived_effort"]) if rn.get("perceived_effort") is not None else None,
                    shoe=rn.get("shoe"),
                    notes=rn.get("notes"),
                )
            )

        if payload.profile:
            pr = payload.profile
            db.add(
                UserProfile(
                    id=current_user.id,
                    name=pr.get("name", "Athlete"),
                    age=pr.get("age"),
                    gender=pr.get("gender", "Prefer not to say"),
                    height_cm=pr.get("height_cm"),
                    starting_weight_kg=pr.get("starting_weight_kg"),
                    current_weight_kg=pr.get("current_weight_kg"),
                    target_weight_kg=pr.get("target_weight_kg"),
                    phase_goal=pr.get("phase_goal", "Maintain"),
                    experience_level=pr.get("experience_level", "Intermediate"),
                    activity_status=pr.get("activity_status", "Moderately Active"),
                    training_environment=pr.get("training_environment", "Hybrid"),
                    primary_focus=pr.get("primary_focus", "Strength & Hypertrophy"),
                    weekly_workout_target=int(pr.get("weekly_workout_target", 4)),
                    weekly_run_km_target=float(pr.get("weekly_run_km_target", 15.0)),
                    daily_calorie_target=pr.get("daily_calorie_target"),
                    protein_target_g=pr.get("protein_target_g"),
                    bio_notes=pr.get("bio_notes"),
                    is_configured=bool(pr.get("is_configured", True)),
                )
            )

        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Invalid backup payload: {exc}") from exc

    return {"status": "ok", "sessions": len(payload.sessions)}


@router.post("/backup/reset-sample")
def reset_sample_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    seed_sample_history(db, user_id=current_user.id)
    return {"status": "ok"}


@router.post("/backup/clear-logs")
def clear_logs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    user_sess_ids = [
        s.id
        for s in db.scalars(
            select(WorkoutSession).where(WorkoutSession.user_id == current_user.id)
        ).all()
    ]
    if user_sess_ids:
        db.query(WorkoutSet).filter(WorkoutSet.session_id.in_(user_sess_ids)).delete(
            synchronize_session=False
        )
    db.query(WorkoutSession).filter(WorkoutSession.user_id == current_user.id).delete()
    db.query(BodyweightEntry).filter(BodyweightEntry.user_id == current_user.id).delete()
    db.query(RunSession).filter(RunSession.user_id == current_user.id).delete()
    seed_user_routines(db, user_id=current_user.id)
    db.commit()
    return {"status": "ok"}
