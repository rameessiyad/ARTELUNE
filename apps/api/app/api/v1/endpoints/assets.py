import uuid

from fastapi import APIRouter, File, UploadFile, status

from app.api.deps import CurrentUser, DbSession
from app.models import Asset
from app.schemas.asset import AssetRead
from app.services import asset_service as svc
from app.services.storage import get_storage

router = APIRouter(prefix="/workspaces/{workspace_id}/assets", tags=["assets"])


def _read(a: Asset) -> AssetRead:
    return AssetRead(
        id=a.id, workspace_id=a.workspace_id, filename=a.filename, content_type=a.content_type,
        size_bytes=a.size_bytes, url=get_storage().public_url(a.storage_key), created_at=a.created_at,
    )


@router.post("", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
async def upload_asset(workspace_id: uuid.UUID, db: DbSession, user: CurrentUser, file: UploadFile = File(...)) -> AssetRead:
    return _read(await svc.upload_image(db, workspace_id, user, file))


@router.get("", response_model=list[AssetRead])
def list_assets(workspace_id: uuid.UUID, db: DbSession, user: CurrentUser) -> list[AssetRead]:
    return [_read(a) for a in svc.list_assets(db, workspace_id, user)]