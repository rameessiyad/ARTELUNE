import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.models.template import TemplateCategory
from app.schemas.design import DesignRead
from app.schemas.project import ProjectRead

TemplateSort = Literal["newest", "oldest", "name", "popular"]

CATEGORY_LABELS: dict[TemplateCategory, str] = {
    TemplateCategory.SOCIAL_POST: "Social Media Posts",
    TemplateCategory.INSTAGRAM_STORY: "Instagram Stories",
    TemplateCategory.YOUTUBE_THUMBNAIL: "YouTube Thumbnails",
    TemplateCategory.POSTER: "Posters",
    TemplateCategory.PRESENTATION: "Presentations",
    TemplateCategory.LOGO: "Logos",
    TemplateCategory.BUSINESS_CARD: "Business Cards",
    TemplateCategory.BANNER: "Banners",
    TemplateCategory.INVITATION: "Invitations",
    TemplateCategory.CUSTOM: "Custom Designs",
}


class TemplateRead(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str
    category: TemplateCategory
    category_label: str
    thumbnail_url: str | None
    canvas_width: int
    canvas_height: int
    is_favorite: bool
    created_at: datetime


class TemplateList(BaseModel):
    items: list[TemplateRead]
    total: int


class CategoryRead(BaseModel):
    category: TemplateCategory
    label: str
    count: int


class TemplateUse(BaseModel):
    workspace_id: uuid.UUID | None = None  # defaults to the user's first workspace
    name: str | None = Field(default=None, min_length=1, max_length=120)  # defaults to the template name


class TemplateUseResult(BaseModel):
    project: ProjectRead
    design: DesignRead
