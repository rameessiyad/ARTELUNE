import json
import re
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, field_validator

MAX_OBJECTS = 2000
MAX_JSON_BYTES = 5 * 1024 * 1024
_BG_RE = re.compile(r"^(#[0-9a-fA-F]{6}|transparent)$")


def check_canvas_json(v: dict[str, Any]) -> dict[str, Any]:
    """Shared by designs and slides: bounded object count/size, no embedded base64 images."""
    objects = v.get("objects", [])
    if not isinstance(objects, list) or len(objects) > MAX_OBJECTS:
        raise ValueError(f"canvas_json.objects must be a list of at most {MAX_OBJECTS} items")
    for obj in objects:
        if not isinstance(obj, dict):
            raise ValueError("Every canvas object must be an object")
        if isinstance(obj.get("src"), str) and obj["src"].startswith("data:"):
            raise ValueError("Embedded (base64) images are not allowed; upload the image and reference its URL")
    if len(json.dumps(v)) > MAX_JSON_BYTES:
        raise ValueError("Design is too large")
    return v


def valid_background(v: str) -> str:
    if not _BG_RE.match(v):
        raise ValueError("background_color must be #RRGGBB or 'transparent'")
    return v


class DesignRead(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    workspace_id: uuid.UUID
    canvas_width: int
    canvas_height: int
    background_color: str
    canvas_json: dict[str, Any]
    version: int
    created_at: datetime
    updated_at: datetime


class DesignUpdate(BaseModel):
    base_version: int = Field(ge=1, description="The version this edit was based on (optimistic concurrency)")
    canvas_json: dict[str, Any]
    canvas_width: int = Field(ge=1, le=8000)
    canvas_height: int = Field(ge=1, le=8000)
    background_color: str

    @field_validator("background_color")
    @classmethod
    def _bg(cls, v: str) -> str:
        if not _BG_RE.match(v):
            raise ValueError("background_color must be #RRGGBB or 'transparent'")
        return v

    @field_validator("canvas_json")
    @classmethod
    def _canvas(cls, v: dict[str, Any]) -> dict[str, Any]:
        return check_canvas_json(v)
