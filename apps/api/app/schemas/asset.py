import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

AssetSort = Literal["newest", "oldest", "name", "size"]
FileTypeFilter = Literal["png", "jpg", "webp", "svg"]


def _clean(v: str) -> str:
    v = v.strip()
    if not v:
        raise ValueError("Name is required")
    if any(ord(ch) < 32 for ch in v) or "/" in v or "\\" in v:
        raise ValueError("Name contains invalid characters")
    return v


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    folder_id: uuid.UUID | None
    name: str
    original_filename: str
    file_type: str
    mime_type: str
    file_size: int
    asset_url: str  # from the storage provider; relative to the API base URL for the local provider
    width: int | None
    height: int | None
    is_favorite: bool
    uploaded_by: uuid.UUID
    created_at: datetime
    updated_at: datetime


class AssetList(BaseModel):
    items: list[AssetRead]
    total: int


class AssetUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    is_favorite: bool | None = None
    folder_id: uuid.UUID | None = None  # explicit null moves the asset to the library root

    @field_validator("name")
    @classmethod
    def _name(cls, v: str | None) -> str | None:
        return None if v is None else _clean(v)


class FolderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    parent_folder_id: uuid.UUID | None
    created_by: uuid.UUID
    created_at: datetime
    updated_at: datetime
    asset_count: int = 0


class FolderCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    parent_folder_id: uuid.UUID | None = None

    _name = field_validator("name")(_clean)


class FolderUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=80)

    _name = field_validator("name")(_clean)
