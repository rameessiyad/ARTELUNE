import os
import re
import secrets
import uuid

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import ServiceError
from app.models import Asset, User
from app.services import workspace_service
from app.services.storage import get_storage

# Decided by file *content*, never by the client-supplied filename or Content-Type.
# SVG is intentionally excluded (it can carry scripts).
_SIGNATURES: list[tuple[bytes, str, str]] = [
    (b"\x89PNG\r\n\x1a\n", "image/png", "png"),
    (b"\xff\xd8\xff", "image/jpeg", "jpg"),
    (b"GIF87a", "image/gif", "gif"),
    (b"GIF89a", "image/gif", "gif"),
]
KEY_RE = re.compile(r"^[a-f0-9]{32}\.(png|jpg|gif|webp)$")


def sniff_image(data: bytes) -> tuple[str, str] | None:
    for magic, content_type, ext in _SIGNATURES:
        if data.startswith(magic):
            return content_type, ext
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp", "webp"
    return None


def _clean_filename(name: str | None) -> str:
    base = os.path.basename((name or "image").replace("\\", "/"))
    base = re.sub(r"[^\w.\- ]", "_", base).strip() or "image"
    return base[:255]


async def upload_image(db: Session, workspace_id: uuid.UUID, user: User, file: UploadFile) -> Asset:
    workspace_service.require_membership(db, workspace_id, user)  # authorization first
    limit = get_settings().max_upload_bytes
    data = await file.read(limit + 1)
    if not data:
        raise ServiceError(422, "The uploaded file is empty")
    if len(data) > limit:
        raise ServiceError(413, f"File is too large (max {limit // (1024 * 1024)} MB)")
    detected = sniff_image(data)
    if detected is None:
        raise ServiceError(415, "Unsupported file type. Upload a PNG, JPEG, GIF or WebP image.")
    content_type, ext = detected

    key = f"{secrets.token_hex(16)}.{ext}"  # unguessable: file URLs act as capability links
    storage = get_storage()
    storage.save(key, data)
    asset = Asset(
        workspace_id=workspace_id, uploaded_by=user.id, filename=_clean_filename(file.filename),
        content_type=content_type, size_bytes=len(data), storage_key=key,
    )
    try:
        db.add(asset)
        db.commit()
    except Exception:
        db.rollback()
        storage.delete(key)  # don't orphan bytes if the DB write fails
        raise
    db.refresh(asset)
    return asset


def list_assets(db: Session, workspace_id: uuid.UUID, user: User, limit: int = 60) -> list[Asset]:
    workspace_service.require_membership(db, workspace_id, user)
    return list(db.scalars(select(Asset).where(Asset.workspace_id == workspace_id).order_by(Asset.created_at.desc()).limit(limit)))