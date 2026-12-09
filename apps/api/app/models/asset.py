import uuid

from sqlalchemy import Boolean, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class AssetFolder(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A folder in a workspace's asset library. Folders can nest via `parent_folder_id`."""

    __tablename__ = "asset_folders"
    __table_args__ = (Index("ix_asset_folders_workspace_parent", "workspace_id", "parent_folder_id"),)

    workspace_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(80))
    parent_folder_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("asset_folders.id", ondelete="CASCADE"))
    created_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))


class Asset(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """An uploaded file. The bytes live in the storage provider; this row holds metadata + the reference."""

    __tablename__ = "assets"
    __table_args__ = (
        UniqueConstraint("storage_key", name="uq_assets_storage_key"),
        Index("ix_assets_workspace_folder", "workspace_id", "folder_id"),
        Index("ix_assets_workspace_created", "workspace_id", "created_at"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    uploaded_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    folder_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("asset_folders.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(255))  # user-editable display name
    original_filename: Mapped[str] = mapped_column(String(255))
    file_type: Mapped[str] = mapped_column(String(16))  # png | jpg | webp | svg (decided from content)
    mime_type: Mapped[str] = mapped_column(String(64))
    file_size: Mapped[int] = mapped_column(Integer)
    storage_key: Mapped[str] = mapped_column(String(255))
    asset_url: Mapped[str] = mapped_column(String(2048))  # as returned by the storage provider
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    is_favorite: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
