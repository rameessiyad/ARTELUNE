import enum
import uuid

from sqlalchemy import Enum, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ProjectType(str, enum.Enum):
    SOCIAL_MEDIA = "social_media"
    PRESENTATION = "presentation"
    LOGO = "logo"
    POSTER = "poster"
    CUSTOM = "custom"


class ProjectStatus(str, enum.Enum):
    ACTIVE = "active"
    ARCHIVED = "archived"


def _enum(cls: type[enum.Enum]) -> Enum:
    return Enum(cls, native_enum=False, length=24, values_callable=lambda e: [m.value for m in e])


class Project(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Project metadata only. Design/canvas documents will attach to this in a later phase."""

    __tablename__ = "projects"
    __table_args__ = (Index("ix_projects_workspace_updated", "workspace_id", "updated_at"),)

    workspace_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    created_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    project_type: Mapped[ProjectType] = mapped_column(_enum(ProjectType), default=ProjectType.CUSTOM)
    thumbnail_url: Mapped[str | None] = mapped_column(String(2048))
    status: Mapped[ProjectStatus] = mapped_column(_enum(ProjectStatus), default=ProjectStatus.ACTIVE)