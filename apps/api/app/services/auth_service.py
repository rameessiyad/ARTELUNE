import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import ServiceError
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import RefreshToken, User, Workspace
from app.schemas.auth import LoginRequest, RegisterRequest
from app.services import workspace_service

_INVALID_CREDENTIALS = ServiceError(401, "Invalid email or password")


@dataclass
class IssuedSession:
    user: User
    access_token: str
    access_max_age: int
    refresh_token: str
    refresh_max_age: int | None  # None => browser-session cookie ("remember me" off)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _issue(db: Session, user: User, *, remember: bool, family_id: uuid.UUID | None = None) -> IssuedSession:
    settings = get_settings()
    days = settings.refresh_token_remember_days if remember else settings.refresh_token_days
    raw = generate_opaque_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            family_id=family_id or uuid.uuid4(),
            token_hash=hash_token(raw),
            remember=remember,
            expires_at=_now() + timedelta(days=days),
        )
    )
    access, access_ttl = create_access_token(user.id)
    return IssuedSession(user, access, access_ttl, raw, int(timedelta(days=days).total_seconds()) if remember else None)


def register(db: Session, data: RegisterRequest) -> IssuedSession:
    """Creates user + personal workspace + owner membership in one transaction."""
    if db.scalar(select(User.id).where(User.email == data.email)):
        raise ServiceError(409, "An account with this email already exists")
    user = User(full_name=data.full_name, email=data.email, hashed_password=hash_password(data.password))
    try:
        db.add(user)
        db.flush()
        first_name = data.full_name.split()[0]
        workspace_service.create_workspace(db, name=f"{first_name}'s Workspace", owner=user)
        session = _issue(db, user, remember=False)
        db.commit()
    except IntegrityError:  # concurrent registration with the same email
        db.rollback()
        raise ServiceError(409, "An account with this email already exists") from None
    return session


def login(db: Session, data: LoginRequest) -> IssuedSession:
    user = db.scalar(select(User).where(User.email == data.email))
    password_ok = verify_password(data.password, user.hashed_password if user else None)
    if not user or not password_ok or not user.is_active:
        raise _INVALID_CREDENTIALS
    session = _issue(db, user, remember=data.remember_me)
    db.commit()
    return session


def refresh(db: Session, raw_token: str | None) -> IssuedSession:
    """Rotates the refresh token. Presenting an already-used token revokes the whole family."""
    if not raw_token:
        raise ServiceError(401, "Not authenticated")
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw_token)).with_for_update())
    if row is None:
        raise ServiceError(401, "Invalid session")
    if row.revoked_at is not None:
        # Token reuse: assume theft and kill every token from this login.
        db.execute(update(RefreshToken).where(RefreshToken.family_id == row.family_id, RefreshToken.revoked_at.is_(None)).values(revoked_at=_now()))
        db.commit()
        raise ServiceError(401, "Invalid session")
    user = db.get(User, row.user_id)
    if row.expires_at <= _now() or user is None or not user.is_active:
        raise ServiceError(401, "Session expired")
    row.revoked_at = _now()
    session = _issue(db, user, remember=row.remember, family_id=row.family_id)
    db.commit()
    return session


def logout(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw_token)))
    if row is not None:
        db.execute(update(RefreshToken).where(RefreshToken.family_id == row.family_id, RefreshToken.revoked_at.is_(None)).values(revoked_at=_now()))
        db.commit()


def personal_workspace(db: Session, user: User) -> Workspace | None:
    memberships = workspace_service.list_memberships(db, user)
    return memberships[0].workspace if memberships else None