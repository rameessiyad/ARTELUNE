import uuid
from datetime import datetime

from pydantic import BaseModel


class AssetRead(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    filename: str
    content_type: str
    size_bytes: int
    url: str  # from the storage provider; may be relative to the API base URL
    created_at: datetime