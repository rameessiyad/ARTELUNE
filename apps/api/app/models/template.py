import enum
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Index, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class TemplateCategory(str, enum.Enum):
    SOCIAL_POST = "social_post"
    INSTAGRAM_STORY = "instagram_story"
    YOUTUBE_THUMBNAIL = "youtube_thumbnail"
    POSTER = "poster"
    PRESENTATION = "presentation"
    LOGO = "logo"
    BUSINESS_CARD = "business_card"
    BANNER = "banner"
    INVITATION = "invitation"
    CUSTOM = "custom"


class Template(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A reusable starting design. Templates are global (not workspace-scoped) and read-only to users;
    `is_published` lets a future admin tool stage templates before release."""

    __tablename__ = "templates"
    __table_args__ = (Index("ix_templates_published_category", "is_published", "category"),)

    name: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[TemplateCategory] = mapped_column(
        Enum(TemplateCategory, native_enum=False, length=24, values_callable=lambda e: [m.value for m in e])
    )
    thumbnail_url: Mapped[str | None] = mapped_column(String(2048))
    canvas_width: Mapped[int] = mapped_column(Integer)
    canvas_height: Mapped[int] = mapped_column(Integer)
    background_color: Mapped[str] = mapped_column(String(16), default="#FFFFFF", server_default="#FFFFFF")
    serialized_canvas_json: Mapped[dict[str, Any]] = mapped_column(JSON().with_variant(JSONB(), "postgresql"))
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")


class TemplateFavorite(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "template_favorites"
    __table_args__ = (UniqueConstraint("user_id", "template_id", name="uq_template_favorites_user_template"),)

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    template_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("templates.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
