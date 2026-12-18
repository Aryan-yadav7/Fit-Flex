from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityKudos, Friendship, User, UserProfile
from app.schemas import FriendRequestIn, FriendRespondIn, KudosIn
from app.services.analytics import (
    build_friend_card_summary,
    compute_friend_profile,
    compute_friends_feed,
)
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api", tags=["Friends & Social"])


@router.get("/friends")
def list_friends(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    rows = db.scalars(
        select(Friendship).where(
            or_(
                Friendship.requester_id == current_user.id,
                Friendship.addressee_id == current_user.id,
            )
        )
    ).all()

    accepted = []
    incoming = []
    outgoing = []

    for f in rows:
        other_id = f.addressee_id if f.requester_id == current_user.id else f.requester_id
        other_user = db.get(User, other_id)
        if not other_user:
            continue
        other_prof = db.get(UserProfile, other_id)
        display_name = (
            other_prof.name
            if (other_prof and other_prof.is_configured)
            else other_user.username
        )

        if f.status == "accepted":
            accepted.append(build_friend_card_summary(db, other_user, f.id))
        elif f.status == "pending":
            entry = {
                "friendship_id": f.id,
                "user_id": other_user.id,
                "username": other_user.username,
                "display_name": display_name,
                "friend_code": other_user.friend_code,
                "phase_goal": other_prof.phase_goal if other_prof else "Maintain",
                "created_at": f.created_at,
            }
            if f.addressee_id == current_user.id:
                incoming.append(entry)
            else:
                outgoing.append(entry)

    my_prof = db.get(UserProfile, current_user.id)
    return {
        "my_account": {
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
            "friend_code": current_user.friend_code,
            "display_name": (
                my_prof.name if (my_prof and my_prof.is_configured) else current_user.username
            ),
            "email_verified": current_user.email_verified,
            "is_local_default": current_user.is_local_default,
        },
        "accepted": accepted,
        "incoming_requests": incoming,
        "outgoing_requests": outgoing,
    }


@router.post("/friends/request", status_code=status.HTTP_201_CREATED)
def send_friend_request(
    payload: FriendRequestIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    raw = payload.identifier.strip()
    upper_code = raw.upper()
    lower_ident = raw.lower().lstrip("@")

    # 1. Exact friend code lookup works even when discoverable_by_search is False
    target = db.scalar(select(User).where(User.friend_code == upper_code))
    matched_by_code = target is not None

    if not target:
        candidate = db.scalar(
            select(User).where(or_(User.username == lower_ident, User.email == lower_ident))
        )
        if candidate:
            prof = db.get(UserProfile, candidate.id)
            if prof and not prof.discoverable_by_search:
                raise HTTPException(
                    status_code=404,
                    detail="User is private to search. Ask for their Friend Code (e.g. IRON-1234).",
                )
            target = candidate

    if not target:
        raise HTTPException(
            status_code=404,
            detail="No athlete found with that username, email, or Friend Code.",
        )

    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot add yourself as a friend.")

    existing = db.scalar(
        select(Friendship).where(
            or_(
                and_(
                    Friendship.requester_id == current_user.id,
                    Friendship.addressee_id == target.id,
                ),
                and_(
                    Friendship.requester_id == target.id,
                    Friendship.addressee_id == current_user.id,
                ),
            )
        )
    )
    if existing:
        if existing.status == "accepted":
            raise HTTPException(status_code=400, detail="You are already friends.")
        if existing.status == "pending":
            if existing.addressee_id == current_user.id:
                existing.status = "accepted"
                db.commit()
                return {"status": "accepted", "friendship_id": existing.id}
            raise HTTPException(status_code=400, detail="Friend request already sent.")
        # Re-open previously declined friendship
        existing.requester_id = current_user.id
        existing.addressee_id = target.id
        existing.status = "accepted" if target.is_demo else "pending"
        db.commit()
        return {"status": existing.status, "friendship_id": existing.id}

    # Demo friends auto-accept requests for instant testing
    initial_status = "accepted" if (target.is_demo and not matched_by_code or target.is_demo) else "pending"
    f = Friendship(
        id=f"fr-{uuid.uuid4().hex[:8]}",
        requester_id=current_user.id,
        addressee_id=target.id,
        status=initial_status,
    )
    db.add(f)
    db.commit()
    return {
        "status": initial_status,
        "friendship_id": f.id,
        "username": target.username,
    }


@router.post("/friends/{friendship_id}/respond")
def respond_friend_request(
    friendship_id: str,
    payload: FriendRespondIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    f = db.get(Friendship, friendship_id)
    if not f or f.addressee_id != current_user.id:
        raise HTTPException(status_code=404, detail="Friend request not found.")
    if f.status != "pending":
        raise HTTPException(status_code=400, detail="Friend request is no longer pending.")

    f.status = "accepted" if payload.action == "accept" else "declined"
    db.commit()
    return {"status": f.status, "friendship_id": f.id}


@router.delete("/friends/{friendship_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_friend(
    friendship_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    f = db.get(Friendship, friendship_id)
    if not f or (f.requester_id != current_user.id and f.addressee_id != current_user.id):
        raise HTTPException(status_code=404, detail="Friendship not found.")
    db.delete(f)
    db.commit()


@router.get("/friends/search")
def search_athletes(
    q: str = Query(..., min_length=1, max_length=120),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    raw = q.strip()
    upper_code = raw.upper()
    lower_q = raw.lower().lstrip("@")

    users = db.scalars(
        select(User).where(User.id != current_user.id, User.email_verified.is_(True))
    ).all()
    profiles_map = {
        p.id: p for p in db.scalars(select(UserProfile)).all()
    }
    friendships = db.scalars(
        select(Friendship).where(
            or_(
                Friendship.requester_id == current_user.id,
                Friendship.addressee_id == current_user.id,
            )
        )
    ).all()

    rel_by_uid: dict[str, tuple[str, str]] = {}
    for f in friendships:
        other = f.addressee_id if f.requester_id == current_user.id else f.requester_id
        if f.status == "accepted":
            rel_by_uid[other] = ("accepted", f.id)
        elif f.status == "pending":
            rel_by_uid[other] = (
                "pending_outgoing" if f.requester_id == current_user.id else "pending_incoming",
                f.id,
            )

    results = []
    for u in users:
        prof = profiles_map.get(u.id)
        discoverable = prof.discoverable_by_search if prof else True
        display_name = prof.name if (prof and prof.is_configured) else u.username

        code_match = u.friend_code.upper() == upper_code
        text_match = (
            lower_q in u.username.lower()
            or lower_q in display_name.lower()
            or u.email.lower() == lower_q
        )

        if not (code_match or (discoverable and text_match)):
            continue

        rel_status, fr_id = rel_by_uid.get(u.id, ("none", None))
        results.append(
            {
                "user_id": u.id,
                "username": u.username,
                "display_name": display_name,
                "friend_code": u.friend_code,
                "phase_goal": prof.phase_goal if prof else "Maintain",
                "primary_focus": prof.primary_focus if prof else "Strength & Hypertrophy",
                "friendship_status": rel_status,
                "friendship_id": fr_id,
            }
        )

    return {"results": results[:20]}


@router.get("/friends/{friend_user_id}/profile")
def get_friend_profile(
    friend_user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    friend_user = db.get(User, friend_user_id)
    if not friend_user:
        raise HTTPException(status_code=404, detail="Athlete not found.")

    rel_status = "self"
    fr_id = None
    if friend_user_id != current_user.id:
        friendship = db.scalar(
            select(Friendship).where(
                or_(
                    and_(
                        Friendship.requester_id == current_user.id,
                        Friendship.addressee_id == friend_user_id,
                    ),
                    and_(
                        Friendship.requester_id == friend_user_id,
                        Friendship.addressee_id == current_user.id,
                    ),
                ),
            )
        )
        if friendship and friendship.status == "accepted":
            rel_status = "accepted"
            fr_id = friendship.id
        elif friendship and friendship.status == "pending":
            rel_status = (
                "pending_outgoing"
                if friendship.requester_id == current_user.id
                else "pending_incoming"
            )
            fr_id = friendship.id
        else:
            prof = db.get(UserProfile, friend_user_id)
            discoverable = prof.discoverable_by_search if prof else True
            if not discoverable:
                raise HTTPException(
                    status_code=403,
                    detail="This profile is private. Send a friend request using their Friend Code.",
                )
            rel_status = "none"

    data = compute_friend_profile(db, friend_user, current_user.id)
    data["relationship"] = {
        "status": rel_status,
        "friendship_id": fr_id,
    }
    return data


@router.get("/feed")
def get_friends_feed(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    items = compute_friends_feed(db, current_user.id)
    return {"items": items}


@router.post("/feed/kudos")
def toggle_kudos(
    payload: KudosIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    existing = db.scalar(
        select(ActivityKudos).where(
            ActivityKudos.user_id == current_user.id,
            ActivityKudos.target_type == payload.target_type,
            ActivityKudos.target_id == payload.target_id,
        )
    )
    if existing:
        db.delete(existing)
        liked = False
    else:
        db.add(
            ActivityKudos(
                id=f"kudo-{uuid.uuid4().hex[:8]}",
                user_id=current_user.id,
                target_type=payload.target_type,
                target_id=payload.target_id,
            )
        )
        liked = True
    db.commit()

    count = len(
        db.scalars(
            select(ActivityKudos).where(
                ActivityKudos.target_type == payload.target_type,
                ActivityKudos.target_id == payload.target_id,
            )
        ).all()
    )
    return {"liked": liked, "kudos_count": count}
