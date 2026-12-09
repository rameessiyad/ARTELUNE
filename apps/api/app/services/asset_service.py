import os
import re
import secrets
import uuid

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import ServiceError
from app.models import Asset, AssetFolder, User
from app.schemas.asset import AssetUpdate, FolderCreate, FolderUpdate
from app.services import workspace_service as ws
from app.services.image_inspect import ALLOWED, InvalidImage, inspect_image
from app.services.storage import get_storage

# Keys are 128-bit random hex + a known extension (legacy .gif objects can still be served).
KEY_RE = re.compile(r"^[a-f0-9]{32}\.(png|jpg|gif|webp|svg)$")
_SORTS = {
    "newest": (Asset.created_at.desc(),),
    "oldest": (Asset.created_at.asc(),),
    "name": (func.lower(Asset.name).asc(), Asset.created_at.desc()),
    "size": (Asset.file_size.desc(), Asset.created_at.desc()),
}


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _clean_filename(name: str | None) -> str:
    base = os.path.basename((name or "image").replace("\\", "/"))
    base = re.sub(r"[^\w.\- ]", "_", base).strip() or "image"
    return base[:255]


def _extension(filename: str) -> str:
    return filename.rsplit(".", 1)[1].lower() if "." in filename else ""


# ------------------------------------------------------------------------------------------ folders
def _folder(db: Session, workspace_id: uuid.UUID, folder_id: uuid.UUID) -> AssetFolder:
    folder = db.get(AssetFolder, folder_id)
    if folder is None or folder.workspace_id != workspace_id:  # other workspaces' folders look nonexistent
        raise ServiceError(404, "Folder not found")
    return folder


def _name_taken(db: Session, workspace_id: uuid.UUID, parent_id: uuid.UUID | None, name: str, exclude: uuid.UUID | None = None) -> bool:
    q = select(AssetFolder.id).where(
        AssetFolder.workspace_id == workspace_id, func.lower(AssetFolder.name) == name.lower(),
        AssetFolder.parent_folder_id.is_(None) if parent_id is None else AssetFolder.parent_folder_id == parent_id,
    )
    if exclude:
        q = q.where(AssetFolder.id != exclude)
    return db.scalar(q.limit(1)) is not None


def list_folders(db: Session, workspace_id: uuid.UUID, user: User) -> list[tuple[AssetFolder, int]]:
    ws.require_membership(db, workspace_id, user)
    counts = dict(
        db.execute(
            select(Asset.folder_id, func.count()).where(Asset.workspace_id == workspace_id, Asset.folder_id.is_not(None)).group_by(Asset.folder_id)
        ).all()
    )
    folders = db.scalars(select(AssetFolder).where(AssetFolder.workspace_id == workspace_id).order_by(func.lower(AssetFolder.name))).all()
    return [(f, counts.get(f.id, 0)) for f in folders]


def create_folder(db: Session, workspace_id: uuid.UUID, user: User, data: FolderCreate) -> AssetFolder:
    ws.require_membership(db, workspace_id, user)
    if data.parent_folder_id:
        _folder(db, workspace_id, data.parent_folder_id)
    if _name_taken(db, workspace_id, data.parent_folder_id, data.name):
        raise ServiceError(409, "A folder with that name already exists here")
    folder = AssetFolder(workspace_id=workspace_id, name=data.name, parent_folder_id=data.parent_folder_id, created_by=user.id)
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


def rename_folder(db: Session, workspace_id: uuid.UUID, folder_id: uuid.UUID, user: User, data: FolderUpdate) -> AssetFolder:
    ws.require_membership(db, workspace_id, user)
    folder = _folder(db, workspace_id, folder_id)
    if _name_taken(db, workspace_id, folder.parent_folder_id, data.name, exclude=folder.id):
        raise ServiceError(409, "A folder with that name already exists here")
    folder.name = data.name
    db.commit()
    db.refresh(folder)
    return folder


def delete_folder(db: Session, workspace_id: uuid.UUID, folder_id: uuid.UUID, user: User) -> None:
    """Deletes the folder and its subfolders. Assets are never lost: they move up to the deleted folder's parent."""
    member = ws.require_membership(db, workspace_id, user)
    folder = _folder(db, workspace_id, folder_id)
    if folder.created_by != user.id and member.role not in ws.MANAGE_ROLES:
        raise ServiceError(403, "Only the creator or a workspace admin can delete this folder")
    tree = [folder.id]
    frontier = [folder.id]
    while frontier:  # collect descendants
        frontier = list(db.scalars(select(AssetFolder.id).where(AssetFolder.parent_folder_id.in_(frontier))))
        tree.extend(frontier)
    for asset in db.scalars(select(Asset).where(Asset.folder_id.in_(tree))):
        asset.folder_id = folder.parent_folder_id
    db.flush()
    db.delete(folder)  # subfolders go with it (ON DELETE CASCADE)
    db.commit()


# ------------------------------------------------------------------------------------------ assets
async def upload(db: Session, workspace_id: uuid.UUID, user: User, file: UploadFile, folder_id: uuid.UUID | None = None) -> Asset:
    ws.require_membership(db, workspace_id, user)  # authorization first
    if folder_id:
        _folder(db, workspace_id, folder_id)
    settings = get_settings()
    limit = settings.max_upload_bytes
    data = await file.read(limit + 1)
    if not data:
        raise ServiceError(422, "The uploaded file is empty")
    if len(data) > limit:
        raise ServiceError(413, f"File is too large (max {limit // (1024 * 1024)} MB)")
    filename = _clean_filename(file.filename)
    try:
        info = inspect_image(data, settings.max_svg_bytes)
    except InvalidImage as exc:
        raise ServiceError(415, str(exc)) from None
    # The three signals must agree: file content, filename extension, declared MIME type.
    _, extensions = ALLOWED[info.file_type]
    if _extension(filename) not in extensions:
        raise ServiceError(415, f"File extension doesn't match its content (detected {info.file_type.upper()})")
    declared = (file.content_type or "").split(";")[0].strip().lower()
    if declared and declared not in {m for m, _ in ALLOWED.values()} | {"application/octet-stream"}:
        raise ServiceError(415, "Unsupported file type. Upload a PNG, JPEG, WebP or SVG image.")

    key = f"{secrets.token_hex(16)}.{info.extension}"  # unguessable: file URLs act as capability links
    storage = get_storage()
    storage.save(key, info.data)
    asset = Asset(
        workspace_id=workspace_id, uploaded_by=user.id, folder_id=folder_id, name=filename,
        original_filename=filename, file_type=info.file_type, mime_type=info.mime_type, file_size=len(info.data),
        storage_key=key, asset_url=storage.public_url(key), width=info.width, height=info.height,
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


def list_assets(
    db: Session, workspace_id: uuid.UUID, user: User, *, q: str | None, file_type: str | None, folder_id: uuid.UUID | None,
    root_only: bool, favorites: bool, sort: str, limit: int, offset: int,
) -> tuple[list[Asset], int]:
    ws.require_membership(db, workspace_id, user)
    query = select(Asset).where(Asset.workspace_id == workspace_id)
    if folder_id:
        _folder(db, workspace_id, folder_id)
        query = query.where(Asset.folder_id == folder_id)
    elif root_only:
        query = query.where(Asset.folder_id.is_(None))
    if file_type:
        query = query.where(Asset.file_type == file_type)
    if favorites:
        query = query.where(Asset.is_favorite.is_(True))
    if q and q.strip():
        query = query.where(Asset.name.ilike(f"%{_escape_like(q.strip())}%", escape="\\"))
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    items = db.scalars(query.order_by(*_SORTS[sort]).limit(limit).offset(offset)).all()
    return list(items), total


def get_asset(db: Session, workspace_id: uuid.UUID, asset_id: uuid.UUID, user: User) -> Asset:
    ws.require_membership(db, workspace_id, user)
    asset = db.get(Asset, asset_id)
    if asset is None or asset.workspace_id != workspace_id:
        raise ServiceError(404, "Asset not found")
    return asset


def update_asset(db: Session, workspace_id: uuid.UUID, asset_id: uuid.UUID, user: User, data: AssetUpdate) -> Asset:
    asset = get_asset(db, workspace_id, asset_id, user)
    changes = data.model_dump(exclude_unset=True)
    if "name" in changes and changes["name"] is None:
        raise ServiceError(422, "Name cannot be empty")
    if "is_favorite" in changes and changes["is_favorite"] is None:
        raise ServiceError(422, "is_favorite cannot be null")
    if changes.get("folder_id"):
        _folder(db, workspace_id, changes["folder_id"])
    for field, value in changes.items():
        setattr(asset, field, value)
    db.commit()
    db.refresh(asset)
    return asset


def delete_asset(db: Session, workspace_id: uuid.UUID, asset_id: uuid.UUID, user: User) -> None:
    asset = get_asset(db, workspace_id, asset_id, user)
    member = ws.require_membership(db, workspace_id, user)
    if asset.uploaded_by != user.id and member.role not in ws.MANAGE_ROLES:
        raise ServiceError(403, "Only the uploader or a workspace admin can delete this asset")
    key = asset.storage_key
    db.delete(asset)
    db.commit()  # commit first: a failed file delete leaves an orphan file (harmless), never a dangling DB row
    try:
        get_storage().delete(key)
    except Exception:  # noqa: BLE001 - storage cleanup is best-effort once the DB row is gone
        import logging
        logging.getLogger("artelune").warning("Could not delete storage object %s", key, exc_info=True)
