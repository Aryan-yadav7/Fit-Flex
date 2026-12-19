from __future__ import annotations

from sqlalchemy import Engine, text


def ensure_sqlite_schema(engine: Engine) -> None:
    if not str(engine.url).startswith("sqlite"):
        return

    with engine.begin() as conn:
        # 1. Ensure default local user row exists before adding FKs/default user_id data
        has_users = conn.execute(
            text("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        ).fetchone()
        if has_users:
            existing_default = conn.execute(
                text("SELECT id FROM users WHERE id = 'user-default'")
            ).fetchone()
            if not existing_default:
                conn.execute(
                    text(
                        """
                        INSERT INTO users (id, email, username, friend_code, password_hash, email_verified, is_demo, is_local_default, created_at)
                        VALUES ('user-default', 'athlete@local.ironlog', 'athlete', 'IRON-1000', NULL, 1, 0, 1, datetime('now'))
                        """
                    )
                )

        # 2. exercises.user_id
        ex_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(exercises)")).fetchall()}
        if ex_cols and "user_id" not in ex_cols:
            conn.execute(text("ALTER TABLE exercises ADD COLUMN user_id VARCHAR(64)"))

        # 3. routines.category & routines.user_id
        rt_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(routines)")).fetchall()}
        if rt_cols:
            if "category" not in rt_cols:
                conn.execute(
                    text("ALTER TABLE routines ADD COLUMN category VARCHAR(20) NOT NULL DEFAULT 'Gym'")
                )
            if "user_id" not in rt_cols:
                conn.execute(
                    text("ALTER TABLE routines ADD COLUMN user_id VARCHAR(64) NOT NULL DEFAULT 'user-default'")
                )

        # 4. workout_sessions.user_id
        ws_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(workout_sessions)")).fetchall()}
        if ws_cols and "user_id" not in ws_cols:
            conn.execute(
                text("ALTER TABLE workout_sessions ADD COLUMN user_id VARCHAR(64) NOT NULL DEFAULT 'user-default'")
            )

        # 5. run_sessions.user_id
        rs_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(run_sessions)")).fetchall()}
        if rs_cols and "user_id" not in rs_cols:
            conn.execute(
                text("ALTER TABLE run_sessions ADD COLUMN user_id VARCHAR(64) NOT NULL DEFAULT 'user-default'")
            )

        # 6. bodyweight_entries: rebuild table if migrating from single-user UNIQUE(date)
        bw_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(bodyweight_entries)")).fetchall()}
        if bw_cols and "user_id" not in bw_cols:
            conn.execute(
                text(
                    """
                    CREATE TABLE bodyweight_entries_new (
                        id VARCHAR(64) PRIMARY KEY,
                        user_id VARCHAR(64) NOT NULL DEFAULT 'user-default',
                        date VARCHAR(10) NOT NULL,
                        weight_kg FLOAT NOT NULL,
                        note VARCHAR(200),
                        CONSTRAINT uq_bw_user_date UNIQUE (user_id, date)
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    INSERT INTO bodyweight_entries_new (id, user_id, date, weight_kg, note)
                    SELECT id, 'user-default', date, weight_kg, note FROM bodyweight_entries
                    """
                )
            )
            conn.execute(text("DROP TABLE bodyweight_entries"))
            conn.execute(text("ALTER TABLE bodyweight_entries_new RENAME TO bodyweight_entries"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_bw_user ON bodyweight_entries (user_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_bw_date ON bodyweight_entries (date)"))

        # 7. user_profile: privacy flags + rename 'default' -> 'user-default'
        pf_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(user_profile)")).fetchall()}
        if pf_cols:
            privacy_defaults = [
                ("share_workouts_with_friends", "1"),
                ("share_runs_with_friends", "1"),
                ("share_prs_with_friends", "1"),
                ("share_bodyweight", "0"),
                ("share_calories", "0"),
                ("discoverable_by_search", "1"),
            ]
            for col_name, default_val in privacy_defaults:
                if col_name not in pf_cols:
                    conn.execute(
                        text(
                            f"ALTER TABLE user_profile ADD COLUMN {col_name} BOOLEAN NOT NULL DEFAULT {default_val}"
                        )
                    )
            old_row = conn.execute(text("SELECT id FROM user_profile WHERE id = 'default'")).fetchone()
            new_row = conn.execute(text("SELECT id FROM user_profile WHERE id = 'user-default'")).fetchone()
            if old_row and not new_row:
                conn.execute(text("UPDATE user_profile SET id = 'user-default' WHERE id = 'default'"))
