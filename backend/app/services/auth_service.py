from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Optional

import httpx
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import BASE_DIR, get_db
from app.models import User

SESSION_COOKIE_NAME = "ironlog_session"
DEFAULT_LOCAL_USER_ID = "user-default"


def _secret_key() -> bytes:
    raw = os.environ.get("IRONLOG_SECRET_KEY", "ironlog-dev-local-secret-change-in-prod")
    return raw.encode("utf-8")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256$120000${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash:
        return False
    try:
        algo, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iters = int(iter_str)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iters)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def create_session_token(user_id: str, ttl_days: int = 30) -> str:
    payload = {
        "uid": user_id,
        "exp": int((datetime.now(timezone.utc) + timedelta(days=ttl_days)).timestamp()),
    }
    b64 = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("ascii")
    sig = hmac.new(_secret_key(), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def decode_session_token(token: str) -> Optional[str]:
    if not token or "." not in token:
        return None
    try:
        b64, sig = token.split(".", 1)
        expected = hmac.new(_secret_key(), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(b64.encode("ascii")).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
            return None
        return payload.get("uid")
    except Exception:
        return None


def generate_friend_code(db: Session) -> str:
    for _ in range(20):
        code = f"IRON-{secrets.randbelow(9000) + 1000}"
        if db.scalar(select(User.id).where(User.friend_code == code)) is None:
            return code
    return f"IRON-{secrets.token_hex(3).upper()}"


def generate_verification_bundle() -> tuple[str, str, str]:
    code = f"{secrets.randbelow(900000) + 100000}"
    token = secrets.token_urlsafe(24)
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
    return code, token, expires_at


def is_email_delivery_configured() -> bool:
    return bool(
        os.environ.get("RESEND_API_KEY", "").strip()
        or os.environ.get("SMTP_HOST", "").strip()
    )


def send_verification_email(
    to_email: str,
    username: str,
    code: str,
    verify_url: str,
) -> tuple[bool, str]:
    """
    Sends a verification email via Resend HTTP API (when RESEND_API_KEY is set)
    or SMTP (when SMTP_HOST is configured).
    Returns (sent, delivery_mode). Never exposes codes to the API response.
    """
    if "PYTEST_CURRENT_TEST" not in os.environ:
        for env_path in (Path(BASE_DIR) / ".env", Path(BASE_DIR).parent / ".env"):
            if env_path.exists():
                load_dotenv(dotenv_path=env_path, override=True)
                break

    text_body = (
        f"Hi @{username},\n\n"
        f"Your Fit&Flex email verification code is: {code}\n\n"
        f"Or verify by opening this link:\n{verify_url}\n\n"
        f"This code expires in 30 minutes.\n"
    )

    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    if resend_key:
        resend_from = (
            os.environ.get("RESEND_FROM", "").strip()
            or os.environ.get("SMTP_FROM", "").strip()
            or "Fit&Flex <onboarding@resend.dev>"
        )
        try:
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": resend_from,
                    "to": [to_email],
                    "subject": "Verify your Fit&Flex email address",
                    "text": text_body,
                },
                timeout=12.0,
            )
            if resp.status_code >= 400:
                detail_msg = resp.text[:200]
                raise HTTPException(
                    status_code=502,
                    detail=f"Resend API rejected email ({resp.status_code}): {detail_msg}",
                )
            return True, "resend"
        except HTTPException:
            raise
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Failed to reach Resend email API ({type(exc).__name__}).",
            ) from exc

    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    if not smtp_host:
        return False, "smtp_not_configured"

    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip().strip('"').strip("'")
    if smtp_host == "smtp.gmail.com":
        smtp_pass = smtp_pass.replace(" ", "")
    smtp_from = os.environ.get("SMTP_FROM", smtp_user or "noreply@ironlog.local")

    msg = EmailMessage()
    msg["Subject"] = "Verify your Fit&Flex email address"
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.set_content(text_body)

    tls_ctx = ssl.create_default_context()
    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=12, context=tls_ctx) as server:
                try:
                    if smtp_user and smtp_pass:
                        server.login(smtp_user, smtp_pass)
                except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected) as exc:
                    raise HTTPException(
                        status_code=502,
                        detail=(
                            f"Gmail/SMTP rejected login for {smtp_user} (535). "
                            "Make sure SMTP_USER matches the exact Gmail account where the App Password was generated."
                        ),
                    ) from exc
                server.send_message(msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=12) as server:
                server.ehlo()
                server.starttls(context=tls_ctx)
                server.ehlo()
                try:
                    if smtp_user and smtp_pass:
                        server.login(smtp_user, smtp_pass)
                except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected) as exc:
                    raise HTTPException(
                        status_code=502,
                        detail=(
                            f"Gmail/SMTP rejected login for {smtp_user} (535). "
                            "Make sure SMTP_USER matches the exact Gmail account where the App Password was generated."
                        ),
                    ) from exc
                server.send_message(msg)
    except HTTPException:
        raise
    except (smtplib.SMTPException, OSError) as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to send verification email ({type(exc).__name__}). Check SMTP_HOST/SMTP_PORT/SMTP_PASSWORD in .env.",
        ) from exc

    return True, "smtp"


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        uid = decode_session_token(token)
        if uid:
            user = db.get(User, uid)
            if user:
                return user

    fallback = db.get(User, DEFAULT_LOCAL_USER_ID)
    if fallback:
        return fallback

    first = db.scalar(select(User).order_by(User.created_at.asc()))
    if first:
        return first

    # Safety fallback if called outside lifespan
    u = User(
        id=DEFAULT_LOCAL_USER_ID,
        email="athlete@local.ironlog",
        username="athlete",
        friend_code="IRON-1000",
        email_verified=True,
        is_local_default=True,
    )
    db.add(u)
    db.commit()
    return u
