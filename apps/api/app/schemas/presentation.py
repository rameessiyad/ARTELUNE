import re
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas.design import check_canvas_json, valid_background

MAX_SLIDES = 200
_LAYOUT_RE = re.compile(r"^[a-z0-9_-]{1,32}$")


class SlideRead(BaseModel):
    id: uuid.UUID
    layout: str
    canvas_json: dict[str, Any]
    background_color: str
    notes: str
    is_hidden: bool


class PresentationRead(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    workspace_id: uuid.UUID
    slide_width: int
    slide_height: int
    version: int
    slides: list[SlideRead]
    created_at: datetime
    updated_at: datetime


class SlideUpsert(BaseModel):
    """`canvas_json` may be omitted for a slide whose content is unchanged since the last save."""

    id: uuid.UUID
    layout: str = "blank"
    canvas_json: dict[str, Any] | None = None
    background_color: str = "#FFFFFF"
    notes: str = Field(default="", max_length=20000)
    is_hidden: bool = False

    @field_validator("layout")
    @classmethod
    def _layout(cls, v: str) -> str:
        if not _LAYOUT_RE.match(v):
            raise ValueError("Invalid layout name")
        return v

    @field_validator("background_color")
    @classmethod
    def _bg(cls, v: str) -> str:
        return valid_background(v)

    @field_validator("canvas_json")
    @classmethod
    def _canvas(cls, v: dict[str, Any] | None) -> dict[str, Any] | None:
        return None if v is None else check_canvas_json(v)


class PresentationUpdate(BaseModel):
    base_version: int = Field(ge=1, description="The version this edit was based on (optimistic concurrency)")
    slide_width: int = Field(ge=1, le=8000)
    slide_height: int = Field(ge=1, le=8000)
    slides: list[SlideUpsert] = Field(min_length=1, max_length=MAX_SLIDES, description="Complete ordered slide list; omitted slides are deleted")

    @model_validator(mode="after")
    def _unique_ids(self) -> "PresentationUpdate":
        if len({s.id for s in self.slides}) != len(self.slides):
            raise ValueError("Slide ids must be unique")
        return self


class PresentationSaved(BaseModel):
    version: int
    updated_at: datetime
