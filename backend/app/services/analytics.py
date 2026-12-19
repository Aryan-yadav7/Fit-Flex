from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from typing import Optional

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    ActivityKudos,
    BodyweightEntry,
    Exercise,
    Friendship,
    RunSession,
    User,
    UserProfile,
    WorkoutSession,
    WorkoutSet,
)
from app.schemas import (
    BodyweightPointOut,
    BodyweightResponse,
    PlateBreakdown,
    RunPR,
    RunSessionOut,
    SessionPR,
    UserProfileOut,
    WorkoutExerciseOut,
    WorkoutSessionDetail,
    WorkoutSessionSummary,
    WorkoutSetOut,
)

ALL_MUSCLES = [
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

# Recommended weekly direct working-set hypertrophy ranges per muscle group
MUSCLE_TARGETS: dict[str, tuple[int, int]] = {
    "Chest": (8, 16),
    "Back": (10, 20),
    "Shoulders": (8, 16),
    "Quads": (8, 16),
    "Hamstrings": (6, 14),
    "Glutes": (4, 12),
    "Biceps": (6, 14),
    "Triceps": (6, 14),
    "Core": (4, 12),
    "Calves": (6, 14),
}

STANDARD_PLATES_KG = [25.0, 20.0, 15.0, 10.0, 5.0, 2.5, 1.25]


def calc_e1rm(weight: float, reps: int) -> float:
    if weight <= 0 or reps <= 0:
        return 0.0
    if reps == 1:
        return round(weight, 1)
    return round(weight * (1.0 + reps / 30.0), 1)


def _working_sets(sets: list[WorkoutSet]) -> list[WorkoutSet]:
    return [s for s in sets if not s.is_warmup and s.reps > 0]


def _start_of_week(ref: date) -> date:
    return ref - timedelta(days=ref.weekday())


def build_session_summary(session: WorkoutSession) -> WorkoutSessionSummary:
    working = _working_sets(session.sets)
    ex_ids = {s.exercise_id for s in session.sets}
    total_vol = round(sum(s.weight * s.reps for s in working), 1)
    rpes = [s.rpe for s in working if s.rpe is not None]
    avg_rpe = round(sum(rpes) / len(rpes), 1) if rpes else None

    return WorkoutSessionSummary(
        id=session.id,
        date=session.date,
        duration_minutes=session.duration_minutes,
        routine_id=session.routine_id,
        routine_name=session.routine_name,
        notes=session.notes,
        exercise_count=len(ex_ids),
        working_sets=len(working),
        total_volume_kg=total_vol,
        avg_rpe=avg_rpe,
    )


def build_session_detail(
    session: WorkoutSession, exercises_map: dict[str, Exercise]
) -> WorkoutSessionDetail:
    summary = build_session_summary(session)
    grouped: dict[tuple[int, str], list[WorkoutSet]] = defaultdict(list)
    for s in sorted(session.sets, key=lambda x: (x.exercise_order, x.set_order)):
        grouped[(s.exercise_order, s.exercise_id)].append(s)

    ex_out: list[WorkoutExerciseOut] = []
    for (_, ex_id), sets in sorted(grouped.items(), key=lambda kv: kv[0][0]):
        ex = exercises_map.get(ex_id)
        working = _working_sets(sets)
        vol = round(sum(s.weight * s.reps for s in working), 1)
        max_w = max((s.weight for s in working), default=0.0)
        best_e1 = max((calc_e1rm(s.weight, s.reps) for s in working), default=0.0)
        ex_out.append(
            WorkoutExerciseOut(
                exercise_id=ex_id,
                exercise_name=ex.name if ex else "Unknown Exercise",
                muscle_group=ex.muscle_group if ex else "Other",
                sets=[
                    WorkoutSetOut(
                        id=s.id,
                        weight=s.weight,
                        reps=s.reps,
                        rpe=s.rpe,
                        is_warmup=s.is_warmup,
                        completed=s.completed,
                    )
                    for s in sets
                ],
                volume_kg=vol,
                max_weight=max_w,
                best_e1rm=best_e1,
            )
        )

    return WorkoutSessionDetail(
        **summary.model_dump(),
        started_at=session.started_at,
        ended_at=session.ended_at,
        exercises=ex_out,
    )


def detect_session_prs(
    session: WorkoutSession,
    prior_sessions: list[WorkoutSession],
    exercises_map: dict[str, Exercise],
) -> list[SessionPR]:
    # Build historical baselines per exercise from prior sessions
    prev_max_weight: dict[str, float] = {}
    prev_best_e1rm: dict[str, float] = {}
    prev_best_vol: dict[str, float] = {}

    for ps in prior_sessions:
        if ps.id == session.id or ps.date > session.date:
            continue
        by_ex: dict[str, list[WorkoutSet]] = defaultdict(list)
        for s in _working_sets(ps.sets):
            by_ex[s.exercise_id].append(s)
        for ex_id, sets in by_ex.items():
            mw = max((s.weight for s in sets), default=0.0)
            e1 = max((calc_e1rm(s.weight, s.reps) for s in sets), default=0.0)
            vol = sum(s.weight * s.reps for s in sets)
            prev_max_weight[ex_id] = max(prev_max_weight.get(ex_id, 0.0), mw)
            prev_best_e1rm[ex_id] = max(prev_best_e1rm.get(ex_id, 0.0), e1)
            prev_best_vol[ex_id] = max(prev_best_vol.get(ex_id, 0.0), vol)

    curr_by_ex: dict[str, list[WorkoutSet]] = defaultdict(list)
    for s in _working_sets(session.sets):
        curr_by_ex[s.exercise_id].append(s)

    prs: list[SessionPR] = []
    for ex_id, sets in curr_by_ex.items():
        if ex_id not in prev_max_weight:
            continue
        ex = exercises_map.get(ex_id)
        ex_name = ex.name if ex else "Exercise"
        mw = max((s.weight for s in sets), default=0.0)
        e1 = max((calc_e1rm(s.weight, s.reps) for s in sets), default=0.0)
        vol = round(sum(s.weight * s.reps for s in sets), 1)

        if mw > prev_max_weight[ex_id]:
            prs.append(
                SessionPR(
                    exercise_id=ex_id,
                    exercise_name=ex_name,
                    pr_type="Weight PR",
                    value=mw,
                    previous_value=prev_max_weight[ex_id],
                    date=session.date,
                )
            )
        elif e1 > prev_best_e1rm[ex_id]:
            prs.append(
                SessionPR(
                    exercise_id=ex_id,
                    exercise_name=ex_name,
                    pr_type="e1RM PR",
                    value=e1,
                    previous_value=prev_best_e1rm[ex_id],
                    date=session.date,
                )
            )
        elif vol > prev_best_vol[ex_id]:
            prs.append(
                SessionPR(
                    exercise_id=ex_id,
                    exercise_name=ex_name,
                    pr_type="Volume PR",
                    value=vol,
                    previous_value=round(prev_best_vol[ex_id], 1),
                    date=session.date,
                )
            )

    return prs


def compute_pr_timeline(
    sessions: list[WorkoutSession], exercises_map: dict[str, Exercise]
) -> list[SessionPR]:
    ordered = sorted(sessions, key=lambda s: (s.date, s.started_at))
    best_weight: dict[str, float] = {}
    best_e1rm: dict[str, float] = {}
    timeline: list[SessionPR] = []

    for sess in ordered:
        by_ex: dict[str, list[WorkoutSet]] = defaultdict(list)
        for s in _working_sets(sess.sets):
            by_ex[s.exercise_id].append(s)

        for ex_id, sets in by_ex.items():
            mw = max((s.weight for s in sets), default=0.0)
            e1 = max((calc_e1rm(s.weight, s.reps) for s in sets), default=0.0)
            ex = exercises_map.get(ex_id)
            ex_name = ex.name if ex else "Exercise"

            if ex_id not in best_weight:
                best_weight[ex_id] = mw
                best_e1rm[ex_id] = e1
                continue

            if mw > best_weight[ex_id]:
                timeline.append(
                    SessionPR(
                        exercise_id=ex_id,
                        exercise_name=ex_name,
                        pr_type="Weight PR",
                        value=mw,
                        previous_value=best_weight[ex_id],
                        date=sess.date,
                    )
                )
                best_weight[ex_id] = mw
                best_e1rm[ex_id] = max(best_e1rm[ex_id], e1)
            elif e1 > best_e1rm[ex_id]:
                timeline.append(
                    SessionPR(
                        exercise_id=ex_id,
                        exercise_name=ex_name,
                        pr_type="e1RM PR",
                        value=e1,
                        previous_value=best_e1rm[ex_id],
                        date=sess.date,
                    )
                )
                best_e1rm[ex_id] = e1

    return list(reversed(timeline))


def compute_bodyweight_response(entries: list[BodyweightEntry]) -> BodyweightResponse:
    ordered = sorted(entries, key=lambda e: e.date)
    out: list[BodyweightPointOut] = []

    for idx, entry in enumerate(ordered):
        entry_date = date.fromisoformat(entry.date)
        window = [
            e.weight_kg
            for e in ordered[: idx + 1]
            if (entry_date - date.fromisoformat(e.date)).days <= 6
        ]
        avg_7d = round(sum(window) / len(window), 2) if window else entry.weight_kg
        out.append(
            BodyweightPointOut(
                id=entry.id,
                date=entry.date,
                weight_kg=entry.weight_kg,
                moving_avg_7d=avg_7d,
                note=entry.note,
            )
        )

    latest = ordered[-1].weight_kg if ordered else None
    delta = (
        round(ordered[-1].weight_kg - ordered[-2].weight_kg, 1)
        if len(ordered) >= 2
        else None
    )
    min_kg = min((e.weight_kg for e in ordered), default=None)
    max_kg = max((e.weight_kg for e in ordered), default=None)

    return BodyweightResponse(
        entries=out,
        latest_kg=latest,
        delta_kg=delta,
        min_kg=min_kg,
        max_kg=max_kg,
    )


def compute_overview(
    db: Session,
    user_id: str = "user-default",
    ref_date: Optional[date] = None,
) -> dict:
    today = ref_date or date.today()
    week_start = _start_of_week(today)
    week_end = week_start + timedelta(days=6)
    prev_week_start = week_start - timedelta(days=7)
    prev_week_end = week_start - timedelta(days=1)
    month_prefix = today.isoformat()[:7]

    exercises = db.scalars(
        select(Exercise).where(or_(Exercise.user_id.is_(None), Exercise.user_id == user_id))
    ).all()
    exercises_map = {e.id: e for e in exercises}

    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == user_id)
        .options(selectinload(WorkoutSession.sets))
    ).all()
    runs = db.scalars(select(RunSession).where(RunSession.user_id == user_id)).all()
    bw_entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == user_id)
    ).all()

    summaries = [build_session_summary(s) for s in sessions]
    week_summaries = [
        sm for sm in summaries if week_start.isoformat() <= sm.date <= week_end.isoformat()
    ]
    sessions_this_week = len(week_summaries)
    weekly_working_sets = sum(sm.working_sets for sm in week_summaries)
    weekly_volume_kg = round(sum(sm.total_volume_kg for sm in week_summaries), 1)
    sessions_this_month = sum(1 for s in sessions if s.date.startswith(month_prefix))
    week_runs = [
        r for r in runs if week_start.isoformat() <= r.date <= week_end.isoformat()
    ]
    weekly_runs_count = len(week_runs)
    weekly_run_km = round(sum(r.distance_km for r in week_runs), 2)
    total_volume_kg = round(sum(s.total_volume_kg for s in summaries), 1)
    avg_duration = (
        round(sum(s.duration_minutes for s in sessions) / len(sessions))
        if sessions
        else 0
    )

    # Weekly streak (active if user logged a strength workout OR a run)
    active_weeks = {
        _start_of_week(date.fromisoformat(s.date)).isoformat() for s in sessions
    } | {
        _start_of_week(date.fromisoformat(r.date)).isoformat() for r in runs
    }
    streak = 0
    cursor = week_start
    if cursor.isoformat() not in active_weeks:
        cursor = cursor - timedelta(days=7)
    while cursor.isoformat() in active_weeks:
        streak += 1
        cursor = cursor - timedelta(days=7)

    # Current week Mon-Sun strip
    session_by_date: dict[str, list[WorkoutSessionSummary]] = defaultdict(list)
    for sm in summaries:
        session_by_date[sm.date].append(sm)
    runs_by_date: dict[str, list[RunSession]] = defaultdict(list)
    for r in runs:
        runs_by_date[r.date].append(r)

    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    week_strip = []
    for i, label in enumerate(day_names):
        d = week_start + timedelta(days=i)
        iso = d.isoformat()
        day_sessions = session_by_date.get(iso, [])
        day_runs = runs_by_date.get(iso, [])
        labels = [ds.routine_name for ds in day_sessions] + [
            f"{r.distance_km}km {r.run_type}" for r in day_runs
        ]
        week_strip.append(
            {
                "label": label,
                "date": iso,
                "trained": len(labels) > 0,
                "is_today": iso == today.isoformat(),
                "routines": labels,
            }
        )

    # 16-week activity heatmap (16 columns x 7 rows ending on current Sunday)
    # Strength intensity is based on total working sets logged that day (supports Gym & Home/BW equally)
    heatmap_start = week_start - timedelta(days=15 * 7)
    heatmap_weeks = []
    for w in range(16):
        col_days = []
        for d_idx in range(7):
            d = heatmap_start + timedelta(days=w * 7 + d_idx)
            iso = d.isoformat()
            day_list = session_by_date.get(iso, [])
            day_runs = runs_by_date.get(iso, [])
            sets_count = sum(ds.working_sets for ds in day_list)
            vol = sum(ds.total_volume_kg for ds in day_list)
            run_km = sum(r.distance_km for r in day_runs)
            total_count = len(day_list) + len(day_runs)
            level = 0
            if total_count > 0:
                if sets_count >= 15 or run_km >= 10 or (sets_count >= 8 and run_km > 0):
                    level = 3
                elif sets_count >= 8 or run_km >= 5:
                    level = 2
                else:
                    level = 1
            col_days.append(
                {
                    "date": iso,
                    "count": total_count,
                    "working_sets": sets_count,
                    "volume_kg": round(vol, 1),
                    "run_km": round(run_km, 2),
                    "level": level,
                    "is_future": d > today,
                    "routines": [ds.routine_name for ds in day_list]
                    + [f"{r.distance_km} km {r.run_type} Run" for r in day_runs],
                }
            )
        heatmap_weeks.append(col_days)

    # Weekly muscle group volume (current week vs previous week)
    curr_sets_by_muscle: dict[str, int] = defaultdict(int)
    curr_vol_by_muscle: dict[str, float] = defaultdict(float)
    prev_sets_by_muscle: dict[str, int] = defaultdict(int)

    for sess in sessions:
        in_curr = week_start.isoformat() <= sess.date <= week_end.isoformat()
        in_prev = prev_week_start.isoformat() <= sess.date <= prev_week_end.isoformat()
        if not in_curr and not in_prev:
            continue
        for s in _working_sets(sess.sets):
            ex = exercises_map.get(s.exercise_id)
            if not ex:
                continue
            if in_curr:
                curr_sets_by_muscle[ex.muscle_group] += 1
                curr_vol_by_muscle[ex.muscle_group] += s.weight * s.reps
            elif in_prev:
                prev_sets_by_muscle[ex.muscle_group] += 1

    muscle_volume = []
    for m in ALL_MUSCLES:
        sets_count = curr_sets_by_muscle.get(m, 0)
        prev_count = prev_sets_by_muscle.get(m, 0)
        t_min, t_max = MUSCLE_TARGETS[m]
        if sets_count == 0:
            status = "none"
        elif sets_count < t_min:
            status = "under"
        elif sets_count <= t_max:
            status = "optimal"
        else:
            status = "high"

        muscle_volume.append(
            {
                "muscle_group": m,
                "sets": sets_count,
                "last_week_sets": prev_count,
                "delta_sets": sets_count - prev_count,
                "volume_kg": round(curr_vol_by_muscle.get(m, 0.0), 1),
                "target_min": t_min,
                "target_max": t_max,
                "status": status,
            }
        )
    muscle_volume.sort(key=lambda r: (-r["sets"], r["muscle_group"]))

    # 8-week training load trend
    weekly_volume_trend = []
    for w in range(7, -1, -1):
        ws = week_start - timedelta(days=w * 7)
        we = ws + timedelta(days=6)
        w_vol = sum(
            sm.total_volume_kg
            for sm in summaries
            if ws.isoformat() <= sm.date <= we.isoformat()
        )
        w_cnt = sum(
            1 for sm in summaries if ws.isoformat() <= sm.date <= we.isoformat()
        )
        weekly_volume_trend.append(
            {
                "week_start": ws.isoformat(),
                "label": ws.strftime("%b %d"),
                "volume_kg": round(w_vol, 1),
                "sessions": w_cnt,
            }
        )

    pr_timeline = compute_pr_timeline(sessions, exercises_map)[:8]
    recent_sessions = sorted(summaries, key=lambda s: s.date, reverse=True)[:10]
    bw_resp = compute_bodyweight_response(bw_entries)
    profile_row = db.get(UserProfile, user_id)
    profile_out = serialize_profile(profile_row, bw_entries)

    return {
        "profile": profile_out.model_dump(),
        "stats": {
            "total_sessions": len(sessions),
            "sessions_this_week": sessions_this_week,
            "weekly_working_sets": weekly_working_sets,
            "weekly_volume_kg": weekly_volume_kg,
            "sessions_this_month": sessions_this_month,
            "weekly_streak": streak,
            "total_volume_kg": total_volume_kg,
            "avg_duration_minutes": avg_duration,
            "total_prs": len(compute_pr_timeline(sessions, exercises_map)),
            "total_runs": len(runs),
            "weekly_runs_count": weekly_runs_count,
            "weekly_run_km": weekly_run_km,
        },
        "week_strip": week_strip,
        "heatmap_weeks": heatmap_weeks,
        "muscle_volume": muscle_volume,
        "weekly_volume_trend": weekly_volume_trend,
        "pr_timeline": [pr.model_dump() for pr in pr_timeline],
        "recent_sessions": [rs.model_dump() for rs in recent_sessions],
        "bodyweight": bw_resp.model_dump(),
    }


def _closest_bodyweight(bw_entries: list[BodyweightEntry], target_date: str) -> Optional[float]:
    if not bw_entries:
        return None
    target_d = date.fromisoformat(target_date)
    closest = min(
        bw_entries,
        key=lambda b: abs((date.fromisoformat(b.date) - target_d).days),
    )
    return closest.weight_kg


def compute_exercise_progress(
    db: Session,
    exercise_id: str,
    user_id: str = "user-default",
    range_key: str = "ALL",
    left_session_id: Optional[str] = None,
    right_session_id: Optional[str] = None,
) -> Optional[dict]:
    exercise = db.get(Exercise, exercise_id)
    if not exercise:
        return None

    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id == user_id)
        .options(selectinload(WorkoutSession.sets))
        .order_by(WorkoutSession.date.asc())
    ).all()
    bw_entries = db.scalars(
        select(BodyweightEntry).where(BodyweightEntry.user_id == user_id)
    ).all()

    full_history = []
    running_best_weight = 0.0
    running_best_e1rm = 0.0

    for sess in sessions:
        ex_sets = [
            s
            for s in sorted(sess.sets, key=lambda x: x.set_order)
            if s.exercise_id == exercise_id
        ]
        working = _working_sets(ex_sets)
        if not working:
            continue

        max_w = max(s.weight for s in working)
        best_e1 = max(calc_e1rm(s.weight, s.reps) for s in working)
        vol = round(sum(s.weight * s.reps for s in working), 1)
        bw = _closest_bodyweight(bw_entries, sess.date)
        rel_strength = round(best_e1 / bw, 2) if bw and bw > 0 else None

        is_pr = False
        if len(full_history) > 0 and (max_w > running_best_weight or best_e1 > running_best_e1rm):
            is_pr = True
        running_best_weight = max(running_best_weight, max_w)
        running_best_e1rm = max(running_best_e1rm, best_e1)

        full_history.append(
            {
                "session_id": sess.id,
                "date": sess.date,
                "routine_name": sess.routine_name,
                "max_weight": max_w,
                "e1rm": best_e1,
                "total_volume": vol,
                "working_sets": len(working),
                "relative_strength": rel_strength,
                "is_pr": is_pr,
                "sets": [
                    {
                        "id": s.id,
                        "weight": s.weight,
                        "reps": s.reps,
                        "rpe": s.rpe,
                        "is_warmup": s.is_warmup,
                    }
                    for s in ex_sets
                ],
            }
        )

    # Filter timeframe
    filtered = full_history
    if range_key in {"1M", "3M", "6M"}:
        months = {"1M": 1, "3M": 3, "6M": 6}[range_key]
        cutoff = (date.today() - timedelta(days=months * 30)).isoformat()
        filtered = [h for h in full_history if h["date"] >= cutoff]

    # Plateau detection across last 3 sessions
    plateau = {"detected": False, "message": "Keep logging to track progression."}
    if len(full_history) >= 3:
        last_three = full_history[-3:]
        baseline = last_three[0]["e1rm"]
        latest_peak = max(last_three[1]["e1rm"], last_three[2]["e1rm"])
        if baseline > 0:
            pct_change = ((latest_peak - baseline) / baseline) * 100.0
            if pct_change <= 0.5:
                plateau = {
                    "detected": True,
                    "message": (
                        "Estimated 1RM has leveled off over the last 3 sessions "
                        f"({pct_change:+.1f}%). Consider a 10% deload week or changing rep range."
                    ),
                }
            else:
                plateau = {
                    "detected": False,
                    "message": f"Positive progression: +{pct_change:.1f}% Est. 1RM over the last 3 sessions.",
                }

    # Comparison defaults: second-to-last vs latest
    if not left_session_id or not any(h["session_id"] == left_session_id for h in full_history):
        left_session_id = (
            full_history[-2]["session_id"]
            if len(full_history) >= 2
            else (full_history[0]["session_id"] if full_history else None)
        )
    if not right_session_id or not any(h["session_id"] == right_session_id for h in full_history):
        right_session_id = full_history[-1]["session_id"] if full_history else None

    left_obj = next((h for h in full_history if h["session_id"] == left_session_id), None)
    right_obj = next((h for h in full_history if h["session_id"] == right_session_id), None)

    comparison = None
    if left_obj and right_obj:
        l_sets = [s for s in left_obj["sets"] if not s["is_warmup"]]
        r_sets = [s for s in right_obj["sets"] if not s["is_warmup"]]
        max_len = max(len(l_sets), len(r_sets))
        set_diffs = []
        for idx in range(max_len):
            ls = l_sets[idx] if idx < len(l_sets) else None
            rs = r_sets[idx] if idx < len(r_sets) else None
            w_diff = round(rs["weight"] - ls["weight"], 1) if ls and rs else None
            r_diff = rs["reps"] - ls["reps"] if ls and rs else None
            set_diffs.append(
                {
                    "set_number": idx + 1,
                    "left": ls,
                    "right": rs,
                    "weight_diff": w_diff,
                    "reps_diff": r_diff,
                }
            )
        comparison = {
            "left_session": left_obj,
            "right_session": right_obj,
            "max_weight_diff": round(right_obj["max_weight"] - left_obj["max_weight"], 1),
            "e1rm_diff": round(right_obj["e1rm"] - left_obj["e1rm"], 1),
            "volume_diff": round(right_obj["total_volume"] - left_obj["total_volume"], 1),
            "set_diffs": set_diffs,
        }

    best_weight = max((h["max_weight"] for h in full_history), default=0.0)
    best_e1rm = max((h["e1rm"] for h in full_history), default=0.0)
    best_rel = max(
        (h["relative_strength"] for h in full_history if h["relative_strength"] is not None),
        default=None,
    )
    overall_gain = (
        round(full_history[-1]["max_weight"] - full_history[0]["max_weight"], 1)
        if len(full_history) >= 2
        else None
    )

    return {
        "exercise": {
            "id": exercise.id,
            "name": exercise.name,
            "muscle_group": exercise.muscle_group,
            "equipment": exercise.equipment,
            "cues": exercise.cues,
        },
        "summary": {
            "best_weight": best_weight,
            "best_e1rm": best_e1rm,
            "best_relative_strength": best_rel,
            "overall_weight_gain": overall_gain,
            "sessions_logged": len(full_history),
        },
        "plateau": plateau,
        "chart_series": filtered,
        "full_history": list(reversed(full_history)),
        "comparison": comparison,
    }


def compute_plate_breakdown(
    target_weight_kg: float, barbell_weight_kg: float = 20.0
) -> PlateBreakdown:
    if target_weight_kg <= barbell_weight_kg:
        return PlateBreakdown(
            target_weight_kg=target_weight_kg,
            barbell_weight_kg=barbell_weight_kg,
            per_side_kg=0.0,
            plates_per_side=[],
            achievable_weight_kg=barbell_weight_kg,
            remainder_kg=0.0,
        )

    per_side = (target_weight_kg - barbell_weight_kg) / 2.0
    remaining = per_side
    plates: list[float] = []

    for plate in STANDARD_PLATES_KG:
        while remaining + 1e-6 >= plate:
            plates.append(plate)
            remaining = round(remaining - plate, 4)

    loaded_per_side = sum(plates)
    achievable = round(barbell_weight_kg + loaded_per_side * 2.0, 2)
    remainder = round(target_weight_kg - achievable, 2)

    return PlateBreakdown(
        target_weight_kg=target_weight_kg,
        barbell_weight_kg=barbell_weight_kg,
        per_side_kg=round(per_side, 2),
        plates_per_side=plates,
        achievable_weight_kg=achievable,
        remainder_kg=remainder,
    )


def format_duration_hms(seconds: int) -> str:
    seconds = max(0, int(seconds))
    h, rem = divmod(seconds, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def format_pace(sec_per_km: float) -> str:
    if sec_per_km <= 0:
        return "0:00 /km"
    total_sec = round(sec_per_km)
    m, s = divmod(total_sec, 60)
    return f"{m}:{s:02d} /km"


def serialize_run(run: RunSession) -> RunSessionOut:
    pace_sec = round(run.duration_seconds / run.distance_km, 1) if run.distance_km > 0 else 0.0
    speed = round(run.distance_km / (run.duration_seconds / 3600.0), 2) if run.duration_seconds > 0 else 0.0
    return RunSessionOut(
        id=run.id,
        date=run.date,
        run_type=run.run_type,
        distance_km=round(run.distance_km, 2),
        duration_seconds=run.duration_seconds,
        duration_formatted=format_duration_hms(run.duration_seconds),
        pace_sec_per_km=pace_sec,
        pace_formatted=format_pace(pace_sec),
        speed_kmh=speed,
        elevation_m=run.elevation_m,
        avg_hr=run.avg_hr,
        perceived_effort=run.perceived_effort,
        shoe=run.shoe,
        notes=run.notes,
    )


def detect_run_prs(new_run: RunSession, prior_runs: list[RunSession]) -> list[RunPR]:
    prior = [r for r in prior_runs if r.id != new_run.id and r.date <= new_run.date]
    if not prior:
        return []

    prs: list[RunPR] = []
    new_pace = new_run.duration_seconds / new_run.distance_km

    max_dist = max(r.distance_km for r in prior)
    if new_run.distance_km > max_dist:
        prs.append(
            RunPR(
                pr_type="Distance PR",
                value=f"{new_run.distance_km:.2f} km",
                previous_value=f"{max_dist:.2f} km",
                date=new_run.date,
            )
        )

    eligible_pace = [r.duration_seconds / r.distance_km for r in prior if r.distance_km >= 1.0]
    if new_run.distance_km >= 1.0 and eligible_pace:
        best_pace = min(eligible_pace)
        if new_pace < best_pace - 0.5:
            prs.append(
                RunPR(
                    pr_type="Pace PR",
                    value=format_pace(new_pace),
                    previous_value=format_pace(best_pace),
                    date=new_run.date,
                )
            )

    eligible_5k = [r.duration_seconds / r.distance_km for r in prior if r.distance_km >= 5.0]
    if new_run.distance_km >= 5.0 and eligible_5k:
        best_5k_pace = min(eligible_5k)
        if new_pace < best_5k_pace - 0.5:
            prs.append(
                RunPR(
                    pr_type="5K+ Pace PR",
                    value=format_pace(new_pace),
                    previous_value=format_pace(best_5k_pace),
                    date=new_run.date,
                )
            )

    return prs


def compute_runs_dashboard(
    db: Session,
    user_id: str = "user-default",
    run_type: str = "ALL",
    range_key: str = "ALL",
    ref_date: Optional[date] = None,
) -> dict:
    today = ref_date or date.today()
    week_start = _start_of_week(today)
    week_end = week_start + timedelta(days=6)
    month_prefix = today.isoformat()[:7]

    all_runs = db.scalars(
        select(RunSession)
        .where(RunSession.user_id == user_id)
        .order_by(RunSession.date.asc())
    ).all()
    serialized_all = [serialize_run(r) for r in all_runs]

    # Global summary stats
    total_dist = round(sum(r.distance_km for r in all_runs), 2)
    total_dur = sum(r.duration_seconds for r in all_runs)
    total_elev = sum(r.elevation_m or 0 for r in all_runs)
    weekly_dist = round(
        sum(r.distance_km for r in all_runs if week_start.isoformat() <= r.date <= week_end.isoformat()),
        2,
    )
    monthly_dist = round(
        sum(r.distance_km for r in all_runs if r.date.startswith(month_prefix)),
        2,
    )
    longest_run = max((r.distance_km for r in all_runs), default=0.0)
    avg_pace_sec = (total_dur / total_dist) if total_dist > 0 else 0.0
    best_pace_sec = min(
        (r.duration_seconds / r.distance_km for r in all_runs if r.distance_km >= 1.0),
        default=0.0,
    )

    # Weekly running streak
    run_weeks = {_start_of_week(date.fromisoformat(r.date)).isoformat() for r in all_runs}
    run_streak = 0
    cursor = week_start
    if cursor.isoformat() not in run_weeks:
        cursor = cursor - timedelta(days=7)
    while cursor.isoformat() in run_weeks:
        run_streak += 1
        cursor = cursor - timedelta(days=7)

    # 8-week mileage trend
    weekly_mileage = []
    for w in range(7, -1, -1):
        ws = week_start - timedelta(days=w * 7)
        we = ws + timedelta(days=6)
        km = round(
            sum(r.distance_km for r in all_runs if ws.isoformat() <= r.date <= we.isoformat()),
            2,
        )
        cnt = sum(1 for r in all_runs if ws.isoformat() <= r.date <= we.isoformat())
        weekly_mileage.append(
            {
                "week_start": ws.isoformat(),
                "label": ws.strftime("%b %d"),
                "distance_km": km,
                "runs": cnt,
            }
        )

    # Race predictions using Riegel formula from fastest >=3km effort
    race_predictions = []
    prediction_source = None
    candidates = [r for r in all_runs if r.distance_km >= 3.0]
    if candidates:
        fastest = min(candidates, key=lambda r: (r.duration_seconds / r.distance_km))
        prediction_source = serialize_run(fastest).model_dump()
        d1 = fastest.distance_km
        t1 = fastest.duration_seconds
        for label, dist_target in [
            ("5K", 5.0),
            ("10K", 10.0),
            ("Half Marathon", 21.0975),
            ("Marathon", 42.195),
        ]:
            pred_sec = round(t1 * ((dist_target / d1) ** 1.06))
            race_predictions.append(
                {
                    "distance_label": label,
                    "distance_km": dist_target,
                    "predicted_time": format_duration_hms(pred_sec),
                    "predicted_pace": format_pace(pred_sec / dist_target),
                }
            )

    # Shoe mileage
    shoe_totals: dict[str, dict] = defaultdict(lambda: {"distance_km": 0.0, "runs": 0})
    for r in all_runs:
        if r.shoe:
            shoe_totals[r.shoe]["distance_km"] += r.distance_km
            shoe_totals[r.shoe]["runs"] += 1
    shoes = [
        {"shoe": name, "distance_km": round(info["distance_km"], 1), "runs": info["runs"]}
        for name, info in sorted(shoe_totals.items(), key=lambda kv: -kv[1]["distance_km"])
    ]

    # Filter runs for display & chart
    filtered = serialized_all
    if run_type and run_type != "ALL":
        filtered = [r for r in filtered if r.run_type == run_type]
    if range_key in {"1M", "3M", "6M"}:
        months = {"1M": 1, "3M": 3, "6M": 6}[range_key]
        cutoff = (today - timedelta(days=months * 30)).isoformat()
        filtered = [r for r in filtered if r.date >= cutoff]

    return {
        "summary": {
            "total_runs": len(all_runs),
            "total_distance_km": total_dist,
            "weekly_distance_km": weekly_dist,
            "monthly_distance_km": monthly_dist,
            "longest_run_km": round(longest_run, 2),
            "avg_pace_formatted": format_pace(avg_pace_sec) if total_dist > 0 else "—",
            "best_pace_formatted": format_pace(best_pace_sec) if best_pace_sec > 0 else "—",
            "total_elevation_m": total_elev,
            "running_streak_weeks": run_streak,
        },
        "weekly_mileage_trend": weekly_mileage,
        "race_predictions": race_predictions,
        "prediction_source": prediction_source,
        "shoes": shoes,
        "chart_series": [r.model_dump() for r in filtered],
        "runs": [r.model_dump() for r in reversed(filtered)],
    }


ACTIVITY_MULTIPLIERS = {
    "Sedentary": 1.2,
    "Lightly Active": 1.375,
    "Moderately Active": 1.55,
    "Very Active": 1.725,
    "Athlete": 1.9,
}

PHASE_CALORIE_OFFSET = {
    "Bulk": 300,
    "Cut": -400,
    "Recomp": -150,
    "Maintain": 0,
}


def serialize_profile(
    profile: Optional[UserProfile], bw_entries: list[BodyweightEntry]
) -> UserProfileOut:
    ordered_bw = sorted(bw_entries, key=lambda e: e.date)
    latest_bw = ordered_bw[-1].weight_kg if ordered_bw else None
    first_bw = ordered_bw[0].weight_kg if ordered_bw else None

    if profile is None:
        return UserProfileOut(
            name="Athlete",
            age=None,
            gender="Prefer not to say",
            height_cm=None,
            starting_weight_kg=first_bw,
            current_weight_kg=latest_bw,
            target_weight_kg=None,
            phase_goal="Maintain",
            experience_level="Intermediate",
            activity_status="Moderately Active",
            training_environment="Hybrid",
            primary_focus="Strength & Hypertrophy",
            weekly_workout_target=4,
            weekly_run_km_target=15.0,
            daily_calorie_target=None,
            protein_target_g=None,
            bio_notes=None,
            is_configured=False,
            updated_at="",
        )

    curr_w = latest_bw if latest_bw is not None else profile.current_weight_kg
    if profile.current_weight_kg is not None and not latest_bw:
        curr_w = profile.current_weight_kg
    start_w = profile.starting_weight_kg if profile.starting_weight_kg is not None else first_bw
    target_w = profile.target_weight_kg

    bmi = None
    if curr_w and profile.height_cm and profile.height_cm > 0:
        bmi = round(curr_w / ((profile.height_cm / 100.0) ** 2), 1)

    estimated_tdee = None
    recommended_cal = profile.daily_calorie_target
    if curr_w and profile.height_cm and profile.age:
        gender_adj = 5 if profile.gender == "Male" else (-161 if profile.gender == "Female" else -78)
        bmr = 10.0 * curr_w + 6.25 * profile.height_cm - 5.0 * profile.age + gender_adj
        mult = ACTIVITY_MULTIPLIERS.get(profile.activity_status, 1.55)
        estimated_tdee = round(bmr * mult)
        if recommended_cal is None:
            offset = PHASE_CALORIE_OFFSET.get(profile.phase_goal, 0)
            recommended_cal = max(1200, estimated_tdee + offset)

    recommended_protein = profile.protein_target_g
    if recommended_protein is None and curr_w:
        factor = 2.1 if profile.phase_goal == "Cut" else 1.9
        recommended_protein = round(curr_w * factor)

    weight_change_so_far = None
    weight_remaining = None
    goal_progress_pct = None
    if start_w is not None and curr_w is not None:
        weight_change_so_far = round(curr_w - start_w, 1)
    if curr_w is not None and target_w is not None:
        weight_remaining = round(target_w - curr_w, 1)
    if start_w is not None and curr_w is not None and target_w is not None:
        total_delta = target_w - start_w
        if abs(total_delta) >= 0.1:
            raw_pct = ((curr_w - start_w) / total_delta) * 100.0
            goal_progress_pct = max(0, min(100, round(raw_pct)))

    return UserProfileOut(
        name=profile.name,
        age=profile.age,
        gender=profile.gender,
        height_cm=profile.height_cm,
        starting_weight_kg=start_w,
        current_weight_kg=curr_w,
        target_weight_kg=target_w,
        phase_goal=profile.phase_goal,
        experience_level=profile.experience_level,
        activity_status=profile.activity_status,
        training_environment=profile.training_environment,
        primary_focus=profile.primary_focus,
        weekly_workout_target=profile.weekly_workout_target,
        weekly_run_km_target=profile.weekly_run_km_target,
        daily_calorie_target=profile.daily_calorie_target,
        protein_target_g=profile.protein_target_g,
        bio_notes=profile.bio_notes,
        share_workouts_with_friends=profile.share_workouts_with_friends,
        share_runs_with_friends=profile.share_runs_with_friends,
        share_prs_with_friends=profile.share_prs_with_friends,
        share_bodyweight=profile.share_bodyweight,
        share_calories=profile.share_calories,
        discoverable_by_search=profile.discoverable_by_search,
        is_configured=profile.is_configured,
        updated_at=profile.updated_at,
        bmi=bmi,
        estimated_tdee_kcal=estimated_tdee,
        recommended_calories_kcal=recommended_cal,
        recommended_protein_g=recommended_protein,
        weight_change_so_far_kg=weight_change_so_far,
        weight_remaining_kg=weight_remaining,
        weight_goal_progress_pct=goal_progress_pct,
    )


# ------------------------------------------------------------------
# FRIENDS & SOCIAL ANALYTICS (WITH PRIVACY ENFORCEMENT)
# ------------------------------------------------------------------
def _get_accepted_friend_ids(db: Session, user_id: str) -> list[str]:
    rows = db.scalars(
        select(Friendship).where(
            Friendship.status == "accepted",
            or_(Friendship.requester_id == user_id, Friendship.addressee_id == user_id),
        )
    ).all()
    return [r.addressee_id if r.requester_id == user_id else r.requester_id for r in rows]


def build_friend_card_summary(db: Session, friend_user: User, friendship_id: str) -> dict:
    ov = compute_overview(db, user_id=friend_user.id)
    pr = ov["profile"]
    st = ov["stats"]
    return {
        "friendship_id": friendship_id,
        "user_id": friend_user.id,
        "username": friend_user.username,
        "friend_code": friend_user.friend_code,
        "is_demo": friend_user.is_demo,
        "display_name": pr["name"] if pr["is_configured"] else friend_user.username,
        "phase_goal": pr["phase_goal"],
        "experience_level": pr["experience_level"],
        "training_environment": pr["training_environment"],
        "primary_focus": pr["primary_focus"],
        "weekly_streak": st["weekly_streak"],
        "sessions_this_week": st["sessions_this_week"] if pr["share_workouts_with_friends"] else None,
        "weekly_working_sets": st["weekly_working_sets"] if pr["share_workouts_with_friends"] else None,
        "weekly_volume_kg": st["weekly_volume_kg"] if pr["share_workouts_with_friends"] else None,
        "weekly_runs_count": st["weekly_runs_count"] if pr["share_runs_with_friends"] else None,
        "weekly_run_km": st["weekly_run_km"] if pr["share_runs_with_friends"] else None,
        "total_sessions": st["total_sessions"] if pr["share_workouts_with_friends"] else None,
        "total_runs": st["total_runs"] if pr["share_runs_with_friends"] else None,
        "current_weight_kg": pr["current_weight_kg"] if pr["share_bodyweight"] else None,
        "privacy": {
            "share_workouts_with_friends": pr["share_workouts_with_friends"],
            "share_runs_with_friends": pr["share_runs_with_friends"],
            "share_prs_with_friends": pr["share_prs_with_friends"],
            "share_bodyweight": pr["share_bodyweight"],
            "share_calories": pr["share_calories"],
        },
    }


def compute_friend_profile(db: Session, friend_user: User, viewer_user_id: str) -> dict:
    ov = compute_overview(db, user_id=friend_user.id)
    runs_dash = compute_runs_dashboard(db, user_id=friend_user.id)
    pr = ov["profile"]
    st = ov["stats"]

    # Sanitize profile according to friend's privacy preferences
    public_profile = {
        "name": pr["name"] if pr["is_configured"] else friend_user.username,
        "username": friend_user.username,
        "friend_code": friend_user.friend_code,
        "phase_goal": pr["phase_goal"],
        "experience_level": pr["experience_level"],
        "activity_status": pr["activity_status"],
        "training_environment": pr["training_environment"],
        "primary_focus": pr["primary_focus"],
        "weekly_workout_target": pr["weekly_workout_target"],
        "weekly_run_km_target": pr["weekly_run_km_target"],
        "bio_notes": pr["bio_notes"],
        # Conditionally shared fields
        "current_weight_kg": pr["current_weight_kg"] if pr["share_bodyweight"] else None,
        "target_weight_kg": pr["target_weight_kg"] if pr["share_bodyweight"] else None,
        "bmi": pr["bmi"] if pr["share_bodyweight"] else None,
        "recommended_calories_kcal": pr["recommended_calories_kcal"] if pr["share_calories"] else None,
        "recommended_protein_g": pr["recommended_protein_g"] if pr["share_calories"] else None,
        "privacy": {
            "share_workouts_with_friends": pr["share_workouts_with_friends"],
            "share_runs_with_friends": pr["share_runs_with_friends"],
            "share_prs_with_friends": pr["share_prs_with_friends"],
            "share_bodyweight": pr["share_bodyweight"],
            "share_calories": pr["share_calories"],
        },
    }

    exercises_map = {
        e.id: e
        for e in db.scalars(
            select(Exercise).where(or_(Exercise.user_id.is_(None), Exercise.user_id == friend_user.id))
        ).all()
    }

    recent_sessions = []
    if pr["share_workouts_with_friends"]:
        raw_sessions = db.scalars(
            select(WorkoutSession)
            .where(WorkoutSession.user_id == friend_user.id)
            .options(selectinload(WorkoutSession.sets))
            .order_by(WorkoutSession.date.desc(), WorkoutSession.started_at.desc())
            .limit(8)
        ).all()
        recent_sessions = [build_session_detail(s, exercises_map).model_dump() for s in raw_sessions]

    recent_runs = runs_dash["runs"][:8] if pr["share_runs_with_friends"] else []
    pr_milestones = ov["pr_timeline"][:6] if pr["share_prs_with_friends"] else []
    muscle_volume = ov["muscle_volume"] if pr["share_workouts_with_friends"] else []

    return {
        "profile": public_profile,
        "stats": {
            "weekly_streak": st["weekly_streak"],
            "sessions_this_week": st["sessions_this_week"] if pr["share_workouts_with_friends"] else None,
            "total_sessions": st["total_sessions"] if pr["share_workouts_with_friends"] else None,
            "total_volume_kg": st["total_volume_kg"] if pr["share_workouts_with_friends"] else None,
            "weekly_run_km": st["weekly_run_km"] if pr["share_runs_with_friends"] else None,
            "total_runs": st["total_runs"] if pr["share_runs_with_friends"] else None,
            "avg_run_pace": runs_dash["summary"]["avg_pace_formatted"] if pr["share_runs_with_friends"] else None,
            "longest_run_km": runs_dash["summary"]["longest_run_km"] if pr["share_runs_with_friends"] else None,
        },
        "muscle_volume": muscle_volume,
        "pr_timeline": pr_milestones,
        "recent_sessions": recent_sessions,
        "recent_runs": recent_runs,
    }


def compute_friends_feed(db: Session, viewer_user_id: str) -> list[dict]:
    friend_ids = _get_accepted_friend_ids(db, viewer_user_id)
    target_user_ids = list(dict.fromkeys([viewer_user_id, *friend_ids]))

    users_map = {
        u.id: u for u in db.scalars(select(User).where(User.id.in_(target_user_ids))).all()
    }
    profiles_map = {
        p.id: p for p in db.scalars(select(UserProfile).where(UserProfile.id.in_(target_user_ids))).all()
    }
    exercises_map = {e.id: e for e in db.scalars(select(Exercise)).all()}

    kudos_rows = db.scalars(select(ActivityKudos)).all()
    kudos_counts: dict[tuple[str, str], int] = defaultdict(int)
    user_kudoed: set[tuple[str, str]] = set()
    for k in kudos_rows:
        kudos_counts[(k.target_type, k.target_id)] += 1
        if k.user_id == viewer_user_id:
            user_kudoed.add((k.target_type, k.target_id))

    feed: list[dict] = []

    sessions = db.scalars(
        select(WorkoutSession)
        .where(WorkoutSession.user_id.in_(target_user_ids))
        .options(selectinload(WorkoutSession.sets))
        .order_by(WorkoutSession.date.desc(), WorkoutSession.started_at.desc())
        .limit(40)
    ).all()

    for sess in sessions:
        prof = profiles_map.get(sess.user_id)
        if sess.user_id != viewer_user_id and prof and not prof.share_workouts_with_friends:
            continue
        u = users_map.get(sess.user_id)
        detail = build_session_detail(sess, exercises_map)
        feed.append(
            {
                "item_type": "session",
                "id": sess.id,
                "date": sess.date,
                "sort_ts": sess.started_at,
                "user_id": sess.user_id,
                "username": u.username if u else "athlete",
                "display_name": (prof.name if prof and prof.is_configured else (u.username if u else "Athlete")),
                "is_self": sess.user_id == viewer_user_id,
                "title": detail.routine_name,
                "duration_minutes": detail.duration_minutes,
                "working_sets": detail.working_sets,
                "total_volume_kg": detail.total_volume_kg,
                "exercise_names": [ex.exercise_name for ex in detail.exercises[:4]],
                "exercise_count": detail.exercise_count,
                "notes": detail.notes,
                "kudos_count": kudos_counts[("session", sess.id)],
                "user_kudoed": ("session", sess.id) in user_kudoed,
            }
        )

    runs = db.scalars(
        select(RunSession)
        .where(RunSession.user_id.in_(target_user_ids))
        .order_by(RunSession.date.desc())
        .limit(30)
    ).all()

    for run in runs:
        prof = profiles_map.get(run.user_id)
        if run.user_id != viewer_user_id and prof and not prof.share_runs_with_friends:
            continue
        u = users_map.get(run.user_id)
        sr = serialize_run(run)
        feed.append(
            {
                "item_type": "run",
                "id": run.id,
                "date": run.date,
                "sort_ts": f"{run.date}T12:00:00+00:00",
                "user_id": run.user_id,
                "username": u.username if u else "athlete",
                "display_name": (prof.name if prof and prof.is_configured else (u.username if u else "Athlete")),
                "is_self": run.user_id == viewer_user_id,
                "title": f"{sr.distance_km} km {sr.run_type} Run",
                "distance_km": sr.distance_km,
                "duration_formatted": sr.duration_formatted,
                "pace_formatted": sr.pace_formatted,
                "run_type": sr.run_type,
                "notes": sr.notes,
                "kudos_count": kudos_counts[("run", run.id)],
                "user_kudoed": ("run", run.id) in user_kudoed,
            }
        )

    feed.sort(key=lambda item: (item["date"], item["sort_ts"]), reverse=True)
    return feed[:35]
