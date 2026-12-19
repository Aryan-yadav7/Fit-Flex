from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import PendingRegistration, User, UserProfile
from app.schemas import (
    LoginRequest,
    RegisterRequest,
    ResendVerificationRequest,
    UserAccountOut,
    VerifyEmailRequest,
)
from app.seed import seed_user_routines
from app.services.auth_service import (
    DEFAULT_LOCAL_USER_ID,
    SESSION_COOKIE_NAME,
    create_session_token,
    generate_friend_code,
    generate_verification_bundle,
    get_current_user,
    hash_password,
    is_email_delivery_configured,
    send_verification_email,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _to_account_out(db: Session, u: User) -> UserAccountOut:
    prof = db.get(UserProfile, u.id)
    display = prof.name if (prof and prof.is_configured) else u.username
    return UserAccountOut(
        id=u.id,
        email=u.email,
        username=u.username,
        friend_code=u.friend_code,
        email_verified=u.email_verified,
        is_demo=u.is_demo,
        is_local_default=u.is_local_default,
        display_name=display,
    )


def _activate_pending_user(db: Session, pending: PendingRegistration) -> User:
    default_user = db.get(User, DEFAULT_LOCAL_USER_ID)
    claiming = bool(
        pending.claim_local_data and default_user and default_user.is_local_default
    )

    existing_email = db.scalar(select(User).where(User.email == pending.email))
    if existing_email and not (claiming and existing_email.id == DEFAULT_LOCAL_USER_ID):
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    existing_uname = db.scalar(select(User).where(User.username == pending.username))
    if existing_uname and not (claiming and existing_uname.id == DEFAULT_LOCAL_USER_ID):
        raise HTTPException(status_code=400, detail="This username is already taken.")

    if claiming and default_user is not None:
        user = default_user
        user.email = pending.email
        user.username = pending.username
        user.password_hash = pending.password_hash
        user.email_verified = True
        user.verification_code = None
        user.verification_token = None
        user.verification_expires_at = None
        user.is_local_default = False
        prof = db.get(UserProfile, user.id)
        if prof and pending.display_name:
            prof.name = pending.display_name
            prof.is_configured = True
    else:
        uid = f"user-{uuid.uuid4().hex[:8]}"
        user = User(
            id=uid,
            email=pending.email,
            username=pending.username,
            friend_code=generate_friend_code(db),
            password_hash=pending.password_hash,
            email_verified=True,
            is_demo=False,
            is_local_default=False,
        )
        db.add(user)
        db.flush()
        db.add(
            UserProfile(
                id=uid,
                name=pending.display_name or pending.username,
                is_configured=bool(pending.display_name),
            )
        )
        seed_user_routines(db, user_id=uid)

    db.delete(pending)
    db.commit()
    db.refresh(user)
    return user


def _resolve_base_url(request: Request) -> str:
    override = os.environ.get("APP_BASE_URL", "").strip().rstrip("/")
    if override:
        return override
    return str(request.base_url).rstrip("/")


def _set_session_cookie(response: Response, request: Request, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=(request.url.scheme == "https"),
        max_age=30 * 24 * 3600,
    )


@router.get("/me")
def auth_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    smtp_configured = is_email_delivery_configured()
    default_user = db.get(User, DEFAULT_LOCAL_USER_ID)
    can_claim = bool(default_user and default_user.is_local_default)
    return {
        "user": _to_account_out(db, current_user).model_dump(),
        "smtp_configured": smtp_configured,
        "can_claim_local": can_claim,
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    email = payload.email.strip().lower()
    username = payload.username.strip().lower()

    default_user = db.get(User, DEFAULT_LOCAL_USER_ID)
    claiming = bool(
        payload.claim_local_data and default_user and default_user.is_local_default
    )

    existing_email = db.scalar(select(User).where(User.email == email))
    if existing_email and not (claiming and existing_email.id == DEFAULT_LOCAL_USER_ID):
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    existing_uname = db.scalar(select(User).where(User.username == username))
    if existing_uname and not (claiming and existing_uname.id == DEFAULT_LOCAL_USER_ID):
        raise HTTPException(status_code=400, detail="This username is already taken.")

    other_pending_uname = db.scalar(
        select(PendingRegistration).where(
            PendingRegistration.username == username,
            PendingRegistration.email != email,
        )
    )
    if other_pending_uname:
        raise HTTPException(status_code=400, detail="This username is already reserved by a pending signup.")

    code, token, expires_at = generate_verification_bundle()
    pw_hash = hash_password(payload.password)
    display_name = payload.name.strip() if payload.name and payload.name.strip() else None

    # Store only in pending_registrations; User & UserProfile are NOT created until verified
    pending = db.scalar(
        select(PendingRegistration).where(PendingRegistration.email == email)
    )
    if pending is None:
        pending = PendingRegistration(
            id=f"pend-{uuid.uuid4().hex[:8]}",
            email=email,
            username=username,
            display_name=display_name,
            password_hash=pw_hash,
            claim_local_data=claiming,
            verification_code=code,
            verification_token=token,
            verification_expires_at=expires_at,
        )
        db.add(pending)
    else:
        pending.username = username
        pending.display_name = display_name
        pending.password_hash = pw_hash
        pending.claim_local_data = claiming
        pending.verification_code = code
        pending.verification_token = token
        pending.verification_expires_at = expires_at

    db.flush()

    base_url = _resolve_base_url(request)
    verify_url = f"{base_url}/api/auth/verify?token={token}"
    try:
        sent_smtp, mode = send_verification_email(email, username, code, verify_url)
    except Exception:
        db.rollback()
        raise

    db.commit()

    return {
        "status": "verification_required",
        "email": email,
        "username": username,
        "sent_via_smtp": sent_smtp,
        "delivery_mode": mode,
    }


@router.post("/verify-email", response_model=UserAccountOut)
def verify_email_code(
    payload: VerifyEmailRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> UserAccountOut:
    email = payload.email.strip().lower()
    pending = db.scalar(
        select(PendingRegistration).where(PendingRegistration.email == email)
    )
    if not pending:
        existing_user = db.scalar(select(User).where(User.email == email))
        if existing_user and existing_user.email_verified:
            raise HTTPException(status_code=400, detail="Email is already verified. Please sign in.")
        raise HTTPException(status_code=404, detail="No pending registration found for this email.")

    if pending.verification_code != payload.code.strip():
        raise HTTPException(status_code=400, detail="Invalid verification code.")

    exp = datetime.fromisoformat(pending.verification_expires_at)
    if datetime.now(timezone.utc) > exp:
        raise HTTPException(status_code=400, detail="Verification code expired. Request a new code.")

    user = _activate_pending_user(db, pending)

    session_tok = create_session_token(user.id)
    _set_session_cookie(response, request, session_tok)
    return _to_account_out(db, user)


@router.get("/verify")
def verify_email_link(
    request: Request,
    token: str = Query(..., min_length=8),
    db: Session = Depends(get_db),
) -> RedirectResponse:
    pending = db.scalar(
        select(PendingRegistration).where(PendingRegistration.verification_token == token)
    )
    if not pending:
        raise HTTPException(status_code=400, detail="Invalid or expired verification link.")

    exp = datetime.fromisoformat(pending.verification_expires_at)
    if datetime.now(timezone.utc) > exp:
        raise HTTPException(status_code=400, detail="Verification link expired.")

    user = _activate_pending_user(db, pending)

    redirect = RedirectResponse(url="/?verified=1", status_code=302)
    session_tok = create_session_token(user.id)
    _set_session_cookie(redirect, request, session_tok)
    return redirect


@router.post("/resend-verification")
def resend_verification(
    payload: ResendVerificationRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    email = payload.email.strip().lower()
    pending = db.scalar(
        select(PendingRegistration).where(PendingRegistration.email == email)
    )
    if not pending:
        existing_user = db.scalar(select(User).where(User.email == email))
        if existing_user and existing_user.email_verified:
            return {"status": "already_verified", "sent_via_smtp": False}
        raise HTTPException(status_code=404, detail="No pending registration found for this email.")

    code, token, expires_at = generate_verification_bundle()
    pending.verification_code = code
    pending.verification_token = token
    pending.verification_expires_at = expires_at
    db.commit()

    base_url = _resolve_base_url(request)
    verify_url = f"{base_url}/api/auth/verify?token={token}"
    sent_smtp, mode = send_verification_email(email, pending.username, code, verify_url)

    return {
        "status": "sent",
        "sent_via_smtp": sent_smtp,
        "delivery_mode": mode,
    }


@router.post("/login", response_model=UserAccountOut)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> UserAccountOut:
    ident = payload.email.strip().lower().lstrip("@")
    user = db.scalar(
        select(User).where(or_(User.email == ident, User.username == ident))
    )
    if not user:
        pending = db.scalar(
            select(PendingRegistration).where(
                or_(PendingRegistration.email == ident, PendingRegistration.username == ident)
            )
        )
        if pending and verify_password(payload.password, pending.password_hash):
            raise HTTPException(
                status_code=403,
                detail="Email not verified yet. Enter the 6-digit code sent to your email.",
            )
        raise HTTPException(status_code=401, detail="Invalid email/username or password.")

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/username or password.")
    if not user.email_verified:
        raise HTTPException(
            status_code=403,
            detail="Email not verified yet. Enter the 6-digit code sent to your email.",
        )

    token = create_session_token(user.id)
    _set_session_cookie(response, request, token)
    return _to_account_out(db, user)


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie(key=SESSION_COOKIE_NAME)
    return {"status": "ok"}
