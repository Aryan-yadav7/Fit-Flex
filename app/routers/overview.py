from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.services.analytics import compute_overview
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/overview", tags=["Overview"])


@router.get("")
def get_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return compute_overview(db, user_id=current_user.id)
