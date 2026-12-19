# Fit&Flex — Personal Fitness & Training Tracker (FastAPI)

A local-first personal workout logger rewritten in **FastAPI + SQLite**, featuring an understated editorial UI (light & dark themes), exercise-isolated progress graphing, side-by-side session comparison, plateau detection, hypertrophy volume targets, and a barbell plate calculator.

## Features

- **Profile & Overview**:
  - Personal athlete profile setup (age, height, BMI, **Bulk/Cut/Maintain/Recomp** phase, activity status, estimated TDEE/calorie/protein targets, weekly workout & run goals).
  - Weekly/monthly consistency metrics, active week streak, and a **16-Week Set-Based Consistency Heatmap**.
  - **Weekly Muscle Group Volume** compared against recommended hypertrophy set ranges (`Under`, `Optimal`, `High`) and week-over-week deltas.
  - **8-Week Training Load** tonnage bar chart and chronological **PR Trophy Timeline**.
  - **Bodyweight Log** with daily weigh-ins and a **7-day moving average** trendline.
  - Clickable **Recent Sessions** inspector modal.
- **Workout Session Logger**:
  - Start from saved **Gym** or **Home / Bodyweight** routines (auto-fills your previous weights, reps, RPE, and setup cues) or an empty session.
  - Inline **Swap** button on every exercise card to switch to a same-muscle alternate if equipment is busy.
  - Inline `±2.5 kg` nudges, Warmup (`W`) toggle, optional **RPE** (`7–10`), **Rest Timer** (`60s`–`180s`) with gentle Web Audio chime, and inline **Barbell Plate Calculator**.
  - **Post-Workout Summary** modal with automatic **Weight PR**, **Est. 1RM PR**, and **Volume PR** detection.
- **Running Log**:
  - Log runs with run type (`Easy`, `Tempo`, `Intervals`, `Long Run`, `Recovery`, `Race`), distance, duration, live pace preview (`M:SS /km`), elevation, average HR, RPE, and shoe tracking.
  - Automatic **Distance PR**, **Pace PR**, and **5K+ Pace PR** detection, **8-week mileage chart**, **Riegel Race Time Predictor** (`5K`–`Marathon`), **Shoe Mileage**, and CSV export.
- **Friends & Accounts (Email + Password + Verification)**:
  - Register with email, `@username`, and password (`PBKDF2-HMAC-SHA256`), with 6-digit email verification (uses SMTP when `SMTP_HOST` is set, or dev-mode verification code locally).
  - Add friends by `@username`, email, or private Friend Code (`IRON-XXXX`), preview/accept/decline friend requests, search and inspect privacy-filtered profiles, cheer activities with kudos, and compare weekly rankings on **Workouts**, **Running**, and **Combined** leaderboards.
  - Granular **Privacy Controls** in Profile Setup (hide workouts, runs, PRs, bodyweight, calories, or search discoverability from friends).
- **Exercise Progress & Compare**:
  - Isolate any exercise to view its **Over-Time Graph** (`Max Weight`, `Est. 1RM`, `Volume`, `Relative Strength ×BW`) with timeframe filters (`1M`, `3M`, `6M`, `ALL`) and PR markers.
  - **Plateau & Progression Alert** over the last 3 sessions.
  - **Side-by-Side Session Comparison** with set-by-set weight, rep, and RPE diffs.
- **Routines, Exercise Library & Backup**:
  - Manage custom exercises, editable form/setup cues, and reusable routines.
  - Persistent SQLite database (`ironlog.db`) with **JSON backup export/import** and **spreadsheet-ready CSV export**.
  - Interactive Swagger API documentation at `/docs`.

---

## Run Locally from GitHub

### Prerequisites
- [Python](https://www.python.org/) 3.11+ (tested on Python 3.14)

### Steps

1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd <repo-folder>
   ```

2. **Create and activate a virtual environment (recommended)**
   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS / Linux:
   source .venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the FastAPI server**
   ```bash
   python -m uvicorn app.main:app --reload
   ```

5. **Open the app**
   - Web UI: `http://127.0.0.1:8000`
   - Interactive API Docs: `http://127.0.0.1:8000/docs`

---

### Other Useful Commands

- **Access from your phone on the same Wi-Fi**:
  ```bash
  python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
  ```
  Then open `http://<your-computer-local-ip>:8000` on your phone's browser.

- **Run the test suite**:
  ```bash
  python -m pytest -v
  ```

---

## Deploy on Render

This repository includes a [`render.yaml`](render.yaml) Blueprint ready for Render.

### 1. Push your repo to GitHub
Make sure `.env` and `ironlog.db` are **not** committed (both are already listed in `.gitignore`).

### 2. Create the Web Service on Render
- Go to **Render Dashboard → New → Blueprint** (or **New → Web Service**) and connect your GitHub repository.
- If creating manually instead of via Blueprint:
  - **Runtime**: Python 3 (`PYTHON_VERSION=3.12.8`)
  - **Build Command**: `pip install -r requirements.txt`
  - **Start Command**:
    ```bash
    uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"
    ```
  - **Health Check Path**: `/health`

### 3. Configure Persistent Storage (Required so data survives redeploys)
Render's free web service filesystem resets on redeploy/restart. Choose either option:
- **Free Tier (PostgreSQL)**: Create a free PostgreSQL database (Render Postgres, [Neon](https://neon.tech), or [Supabase](https://supabase.com)) and set `DATABASE_URL` in Render's **Environment** tab. (`postgres://` and `postgresql://` URLs are automatically configured for `psycopg`.)
- **Starter+ Plan (SQLite Disk)**: Attach a Render Persistent Disk mounted at `/var/data` and set `IRONLOG_DB_URL=sqlite:////var/data/ironlog.db`.

### 4. Set Environment Variables on Render
- `IRONLOG_SECRET_KEY`: Random secret string (auto-generated if using `render.yaml`).
- **Email Verification**:
  - **Free Web Service**: Render blocks outbound SMTP ports (`25`, `465`, `587`). Set `RESEND_API_KEY` (and optionally `RESEND_FROM`) from [Resend](https://resend.com) to send verification emails over HTTPS.
  - **Paid Web Service**: You can use either `RESEND_API_KEY` or Gmail SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`).
