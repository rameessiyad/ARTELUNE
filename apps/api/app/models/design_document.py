import uuid
from typing import Any

from sqlalchemy import JSON, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class DesignDocument(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """The editable canvas content of a project (one document per project).

    `canvas_json` holds the Fabric.js serialization with image *references* only (no base64).
    `version` is bumped on every save and powers optimistic concurrency.
    """

    __tablename__ = "design_documents"

    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), unique=True, index=True)
    workspace_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    canvas_width: Mapped[int] = mapped_column(Integer, default=1080)
    canvas_height: Mapped[int] = mapped_column(Integer, default=1080)
    background_color: Mapped[str] = mapped_column(String(16), default="#FFFFFF")
    canvas_json: Mapped[dict[str, Any]] = mapped_column(JSON().with_variant(JSONB(), "postgresql"), default=dict)
    version: Mapped[int] = mapped_column(Integer, default=1, server_default="1")