from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    BodyweightEntry,
    Exercise,
    Friendship,
    Routine,
    RoutineExercise,
    RunSession,
    User,
    UserProfile,
    WorkoutSession,
    WorkoutSet,
)

DEFAULT_EXERCISES = [
    # Chest
    ("ex-bench", "Barbell Bench Press", "Chest", "Barbell", "Retract scapulae, pause lightly on chest"),
    ("ex-incline-db", "Incline Dumbbell Press", "Chest", "Dumbbell", "30-degree bench angle, 2s eccentric"),
    ("ex-cable-fly", "Cable Chest Fly", "Chest", "Cable", "Soft elbows, squeeze at midline"),
    ("ex-dips", "Weighted Chest Dips", "Chest", "Bodyweight", "Slight forward torso lean"),
    # Back
    ("ex-lat-pulldown", "Lat Pulldown", "Back", "Cable", "Drive elbows down to hips, full stretch at top"),
    ("ex-bb-row", "Barbell Bent-Over Row", "Back", "Barbell", "Hinge 45 deg, pull toward lower ribs"),
    ("ex-seated-row", "Seated Cable Row", "Back", "Cable", "Keep chest tall, pause 1s on squeeze"),
    ("ex-pullups", "Pull-Ups", "Back", "Bodyweight", "Dead hang start, chin over bar"),
    # Shoulders
    ("ex-ohp", "Overhead Barbell Press", "Shoulders", "Barbell", "Brace glutes and abs, bar path close to face"),
    ("ex-lat-raise", "Cable Lateral Raise", "Shoulders", "Cable", "Wrist height cuff or handle at hip level"),
    ("ex-face-pull", "Face Pull", "Shoulders", "Cable", "Pull to forehead, external rotation at end"),
    ("ex-db-shoulder", "Seated Dumbbell Press", "Shoulders", "Dumbbell", "Back pad upright, elbows slightly forward"),
    # Quads
    ("ex-squat", "Barbell Back Squat", "Quads", "Barbell", "Rack height pin 11, brace before descent"),
    ("ex-leg-press", "Leg Press", "Quads", "Machine", "Feet low-mid sled, full knee flexion"),
    ("ex-leg-ext", "Leg Extension", "Quads", "Machine", "Seat back 4, control negative"),
    # Hamstrings & Glutes
    ("ex-rdl", "Romanian Deadlift", "Hamstrings", "Barbell", "Push hips back until hamstring stretch, soft knees"),
    ("ex-leg-curl", "Lying Leg Curl", "Hamstrings", "Machine", "Keep hips pressed into pad"),
    ("ex-hip-thrust", "Barbell Hip Thrust", "Glutes", "Barbell", "Tuck chin, 1s pause at lockout"),
    # Biceps
    ("ex-db-curl", "Dumbbell Bicep Curl", "Biceps", "Dumbbell", "Keep elbows pinned at sides"),
    ("ex-hammer-curl", "Hammer Curl", "Biceps", "Dumbbell", "Neutral grip, controlled lowering"),
    ("ex-ez-curl", "EZ-Bar Preacher Curl", "Biceps", "Barbell", "Seat 3, avoid locking out bottom"),
    # Triceps
    ("ex-tricep-push", "Tricep Rope Pushdown", "Triceps", "Cable", "Split rope at bottom"),
    ("ex-oh-tricep", "Overhead Cable Extension", "Triceps", "Cable", "Full long-head stretch behind head"),
    # Core & Calves
    ("ex-calf-raise", "Standing Calf Raise", "Calves", "Machine", "2s stretch at bottom, full squeeze at top"),
    ("ex-cable-crunch", "Cable Crunch", "Core", "Cable", "Flex spine toward knees, hips stay still"),
    # Home / Bodyweight Exercises
    ("ex-pushups", "Push-Ups", "Chest", "Bodyweight", "Hands shoulder-width, body straight, chest to floor"),
    ("ex-diamond-pushups", "Diamond Push-Ups", "Triceps", "Bodyweight", "Hands under chest forming diamond, elbows tucked"),
    ("ex-decline-pushups", "Decline Push-Ups", "Chest", "Bodyweight", "Feet elevated on chair/sofa, upper chest focus"),
    ("ex-inverted-row", "Inverted Row (Table/Bar)", "Back", "Bodyweight", "Body rigid, pull chest to edge, squeeze shoulder blades"),
    ("ex-superman", "Superman Back Extension", "Back", "Bodyweight", "Lift chest and thighs together, hold 1s at top"),
    ("ex-pike-pushups", "Pike Push-Ups", "Shoulders", "Bodyweight", "Hips high in V-shape, lower crown of head forward"),
    ("ex-bw-squat", "Bodyweight Squat", "Quads", "Bodyweight", "3s controlled descent, chest proud, full depth"),
    ("ex-bw-bss", "Bulgarian Split Squat (BW)", "Quads", "Bodyweight", "Rear foot on couch/chair, drop back knee straight down"),
    ("ex-rev-lunges", "Reverse Lunges", "Quads", "Bodyweight", "Step back softly, drive through front heel"),
    ("ex-jump-squats", "Jump Squats", "Quads", "Bodyweight", "Explosive drive, land softly into next rep"),
    ("ex-glute-bridge", "Glute Bridge", "Glutes", "Bodyweight", "Drive through heels, 2s glute squeeze at top"),
    ("ex-sl-glute-bridge", "Single-Leg Glute Bridge", "Hamstrings", "Bodyweight", "One leg extended, keep pelvis level"),
    ("ex-chair-dips", "Bench / Chair Tricep Dips", "Triceps", "Bodyweight", "Keep back close to chair, elbows pointing back"),
    ("ex-chin-ups", "Chin-Ups", "Biceps", "Bodyweight", "Supinated shoulder-width grip, full hang to chin over bar"),
    ("ex-plank", "Forearm Plank (sec)", "Core", "Bodyweight", "Log seconds as reps; brace glutes and ribs down"),
    ("ex-leg-raises", "Lying Leg Raises", "Core", "Bodyweight", "Press lower back into mat, slow 3s lowering"),
    ("ex-mountain-climbers", "Mountain Climbers", "Core", "Bodyweight", "Count reps per side, hips level, brisk pace"),
    ("ex-bw-calf-raise", "Single-Leg Bodyweight Calf Raise", "Calves", "Bodyweight", "Stand on step edge, full stretch and 1s pause at top"),
]

DEFAULT_ROUTINES = [
    (
        "rt-push",
        "Push Day",
        "Gym",
        "Chest, anterior/lateral delts & triceps",
        [
            ("ex-bench", 3, 150),
            ("ex-incline-db", 3, 120),
            ("ex-ohp", 3, 120),
            ("ex-lat-raise", 3, 75),
            ("ex-tricep-push", 3, 75),
        ],
    ),
    (
        "rt-pull",
        "Pull Day",
        "Gym",
        "Back thickness, lats, rear delts & biceps",
        [
            ("ex-bb-row", 3, 150),
            ("ex-lat-pulldown", 3, 120),
            ("ex-seated-row", 3, 90),
            ("ex-face-pull", 3, 60),
            ("ex-db-curl", 3, 75),
        ],
    ),
    (
        "rt-legs",
        "Leg Day",
        "Gym",
        "Quads, hamstrings & calves",
        [
            ("ex-squat", 3, 180),
            ("ex-rdl", 3, 150),
            ("ex-leg-press", 3, 120),
            ("ex-leg-curl", 3, 90),
            ("ex-calf-raise", 3, 60),
        ],
    ),
    (
        "rt-home-full",
        "Home Full Body (No Equipment)",
        "Home",
        "Zero-equipment full-body circuit at home",
        [
            ("ex-pushups", 3, 75),
            ("ex-bw-squat", 3, 75),
            ("ex-inverted-row", 3, 90),
            ("ex-pike-pushups", 3, 75),
            ("ex-rev-lunges", 3, 75),
            ("ex-plank", 3, 60),
        ],
    ),
    (
        "rt-home-upper",
        "Home Upper & Core",
        "Home",
        "Bodyweight push, pull & core endurance",
        [
            ("ex-decline-pushups", 3, 75),
            ("ex-inverted-row", 3, 90),
            ("ex-pike-pushups", 3, 75),
            ("ex-diamond-pushups", 3, 75),
            ("ex-chair-dips", 3, 60),
            ("ex-leg-raises", 3, 60),
        ],
    ),
    (
        "rt-home-lower",
        "Home Legs & Conditioning",
        "Home",
        "Unilateral legs, glutes, calves & conditioning",
        [
            ("ex-bw-bss", 3, 90),
            ("ex-sl-glute-bridge", 3, 75),
            ("ex-rev-lunges", 3, 75),
            ("ex-jump-squats", 3, 90),
            ("ex-bw-calf-raise", 3, 45),
            ("ex-mountain-climbers", 3, 60),
        ],
    ),
]


def _days_ago(n: int) -> str:
    return (date.today() - timedelta(days=n)).isoformat()


def ensure_default_user(db: Session) -> User:
    u = db.get(User, "user-default")
    if u is None:
        u = User(
            id="user-default",
            email="athlete@local.ironlog",
            username="athlete",
            friend_code="IRON-1000",
            password_hash=None,
            email_verified=True,
            is_demo=False,
            is_local_default=True,
        )
        db.add(u)
        db.flush()
    return u


def seed_user_routines(db: Session, user_id: str = "user-default") -> None:
    existing_rt_ids = set(
        db.scalars(select(Routine.id).where(Routine.user_id == user_id)).all()
    )
    for rt_id, name, category, notes, items in DEFAULT_ROUTINES:
        scoped_id = rt_id if user_id == "user-default" else f"{rt_id}-{user_id}"
        if scoped_id in existing_rt_ids:
            continue
        routine = Routine(
            id=scoped_id, user_id=user_id, name=name, category=category, notes=notes
        )
        db.add(routine)
        db.flush()
        for idx, (ex_id, default_sets, rest_sec) in enumerate(items):
            db.add(
                RoutineExercise(
                    routine_id=scoped_id,
                    exercise_id=ex_id,
                    order_index=idx,
                    default_sets=default_sets,
                    rest_seconds=rest_sec,
                )
            )
    db.flush()


def seed_exercises_and_routines(db: Session, user_id: str = "user-default") -> None:
    ensure_default_user(db)
    existing_ex_ids = set(db.scalars(select(Exercise.id)).all())
    existing_ex_names = {n.lower() for n in db.scalars(select(Exercise.name)).all()}
    for ex_id, name, muscle, equip, cues in DEFAULT_EXERCISES:
        if ex_id not in existing_ex_ids and name.lower() not in existing_ex_names:
            db.add(
                Exercise(
                    id=ex_id,
                    user_id=None,
                    name=name,
                    muscle_group=muscle,
                    equipment=equip,
                    cues=cues,
                    is_custom=False,
                )
            )
    db.flush()
    seed_user_routines(db, user_id=user_id)


def seed_sample_runs(db: Session, user_id: str = "user-default") -> None:
    # (id, days_ago, run_type, distance_km, duration_sec, elev_m, avg_hr, rpe, shoe, notes)
    sample_runs = [
        ("run-1", 26, "Easy", 4.2, 1470, 32, 146, 5, "Pegasus 41", "Conversational pace"),
        ("run-2", 21, "Intervals", 5.0, 1560, 24, 168, 8, "Pegasus 41", "5x800m w/ 90s jog rest"),
        ("run-3", 15, "Long Run", 8.5, 3060, 74, 154, 6, "Pegasus 41", "Steady aerobic effort"),
        ("run-4", 11, "Tempo", 5.5, 1680, 38, 165, 8, "Pegasus 41", "Strong negative split"),
        ("run-5", 5, "Easy", 5.0, 1675, 40, 144, 5, "Pegasus 41", "Leg day recovery shakeout"),
        ("run-6", 2, "Race", 5.0, 1445, 22, 176, 9, "Vaporfly", "5K time trial PR"),
    ]
    for r_id, ago, r_type, dist, dur, elev, hr, rpe, shoe, notes in sample_runs:
        scoped_id = r_id if user_id == "user-default" else f"{r_id}-{user_id}"
        db.add(
            RunSession(
                id=scoped_id,
                user_id=user_id,
                date=_days_ago(ago),
                run_type=r_type,
                distance_km=dist,
                duration_seconds=dur,
                elevation_m=elev,
                avg_hr=hr,
                perceived_effort=rpe,
                shoe=shoe,
                notes=notes,
            )
        )
    db.flush()


def seed_sample_history(db: Session, user_id: str = "user-default") -> None:
    seed_exercises_and_routines(db, user_id=user_id)

    # Clear only this user's logs before re-seeding
    user_sess_ids = [
        s.id
        for s in db.scalars(
            select(WorkoutSession).where(WorkoutSession.user_id == user_id)
        ).all()
    ]
    if user_sess_ids:
        db.query(WorkoutSet).filter(WorkoutSet.session_id.in_(user_sess_ids)).delete(
            synchronize_session=False
        )
    db.query(WorkoutSession).filter(WorkoutSession.user_id == user_id).delete()
    db.query(BodyweightEntry).filter(BodyweightEntry.user_id == user_id).delete()
    db.query(RunSession).filter(RunSession.user_id == user_id).delete()
    db.flush()

    # Format: (sess_id, days_ago, duration_min, routine_id, routine_name, exercises)
    # exercise: (ex_id, [(weight, reps, rpe, is_warmup), ...])
    sample_sessions = [
        (
            "sess-1", 32, 52, "rt-push", "Push Day",
            [
                ("ex-bench", [(40, 8, None, True), (65, 8, 8.0, False), (65, 8, 8.5, False), (65, 7, 9.0, False)]),
                ("ex-incline-db", [(22, 10, 8.0, False), (22, 9, 8.5, False), (22, 9, 9.0, False)]),
                ("ex-ohp", [(40, 8, 8.0, False), (40, 8, 8.5, False), (40, 7, 9.0, False)]),
                ("ex-tricep-push", [(22.5, 12, 8.0, False), (22.5, 11, 8.5, False)]),
            ],
        ),
        (
            "sess-2", 29, 50, "rt-pull", "Pull Day",
            [
                ("ex-bb-row", [(60, 8, 8.0, False), (60, 8, 8.0, False), (60, 8, 8.5, False)]),
                ("ex-lat-pulldown", [(52.5, 10, 8.0, False), (52.5, 10, 8.5, False), (52.5, 9, 9.0, False)]),
                ("ex-seated-row", [(50, 10, 8.0, False), (50, 10, 8.5, False)]),
                ("ex-db-curl", [(12, 12, 8.0, False), (12, 11, 8.5, False)]),
            ],
        ),
        (
            "sess-3", 27, 60, "rt-legs", "Leg Day",
            [
                ("ex-squat", [(60, 5, None, True), (85, 6, 8.0, False), (85, 6, 8.5, False), (85, 5, 9.0, False)]),
                ("ex-rdl", [(80, 8, 8.0, False), (80, 8, 8.5, False), (80, 8, 8.5, False)]),
                ("ex-leg-press", [(140, 10, 8.0, False), (140, 10, 8.5, False)]),
                ("ex-calf-raise", [(60, 14, 8.0, False), (60, 13, 8.5, False)]),
            ],
        ),
        (
            "sess-4", 23, 54, "rt-push", "Push Day",
            [
                ("ex-bench", [(40, 8, None, True), (67.5, 8, 8.0, False), (67.5, 7, 8.5, False), (65, 8, 8.5, False)]),
                ("ex-incline-db", [(24, 9, 8.0, False), (24, 8, 8.5, False), (24, 8, 9.0, False)]),
                ("ex-ohp", [(42.5, 7, 8.5, False), (42.5, 7, 9.0, False), (40, 8, 8.5, False)]),
                ("ex-lat-raise", [(10, 12, 8.0, False), (10, 12, 8.5, False)]),
            ],
        ),
        (
            "sess-5", 20, 52, "rt-pull", "Pull Day",
            [
                ("ex-bb-row", [(62.5, 8, 8.0, False), (62.5, 8, 8.5, False), (62.5, 8, 8.5, False)]),
                ("ex-lat-pulldown", [(55, 10, 8.0, False), (55, 9, 8.5, False), (55, 9, 9.0, False)]),
                ("ex-face-pull", [(15, 15, 7.5, False), (15, 15, 8.0, False)]),
                ("ex-db-curl", [(14, 10, 8.5, False), (14, 10, 9.0, False)]),
            ],
        ),
        (
            "sess-6", 17, 58, "rt-legs", "Leg Day",
            [
                ("ex-squat", [(60, 5, None, True), (90, 6, 8.0, False), (90, 6, 8.5, False), (90, 6, 9.0, False)]),
                ("ex-rdl", [(85, 8, 8.0, False), (85, 8, 8.5, False), (85, 7, 9.0, False)]),
                ("ex-leg-curl", [(45, 12, 8.0, False), (45, 11, 8.5, False)]),
            ],
        ),
        (
            "sess-7", 13, 55, "rt-push", "Push Day",
            [
                ("ex-bench", [(45, 6, None, True), (70, 8, 8.0, False), (70, 7, 8.5, False), (67.5, 8, 8.5, False)]),
                ("ex-incline-db", [(24, 10, 8.0, False), (24, 10, 8.5, False), (24, 9, 9.0, False)]),
                ("ex-lat-raise", [(10, 14, 8.0, False), (10, 13, 8.5, False), (10, 12, 9.0, False)]),
                ("ex-tricep-push", [(25, 12, 8.0, False), (25, 11, 8.5, False)]),
            ],
        ),
        (
            "sess-8", 10, 51, "rt-pull", "Pull Day",
            [
                ("ex-bb-row", [(65, 8, 8.0, False), (65, 8, 8.5, False), (65, 8, 9.0, False)]),
                ("ex-lat-pulldown", [(57.5, 10, 8.5, False), (57.5, 10, 9.0, False), (57.5, 9, 9.0, False)]),
                ("ex-seated-row", [(55, 10, 8.0, False), (55, 10, 8.5, False), (55, 9, 9.0, False)]),
                ("ex-db-curl", [(14, 11, 8.5, False), (14, 10, 9.0, False)]),
            ],
        ),
        (
            "sess-9", 6, 56, "rt-push", "Push Day",
            [
                ("ex-bench", [(45, 6, None, True), (72.5, 8, 8.5, False), (72.5, 8, 9.0, False), (70, 8, 9.0, False)]),
                ("ex-ohp", [(45, 7, 8.5, False), (45, 6, 9.0, False), (42.5, 8, 8.5, False)]),
                ("ex-tricep-push", [(25, 12, 8.0, False), (25, 12, 8.5, False), (25, 10, 9.0, False)]),
            ],
        ),
        (
            "sess-10", 4, 59, "rt-legs", "Leg Day",
            [
                ("ex-squat", [(60, 5, None, True), (95, 6, 8.5, False), (95, 5, 9.0, False), (90, 6, 8.5, False)]),
                ("ex-rdl", [(90, 8, 8.5, False), (90, 8, 9.0, False), (90, 7, 9.0, False)]),
                ("ex-leg-press", [(150, 10, 8.0, False), (150, 10, 8.5, False), (150, 10, 9.0, False)]),
                ("ex-leg-curl", [(47.5, 12, 8.5, False), (47.5, 11, 9.0, False)]),
                ("ex-calf-raise", [(65, 14, 8.0, False), (65, 14, 8.5, False), (65, 13, 9.0, False)]),
            ],
        ),
        (
            "sess-11", 2, 53, "rt-pull", "Pull Day",
            [
                ("ex-bb-row", [(67.5, 8, 8.5, False), (67.5, 8, 8.5, False), (67.5, 7, 9.0, False)]),
                ("ex-lat-pulldown", [(60, 10, 8.5, False), (60, 9, 9.0, False), (57.5, 10, 8.5, False)]),
                ("ex-face-pull", [(17.5, 15, 8.0, False), (17.5, 15, 8.5, False), (17.5, 14, 8.5, False)]),
                ("ex-db-curl", [(14, 12, 8.5, False), (14, 11, 9.0, False), (14, 10, 9.0, False)]),
            ],
        ),
        (
            "sess-12", 1, 58, "rt-push", "Push Day",
            [
                ("ex-bench", [(50, 5, None, True), (75, 8, 8.5, False), (75, 7, 9.0, False), (72.5, 8, 9.0, False)]),
                ("ex-incline-db", [(26, 9, 8.5, False), (26, 9, 9.0, False), (26, 8, 9.0, False)]),
                ("ex-lat-raise", [(12, 12, 8.5, False), (12, 12, 9.0, False), (12, 11, 9.0, False)]),
                ("ex-tricep-push", [(27.5, 12, 8.5, False), (27.5, 11, 9.0, False), (27.5, 10, 9.0, False)]),
            ],
        ),
    ]

    for sess_id, ago, dur, rt_id, rt_name, ex_list in sample_sessions:
        scoped_sess_id = sess_id if user_id == "user-default" else f"{sess_id}-{user_id}"
        iso_date = _days_ago(ago)
        sess = WorkoutSession(
            id=scoped_sess_id,
            user_id=user_id,
            date=iso_date,
            started_at=f"{iso_date}T18:00:00+00:00",
            ended_at=f"{iso_date}T18:{min(59, dur):02d}:00+00:00",
            duration_minutes=dur,
            routine_id=rt_id,
            routine_name=rt_name,
        )
        db.add(sess)
        db.flush()

        for ex_idx, (ex_id, sets) in enumerate(ex_list):
            for set_idx, (w, r, rpe, warmup) in enumerate(sets):
                db.add(
                    WorkoutSet(
                        id=f"{scoped_sess_id}-{ex_idx}-{set_idx}",
                        session_id=scoped_sess_id,
                        exercise_id=ex_id,
                        exercise_order=ex_idx,
                        set_order=set_idx,
                        weight=w,
                        reps=r,
                        rpe=rpe,
                        is_warmup=warmup,
                        completed=True,
                    )
                )

    bw_samples = [
        ("bw-1", 32, 73.6, "Morning fasted"),
        ("bw-2", 27, 73.3, None),
        ("bw-3", 23, 73.1, None),
        ("bw-4", 18, 72.9, None),
        ("bw-5", 13, 72.7, "Morning fasted"),
        ("bw-6", 9, 72.4, None),
        ("bw-7", 5, 72.3, None),
        ("bw-8", 1, 72.0, "Post-exam cut"),
    ]
    for bw_id, ago, kg, note in bw_samples:
        scoped_bw_id = bw_id if user_id == "user-default" else f"{bw_id}-{user_id}"
        db.add(
            BodyweightEntry(
                id=scoped_bw_id,
                user_id=user_id,
                date=_days_ago(ago),
                weight_kg=kg,
                note=note,
            )
        )

    seed_sample_runs(db, user_id=user_id)
    db.commit()


def seed_sample_friends(db: Session) -> None:
    if db.get(User, "user-maya") is not None:
        return

    ensure_default_user(db)

    # Friend 1: Maya Verma (Runner + Home Workouts, hides bodyweight & calories)
    maya = User(
        id="user-maya",
        email="maya@example.com",
        username="maya_runs",
        friend_code="IRON-2041",
        password_hash=None,
        email_verified=True,
        is_demo=True,
    )
    db.add(maya)
    db.flush()
    db.add(
        UserProfile(
            id="user-maya",
            name="Maya Verma",
            age=23,
            gender="Female",
            height_cm=165,
            starting_weight_kg=60.0,
            current_weight_kg=58.2,
            target_weight_kg=57.0,
            phase_goal="Cut",
            experience_level="Intermediate",
            activity_status="Very Active",
            training_environment="Hybrid",
            primary_focus="10K Prep & Core Strength",
            weekly_workout_target=3,
            weekly_run_km_target=25.0,
            bio_notes="Training for sub-48m 10K + home strength",
            share_workouts_with_friends=True,
            share_runs_with_friends=True,
            share_prs_with_friends=True,
            share_bodyweight=False,
            share_calories=False,
            discoverable_by_search=True,
            is_configured=True,
        )
    )
    maya_runs = [
        ("run-maya-1", 10, "Easy", 6.2, 2040, 45, 148, 5, "Clifton 9", "Easy morning miles"),
        ("run-maya-2", 4, "Tempo", 8.0, 2320, 52, 169, 8, "Endorphin Speed", "4:50/km tempo blocks"),
        ("run-maya-3", 1, "Long Run", 12.4, 4090, 95, 156, 7, "Clifton 9", "Strong finish on final 2km"),
    ]
    for r_id, ago, r_type, dist, dur, elev, hr, rpe, shoe, notes in maya_runs:
        db.add(
            RunSession(
                id=r_id,
                user_id="user-maya",
                date=_days_ago(ago),
                run_type=r_type,
                distance_km=dist,
                duration_seconds=dur,
                elevation_m=elev,
                avg_hr=hr,
                perceived_effort=rpe,
                shoe=shoe,
                notes=notes,
            )
        )
    maya_sessions = [
        (
            "sess-maya-1",
            3,
            36,
            "Home Full Body (No Equipment)",
            [
                ("ex-pushups", [(0, 15, 8.0), (0, 15, 8.5), (0, 14, 9.0)]),
                ("ex-bw-bss", [(0, 12, 8.0), (0, 12, 8.5), (0, 12, 8.5)]),
                ("ex-plank", [(0, 60, 8.0), (0, 60, 8.5)]),
            ],
        ),
        (
            "sess-maya-2",
            8,
            42,
            "Home Legs & Conditioning",
            [
                ("ex-rev-lunges", [(0, 16, 8.0), (0, 16, 8.5), (0, 16, 8.5)]),
                ("ex-sl-glute-bridge", [(0, 14, 8.0), (0, 14, 8.5)]),
                ("ex-bw-calf-raise", [(0, 18, 8.0), (0, 18, 8.5)]),
            ],
        ),
    ]
    for sid, ago, dur, rname, exs in maya_sessions:
        d = _days_ago(ago)
        db.add(
            WorkoutSession(
                id=sid,
                user_id="user-maya",
                date=d,
                started_at=f"{d}T07:00:00+00:00",
                ended_at=f"{d}T07:{dur:02d}:00+00:00",
                duration_minutes=dur,
                routine_name=rname,
            )
        )
        db.flush()
        for ex_i, (ex_id, s_list) in enumerate(exs):
            for s_i, (w, rep, rpe) in enumerate(s_list):
                db.add(
                    WorkoutSet(
                        id=f"{sid}-{ex_i}-{s_i}",
                        session_id=sid,
                        exercise_id=ex_id,
                        exercise_order=ex_i,
                        set_order=s_i,
                        weight=w,
                        reps=rep,
                        rpe=rpe,
                        is_warmup=False,
                        completed=True,
                    )
                )

    # Friend 2: Kabir Sharma (Bulk Powerbuilder, shares bodyweight)
    kabir = User(
        id="user-kabir",
        email="kabir@example.com",
        username="kabir_lifts",
        friend_code="IRON-8814",
        password_hash=None,
        email_verified=True,
        is_demo=True,
    )
    db.add(kabir)
    db.flush()
    db.add(
        UserProfile(
            id="user-kabir",
            name="Kabir Sharma",
            age=24,
            gender="Male",
            height_cm=180,
            starting_weight_kg=76.0,
            current_weight_kg=80.5,
            target_weight_kg=83.0,
            phase_goal="Bulk",
            experience_level="Advanced",
            activity_status="Moderately Active",
            training_environment="Gym",
            primary_focus="Powerbuilding (SBD)",
            weekly_workout_target=5,
            weekly_run_km_target=5.0,
            bio_notes="Chasing 100kg bench & 140kg squat",
            share_workouts_with_friends=True,
            share_runs_with_friends=True,
            share_prs_with_friends=True,
            share_bodyweight=True,
            share_calories=False,
            discoverable_by_search=True,
            is_configured=True,
        )
    )
    kabir_sessions = [
        (
            "sess-kabir-0",
            9,
            60,
            "Push Day",
            [
                ("ex-bench", [(90, 5, 8.5), (90, 5, 9.0), (85, 6, 8.5)]),
                ("ex-ohp", [(55, 6, 8.5), (55, 6, 9.0)]),
            ],
        ),
        (
            "sess-kabir-1",
            2,
            62,
            "Push Day",
            [
                ("ex-bench", [(92.5, 5, 8.5), (92.5, 5, 9.0), (87.5, 7, 9.0)]),
                ("ex-incline-db", [(32, 8, 8.5), (32, 8, 9.0), (32, 7, 9.0)]),
                ("ex-tricep-push", [(32.5, 12, 8.5), (32.5, 11, 9.0)]),
            ],
        ),
        (
            "sess-kabir-2",
            5,
            64,
            "Leg Day",
            [
                ("ex-squat", [(125, 5, 8.5), (125, 5, 9.0), (120, 6, 8.5)]),
                ("ex-rdl", [(110, 8, 8.5), (110, 8, 8.5)]),
            ],
        ),
    ]
    for sid, ago, dur, rname, exs in kabir_sessions:
        d = _days_ago(ago)
        db.add(
            WorkoutSession(
                id=sid,
                user_id="user-kabir",
                date=d,
                started_at=f"{d}T19:00:00+00:00",
                ended_at=f"{d}T20:00:00+00:00",
                duration_minutes=dur,
                routine_name=rname,
            )
        )
        db.flush()
        for ex_i, (ex_id, s_list) in enumerate(exs):
            for s_i, (w, rep, rpe) in enumerate(s_list):
                db.add(
                    WorkoutSet(
                        id=f"{sid}-{ex_i}-{s_i}",
                        session_id=sid,
                        exercise_id=ex_id,
                        exercise_order=ex_i,
                        set_order=s_i,
                        weight=w,
                        reps=rep,
                        rpe=rpe,
                        is_warmup=False,
                        completed=True,
                    )
                )
    db.add(
        RunSession(
            id="run-kabir-1",
            user_id="user-kabir",
            date=_days_ago(3),
            run_type="Recovery",
            distance_km=3.5,
            duration_seconds=1260,
            avg_hr=142,
            perceived_effort=5,
            notes="Cardio shakeout",
        )
    )

    # Friend 3: Rohan Das (Pending incoming request so user can test Accept / Decline)
    rohan = User(
        id="user-rohan",
        email="rohan@example.com",
        username="rohan_fit",
        friend_code="IRON-5519",
        password_hash=None,
        email_verified=True,
        is_demo=True,
    )
    db.add(rohan)
    db.flush()
    db.add(
        UserProfile(
            id="user-rohan",
            name="Rohan Das",
            phase_goal="Recomp",
            experience_level="Beginner",
            activity_status="Lightly Active",
            training_environment="Home",
            primary_focus="Consistency & Home Circuits",
            weekly_workout_target=3,
            weekly_run_km_target=10.0,
            is_configured=True,
        )
    )

    db.add(
        Friendship(
            id="fr-demo-maya",
            requester_id="user-default",
            addressee_id="user-maya",
            status="accepted",
        )
    )
    db.add(
        Friendship(
            id="fr-demo-kabir",
            requester_id="user-kabir",
            addressee_id="user-default",
            status="accepted",
        )
    )
    db.add(
        Friendship(
            id="fr-demo-rohan",
            requester_id="user-rohan",
            addressee_id="user-default",
            status="pending",
        )
    )
    db.flush()


def ensure_seeded(db: Session) -> None:
    ensure_default_user(db)
    session_count = db.scalar(
        select(func.count()).select_from(WorkoutSession).where(WorkoutSession.user_id == "user-default")
    ) or 0
    ex_count = db.scalar(select(func.count()).select_from(Exercise)) or 0
    run_count = db.scalar(
        select(func.count()).select_from(RunSession).where(RunSession.user_id == "user-default")
    ) or 0

    if ex_count == 0 and session_count == 0:
        seed_sample_history(db, user_id="user-default")
        seed_sample_friends(db)
        db.commit()
        return

    seed_exercises_and_routines(db, user_id="user-default")

    if run_count == 0 and db.get(WorkoutSession, "sess-1") is not None:
        seed_sample_runs(db, user_id="user-default")

    seed_sample_friends(db)
    db.commit()
