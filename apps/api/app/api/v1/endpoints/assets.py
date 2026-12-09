import uuid
from typing import Annotated

from fastapi import APIRouter, File, Form, Query, Response, UploadFile, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.asset import AssetList, AssetRead, AssetSort, AssetUpdate, FileTypeFilter, FolderCreate, FolderRead, FolderUpdate
from app.services import asset_service as svc

router = APIRouter(prefix="/workspaces/{workspace_id}", tags=["assets"])


@router.post("/assets", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
async def upload_asset(
    workspace_id: uuid.UUID, db: DbSession, user: CurrentUser, file: UploadFile = File(...), folder_id: Annotated[uuid.UUID | None, Form()] = None,
) -> AssetRead:
    return AssetRead.model_validate(await svc.upload(db, workspace_id, user, file, folder_id))


@router.get("/assets", response_model=AssetList)
def list_assets(
    workspace_id: uuid.UUID, db: DbSession, user: CurrentUser,
    q: Annotated[str | None, Query(max_length=100)] = None,
    file_type: FileTypeFilter | None = None,
    folder_id: uuid.UUID | None = None,
    root_only: bool = False,  # only assets that are not inside a folder
    favorites: bool = False,
    sort: AssetSort = "newest",
    limit: Annotated[int, Query(ge=1, le=100)] = 40,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AssetList:
    items, total = svc.list_assets(
        db, workspace_id, user, q=q, file_type=file_type, folder_id=folder_id, root_only=root_only,
        favorites=favorites, sort=sort, limit=limit, offset=offset,
    )
    return AssetList(items=[AssetRead.model_validate(a) for a in items], total=total)


@router.get("/assets/{asset_id}", response_model=AssetRead)
def get_asset(workspace_id: uuid.UUID, asset_id: uuid.UUID, db: DbSession, user: CurrentUser) -> AssetRead:
    return AssetRead.model_validate(svc.get_asset(db, workspace_id, asset_id, user))


@router.patch("/assets/{asset_id}", response_model=AssetRead)
def update_asset(workspace_id: uuid.UUID, asset_id: uuid.UUID, data: AssetUpdate, db: DbSession, user: CurrentUser) -> AssetRead:
    return AssetRead.model_validate(svc.update_asset(db, workspace_id, asset_id, user, data))


@router.delete("/assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(workspace_id: uuid.UUID, asset_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    svc.delete_asset(db, workspace_id, asset_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/asset-folders", response_model=list[FolderRead])
def list_folders(workspace_id: uuid.UUID, db: DbSession, user: CurrentUser) -> list[FolderRead]:
    return [FolderRead.model_validate(f).model_copy(update={"asset_count": n}) for f, n in svc.list_folders(db, workspace_id, user)]


@router.post("/asset-folders", response_model=FolderRead, status_code=status.HTTP_201_CREATED)
def create_folder(workspace_id: uuid.UUID, data: FolderCreate, db: DbSession, user: CurrentUser) -> FolderRead:
    return FolderRead.model_validate(svc.create_folder(db, workspace_id, user, data))


@router.patch("/asset-folders/{folder_id}", response_model=FolderRead)
def rename_folder(workspace_id: uuid.UUID, folder_id: uuid.UUID, data: FolderUpdate, db: DbSession, user: CurrentUser) -> FolderRead:
    return FolderRead.model_validate(svc.rename_folder(db, workspace_id, folder_id, user, data))


@router.delete("/asset-folders/{folder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_folder(workspace_id: uuid.UUID, folder_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    svc.delete_folder(db, workspace_id, folder_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
