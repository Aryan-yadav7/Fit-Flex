from __future__ import annotations

import os
import sys
from datetime import date
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_ironlog.db"
    os.environ["IRONLOG_DB_URL"] = f"sqlite:///{db_file.as_posix()}"

    # Reload database and app modules against isolated temp DB
    import importlib
    import app.database as database
    import app.models as models
    import app.main as main_mod

    importlib.reload(database)
    importlib.reload(models)
    importlib.reload(main_mod)

    with TestClient(main_mod.app) as c:
        yield c

    os.environ.pop("IRONLOG_DB_URL", None)


def test_health_and_home(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}

    home = client.get("/")
    assert home.status_code == 200
    assert "Fit&amp;Flex" in home.text or "Fit&Flex" in home.text


def test_overview_seeded(client: TestClient):
    res = client.get("/api/overview")
    assert res.status_code == 200
    data = res.json()

    assert data["stats"]["total_sessions"] == 12
    assert data["stats"]["weekly_streak"] >= 1
    assert len(data["heatmap_weeks"]) == 16
    assert len(data["week_strip"]) == 7
    assert len(data["muscle_volume"]) == 10
    assert data["bodyweight"]["latest_kg"] == 72.0


def test_exercise_progress_and_comparison(client: TestClient):
    res = client.get("/api/exercises/ex-bench/progress?range=ALL")
    assert res.status_code == 200
    data = res.json()

    assert data["exercise"]["name"] == "Barbell Bench Press"
    assert data["summary"]["best_weight"] == 75.0
    assert data["summary"]["sessions_logged"] == 5
    assert data["summary"]["best_relative_strength"] is not None
    assert data["comparison"] is not None
    assert data["comparison"]["max_weight_diff"] == 2.5


def test_create_session_detects_weight_pr(client: TestClient):
    payload = {
        "date": date.today().isoformat(),
        "duration_minutes": 48,
        "routine_id": "rt-push",
        "routine_name": "Push Day",
        "notes": "Felt strong today",
        "exercises": [
            {
                "exercise_id": "ex-bench",
                "sets": [
                    {"weight": 50, "reps": 5, "is_warmup": True, "completed": True},
                    {"weight": 80, "reps": 6, "rpe": 8.5, "is_warmup": False, "completed": True},
                ],
            }
        ],
    }
    res = client.post("/api/sessions", json=payload)
    assert res.status_code == 201
    body = res.json()
    assert body["session"]["total_volume_kg"] == 480.0
    assert any(
        pr["exercise_id"] == "ex-bench" and pr["pr_type"] == "Weight PR" and pr["value"] == 80.0
        for pr in body["prs"]
    )

    detail = client.get(f"/api/sessions/{body['session']['id']}")
    assert detail.status_code == 200
    assert detail.json()["notes"] == "Felt strong today"


def test_custom_exercise_and_routine_crud(client: TestClient):
    ex_res = client.post(
        "/api/exercises",
        json={
            "name": "Bulgarian Split Squat",
            "muscle_group": "Quads",
            "equipment": "Dumbbell",
            "cues": "Rear foot elevated on low bench",
        },
    )
    assert ex_res.status_code == 201
    ex_id = ex_res.json()["id"]

    rt_res = client.post(
        "/api/routines",
        json={
            "name": "Unilateral Legs",
            "notes": "Single-leg focus",
            "exercises": [{"exercise_id": ex_id, "default_sets": 3, "rest_seconds": 90}],
        },
    )
    assert rt_res.status_code == 201
    rt_id = rt_res.json()["id"]

    upd = client.put(
        f"/api/routines/{rt_id}",
        json={
            "name": "Unilateral Legs v2",
            "notes": "Updated",
            "exercises": [{"exercise_id": ex_id, "default_sets": 4, "rest_seconds": 120}],
        },
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Unilateral Legs v2"
    assert upd.json()["exercises"][0]["default_sets"] == 4

    assert client.delete(f"/api/routines/{rt_id}").status_code == 204
    assert client.delete(f"/api/exercises/{ex_id}").status_code == 204


def test_bodyweight_and_plate_calculator(client: TestClient):
    bw = client.post(
        "/api/bodyweight",
        json={"date": date.today().isoformat(), "weight_kg": 71.8, "note": "Morning"},
    )
    assert bw.status_code == 201
    assert bw.json()["latest_kg"] == 71.8

    plates = client.get("/api/tools/plate-calculator?target_kg=82.5&barbell_kg=20")
    assert plates.status_code == 200
    pdata = plates.json()
    assert pdata["per_side_kg"] == 31.25
    assert pdata["plates_per_side"] == [25.0, 5.0, 1.25]
    assert pdata["achievable_weight_kg"] == 82.5


def test_backup_export_and_csv(client: TestClient):
    json_res = client.get("/api/backup/export")
    assert json_res.status_code == 200
    assert "exercises" in json_res.json()
    assert "runs" in json_res.json()

    csv_res = client.get("/api/backup/export-csv")
    assert csv_res.status_code == 200
    assert "date,routine_name,duration_minutes" in csv_res.text

    clear_res = client.post("/api/backup/clear-logs")
    assert clear_res.status_code == 200
    assert client.get("/api/overview").json()["stats"]["total_sessions"] == 0
    assert client.get("/api/runs").json()["summary"]["total_runs"] == 0

    reset_res = client.post("/api/backup/reset-sample")
    assert reset_res.status_code == 200
    assert client.get("/api/overview").json()["stats"]["total_sessions"] == 12
    assert client.get("/api/runs").json()["summary"]["total_runs"] == 6


def test_home_workouts_and_bodyweight_exercises_seeded(client: TestClient):
    exercises = client.get("/api/exercises").json()
    bw_exercises = [e for e in exercises if e["equipment"] == "Bodyweight"]
    assert len(bw_exercises) >= 15

    routines = client.get("/api/routines").json()
    home_routines = [r for r in routines if r["category"] == "Home"]
    assert len(home_routines) == 3
    assert {r["id"] for r in home_routines} == {"rt-home-full", "rt-home-upper", "rt-home-lower"}

    # Log a home bodyweight workout with weight = 0
    res = client.post(
        "/api/sessions",
        json={
            "date": date.today().isoformat(),
            "duration_minutes": 32,
            "routine_id": "rt-home-full",
            "routine_name": "Home Full Body (No Equipment)",
            "exercises": [
                {
                    "exercise_id": "ex-pushups",
                    "sets": [
                        {"weight": 0, "reps": 18, "rpe": 8.0, "completed": True},
                        {"weight": 0, "reps": 16, "rpe": 8.5, "completed": True},
                    ],
                },
                {
                    "exercise_id": "ex-bw-squat",
                    "sets": [{"weight": 0, "reps": 25, "completed": True}],
                },
            ],
        },
    )
    assert res.status_code == 201
    assert res.json()["session"]["working_sets"] == 3


def test_running_logger_and_prs(client: TestClient):
    initial = client.get("/api/runs")
    assert initial.status_code == 200
    body = initial.json()
    assert body["summary"]["total_runs"] == 6
    assert len(body["race_predictions"]) == 4
    assert len(body["shoes"]) >= 1

    # Log a new longest run (10.5 km in 52m 30s) -> Distance PR
    created = client.post(
        "/api/runs",
        json={
            "date": date.today().isoformat(),
            "run_type": "Long Run",
            "distance_km": 10.5,
            "duration_seconds": 3150,
            "elevation_m": 85,
            "avg_hr": 156,
            "perceived_effort": 7,
            "shoe": "Pegasus 41",
            "notes": "Smooth Sunday long run",
        },
    )
    assert created.status_code == 201
    cjson = created.json()
    assert cjson["run"]["pace_formatted"] == "5:00 /km"
    assert any(pr["pr_type"] == "Distance PR" for pr in cjson["prs"])

    csv_res = client.get("/api/runs/export-csv")
    assert csv_res.status_code == 200
    assert "date,run_type,distance_km" in csv_res.text

    del_res = client.delete(f"/api/runs/{cjson['run']['id']}")
    assert del_res.status_code == 204


def test_profile_setup_and_calculations(client: TestClient):
    initial = client.get("/api/profile")
    assert initial.status_code == 200
    assert initial.json()["is_configured"] is False

    res = client.put(
        "/api/profile",
        json={
            "name": "Aryan",
            "age": 22,
            "gender": "Male",
            "height_cm": 178,
            "starting_weight_kg": 72.0,
            "current_weight_kg": 73.5,
            "target_weight_kg": 78.0,
            "phase_goal": "Bulk",
            "experience_level": "Intermediate",
            "activity_status": "Moderately Active",
            "training_environment": "Hybrid",
            "primary_focus": "Strength & Hypertrophy",
            "weekly_workout_target": 5,
            "weekly_run_km_target": 12.0,
            "bio_notes": "Lean bulk phase",
        },
    )
    assert res.status_code == 200
    p = res.json()
    assert p["is_configured"] is True
    assert p["name"] == "Aryan"
    assert p["phase_goal"] == "Bulk"
    assert p["bmi"] == 23.2
    assert p["estimated_tdee_kcal"] is not None
    assert p["recommended_calories_kcal"] == p["estimated_tdee_kcal"] + 300
    assert p["weight_change_so_far_kg"] == 1.5
    assert p["weight_remaining_kg"] == 4.5
    assert p["weight_goal_progress_pct"] == 25

    ov = client.get("/api/overview").json()
    assert ov["profile"]["name"] == "Aryan"
    assert ov["profile"]["is_configured"] is True


def test_heatmap_uses_working_sets_not_volume(client: TestClient):
    today_str = date.today().isoformat()
    # Log 16 working sets with 0 kg external weight (Home Bodyweight)
    res = client.post(
        "/api/sessions",
        json={
            "date": today_str,
            "duration_minutes": 40,
            "routine_id": "rt-home-full",
            "routine_name": "Home Full Body",
            "exercises": [
                {
                    "exercise_id": "ex-pushups",
                    "sets": [{"weight": 0, "reps": 15, "completed": True} for _ in range(8)],
                },
                {
                    "exercise_id": "ex-bw-squat",
                    "sets": [{"weight": 0, "reps": 20, "completed": True} for _ in range(8)],
                },
            ],
        },
    )
    assert res.status_code == 201
    assert res.json()["session"]["total_volume_kg"] == 0.0
    assert res.json()["session"]["working_sets"] == 16

    ov = client.get("/api/overview").json()
    flat_days = [d for col in ov["heatmap_weeks"] for d in col]
    today_cell = next(d for d in flat_days if d["date"] == today_str)
    assert today_cell["working_sets"] >= 16
    assert today_cell["level"] == 3


def test_sample_friends_feed_kudos_and_privacy(client: TestClient):
    fr = client.get("/api/friends").json()
    accepted_unames = {f["username"] for f in fr["accepted"]}
    assert {"maya_runs", "kabir_lifts"}.issubset(accepted_unames)
    assert len(fr["incoming_requests"]) == 1
    assert fr["incoming_requests"][0]["username"] == "rohan_fit"

    # Privacy check: Maya hides bodyweight, Kabir shares bodyweight
    maya_prof = client.get("/api/friends/user-maya/profile").json()
    assert maya_prof["profile"]["current_weight_kg"] is None
    assert len(maya_prof["recent_runs"]) >= 2

    kabir_prof = client.get("/api/friends/user-kabir/profile").json()
    assert kabir_prof["profile"]["current_weight_kg"] == 80.5
    assert len(kabir_prof["recent_sessions"]) >= 2

    # View Rohan's profile BEFORE accepting his pending request
    rohan_preview = client.get("/api/friends/user-rohan/profile")
    assert rohan_preview.status_code == 200
    assert rohan_preview.json()["relationship"]["status"] == "pending_incoming"

    # Search athletes (respects privacy settings)
    sr = client.get("/api/friends/search?q=maya")
    assert sr.status_code == 200
    assert any(r["username"] == "maya_runs" for r in sr.json()["results"])

    # Accept Rohan's pending friend request
    req_id = fr["incoming_requests"][0]["friendship_id"]
    acc = client.post(f"/api/friends/{req_id}/respond", json={"action": "accept"})
    assert acc.status_code == 200
    assert acc.json()["status"] == "accepted"

    # Feed & kudos toggle
    feed = client.get("/api/feed").json()["items"]
    assert len(feed) > 0
    first_item = feed[0]
    k1 = client.post(
        "/api/feed/kudos",
        json={"target_type": first_item["item_type"], "target_id": first_item["id"]},
    ).json()
    assert k1["liked"] is True
    assert k1["kudos_count"] == 1


def test_email_registration_verification_and_friend_privacy(client: TestClient, monkeypatch):
    sent_codes: dict[str, str] = {}

    def fake_send_email(to_email: str, username: str, code: str, verify_url: str):
        sent_codes[to_email] = code
        return True, "smtp"

    import app.routers.auth as auth_router
    import app.database as database
    from app.models import PendingRegistration, User, UserProfile
    from sqlalchemy import select

    monkeypatch.setattr(auth_router, "send_verification_email", fake_send_email)

    # 1. Register new account (User A)
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "alice@example.com",
            "username": "alice_fit",
            "password": "securepassword1",
            "name": "Alice",
            "claim_local_data": False,
        },
    )
    assert reg.status_code == 201
    reg_body = reg.json()
    assert "dev_verification_code" not in reg_body
    assert "dev_verify_url" not in reg_body
    assert reg_body["sent_via_smtp"] is True

    # Confirm User and UserProfile are NOT saved until email is verified
    with database.SessionLocal() as db:
        assert db.scalar(select(User).where(User.email == "alice@example.com")) is None
        assert db.scalar(select(PendingRegistration).where(PendingRegistration.email == "alice@example.com")) is not None

    # Friend lookup must not see unverified pending registrations
    assert client.post("/api/friends/request", json={"identifier": "alice_fit"}).status_code == 404

    # Unverified login must fail with 403
    unverified_login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "securepassword1"},
    )
    assert unverified_login.status_code == 403

    # Verify email with 6-digit code sent to email
    code = sent_codes["alice@example.com"]
    ver = client.post(
        "/api/auth/verify-email",
        json={"email": "alice@example.com", "code": code},
    )
    assert ver.status_code == 200
    alice_code = ver.json()["friend_code"]
    assert ver.json()["email_verified"] is True

    with database.SessionLocal() as db:
        created_u = db.scalar(select(User).where(User.email == "alice@example.com"))
        assert created_u is not None
        assert db.get(UserProfile, created_u.id) is not None
        assert db.scalar(select(PendingRegistration).where(PendingRegistration.email == "alice@example.com")) is None

    # Alice has isolated empty workouts
    assert client.get("/api/overview").json()["stats"]["total_sessions"] == 0

    # Alice disables workout sharing and search discoverability
    client.put(
        "/api/profile",
        json={
            "name": "Alice",
            "phase_goal": "Cut",
            "share_workouts_with_friends": False,
            "share_runs_with_friends": True,
            "share_prs_with_friends": False,
            "share_bodyweight": False,
            "share_calories": False,
            "discoverable_by_search": False,
        },
    )
    client.post(
        "/api/sessions",
        json={
            "date": date.today().isoformat(),
            "duration_minutes": 30,
            "routine_name": "Secret Workout",
            "exercises": [{"exercise_id": "ex-pushups", "sets": [{"weight": 0, "reps": 15}]}],
        },
    )
    alice_id = client.get("/api/auth/me").json()["user"]["id"]

    # 2. Register Bob and verify
    client.post("/api/auth/logout")
    reg_b = client.post(
        "/api/auth/register",
        json={
            "email": "bob@example.com",
            "username": "bob_runner",
            "password": "securepassword2",
            "name": "Bob",
            "claim_local_data": False,
        },
    )
    assert "dev_verification_code" not in reg_b.json()
    bob_code = sent_codes["bob@example.com"]
    client.post("/api/auth/verify-email", json={"email": "bob@example.com", "code": bob_code})

    # Bob cannot find Alice by username in search or view her profile directly because discoverable_by_search=False
    assert client.get("/api/friends/search?q=alice_fit").json()["results"] == []
    assert client.get(f"/api/friends/{alice_id}/profile").status_code == 403
    by_name = client.post("/api/friends/request", json={"identifier": "alice_fit"})
    assert by_name.status_code == 404

    # Bob CAN search/add using Alice's Friend Code
    code_search = client.get(f"/api/friends/search?q={alice_code}").json()["results"]
    assert len(code_search) == 1
    by_code = client.post("/api/friends/request", json={"identifier": alice_code})
    assert by_code.status_code == 201
    fr_id = by_code.json()["friendship_id"]

    # Alice can preview Bob's profile before accepting (Bob is discoverable, sees Bob's public settings)
    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "alice@example.com", "password": "securepassword1"})
    bob_id = client.get(f"/api/friends/search?q=bob_runner").json()["results"][0]["user_id"]
    bob_preview = client.get(f"/api/friends/{bob_id}/profile")
    assert bob_preview.status_code == 200
    assert bob_preview.json()["relationship"]["status"] == "pending_incoming"
    client.post(f"/api/friends/{fr_id}/respond", json={"action": "accept"})

    # Bob logs in and inspects Alice -> workouts are hidden!
    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "bob@example.com", "password": "securepassword2"})
    alice_pub = client.get(f"/api/friends/{alice_id}/profile").json()
    assert alice_pub["stats"]["total_sessions"] is None
    assert alice_pub["recent_sessions"] == []
    feed = client.get("/api/feed").json()["items"]
    assert not any(i["user_id"] == alice_id and i["item_type"] == "session" for i in feed)


def test_render_database_url_normalization_and_resend_email(monkeypatch):
    from app.database import normalize_database_url
    from app.services import auth_service

    assert (
        normalize_database_url("postgres://user:pass@host:5432/fitflex")
        == "postgresql+psycopg://user:pass@host:5432/fitflex"
    )
    assert (
        normalize_database_url("postgresql://user:pass@host:5432/fitflex")
        == "postgresql+psycopg://user:pass@host:5432/fitflex"
    )
    assert (
        normalize_database_url("sqlite:////var/data/ironlog.db")
        == "sqlite:////var/data/ironlog.db"
    )

    captured: dict = {}

    class DummyResp:
        status_code = 200
        text = '{"id": "email_123"}'

    def fake_post(url, headers=None, json=None, timeout=None):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        return DummyResp()

    monkeypatch.setenv("RESEND_API_KEY", "re_test_key")
    monkeypatch.setenv("RESEND_FROM", "Fit&Flex <noreply@example.com>")
    monkeypatch.setattr(auth_service.httpx, "post", fake_post)

    assert auth_service.is_email_delivery_configured() is True
    sent, mode = auth_service.send_verification_email(
        "runner@example.com", "runner", "123456", "https://fitandflex.onrender.com/api/auth/verify?token=abc"
    )
    assert sent is True
    assert mode == "resend"
    assert captured["url"] == "https://api.resend.com/emails"
    assert captured["json"]["to"] == ["runner@example.com"]
    assert "123456" in captured["json"]["text"]
