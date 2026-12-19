# Fit&Flex — Personal Fitness & Training Tracker

A full-stack personal workout & running tracker separated into **`backend/`** (**FastAPI + SQLAlchemy + SQLite/PostgreSQL**) and **`frontend/`** (**React + Vite**), featuring an understated editorial UI (light & dark themes) and mobile-friendly navigation.

## Project Structure

```text
├── backend/                # FastAPI API, SQLAlchemy models, analytics & pytest suite
│   ├── app/
│   │   ├── main.py         # FastAPI app, CORS, and built SPA static serving
│   │   ├── database.py     # SQLite (local) / PostgreSQL (cloud) engine setup
│   │   ├── models.py       # Users, Profiles, Workouts, Runs, Friends, Kudos
│   │   ├── schemas.py
│   │   ├── routers/        # /api/* endpoints
│   │   └── services/       # Analytics, PR detection, TDEE/macros, auth & email
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/               # React + Vite SPA
│   ├── src/
│   │   ├── api/            # Fetch client & formatters
│   │   ├── components/     # Charts, Auth, Profile Setup & Session Inspector modals
│   │   └── views/          # Profile, Train (Workout/Run/Plates), Progress, Friends, Library
│   ├── package.json
│   └── vite.config.js      # Dev proxy -> http://127.0.0.1:8000
└── render.yaml             # Render Blueprint deployment config
```

## Features

- **Profile & Overview**:
  - Personal athlete profile setup (age, height, BMI, **Bulk/Cut/Maintain/Recomp** phase, activity status, estimated TDEE/calorie/protein targets, weekly workout & run goals).
  - Clean sub-views (`Summary` | `Volume & Body` | `PRs & History`) with a **16-Week Set-Based Consistency Heatmap**, **Weekly Muscle Volume** bars, **8-Week Tonnage Chart**, **PR Milestones**, and **Bodyweight Log** (with 7-day moving average).
- **Train (Workout + Running + Plate Calc)**:
  - **Workout Logger**: Start from **Gym** or **Home / Bodyweight** routines (auto-fills previous sets/cues), **Swap** exercises inline if equipment is busy, rest timer with sound chime, `±2.5 kg` nudges, inline barbell plate visualizer, and **Post-Workout PR Summary**.
  - **Running Log**: Log runs with live pace preview, 8-week mileage chart, **Riegel Race Time Predictor** (`5K`–`Marathon`), shoe mileage tracker, and CSV export.
  - **Barbell Plate Calculator**: Metric plate discs (`25–1.25 kg`) per side for Olympic, Women's, or EZ-curl bars.
- **Progress & Compare**:
  - Exercise-isolated charts (`Max Weight`, `Est. 1RM`, `Session Volume`, `Relative ×BW`), plateau alerts, and side-by-side session set diffs.
- **Friends & Privacy**:
  - Email + password registration (`PBKDF2-HMAC-SHA256`) with 6-digit email verification (Resend HTTP API or SMTP).
  - Activity feed with kudos, friend requests with profile preview before accepting, privacy-aware athlete search, and 3-mode weekly leaderboards (**Workouts**, **Running**, **Combined**).

---

## Run Locally

### Prerequisites
- [Python](https://www.python.org/) 3.11+
- [Node.js](https://nodejs.org/) 18+

### 1. Backend (`backend/`)
```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload
```
Backend runs at `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend (`frontend/`)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** (Vite proxies `/api` requests automatically to the FastAPI backend).

### 3. Production Preview (Single Server)
```bash
cd frontend
npm run build
cd ../backend
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
FastAPI automatically serves `frontend/dist` at `http://127.0.0.1:8000`.

### Run Backend Tests
```bash
pytest backend
```

---

## Deploy on Render

This repository includes a [`render.yaml`](render.yaml) Blueprint that builds the React frontend and serves both frontend and backend from FastAPI.

1. Push your repo to GitHub (`.env` and `ironlog.db` are excluded in `.gitignore`).
2. In **Render Dashboard → New → Blueprint**, connect your repository (or configure manually):
   - **Build Command**: `cd frontend && npm ci && npm run build && cd ../backend && pip install -r requirements.txt`
   - **Start Command**: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"`
   - **Health Check Path**: `/health`
3. **Database Persistence**:
   - **Free Tier (PostgreSQL)**: Set `DATABASE_URL` to a Render Postgres, [Neon](https://neon.tech), or [Supabase](https://supabase.com) URL.
   - **Starter+ Plan (SQLite Disk)**: Attach a Render Persistent Disk at `/var/data` and set `IRONLOG_DB_URL=sqlite:////var/data/ironlog.db`.
4. **Email Verification**:
   - **Free Web Service**: Render blocks outbound SMTP ports (`25`, `465`, `587`). Set `RESEND_API_KEY` (and optionally `RESEND_FROM`) from [Resend](https://resend.com) to send verification emails over HTTPS.
   - **Paid Web Service**: You can use `RESEND_API_KEY` or Gmail SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`).
