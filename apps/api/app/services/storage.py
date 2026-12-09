"""Storage abstraction. Swap `get_storage()` to return an S3/Cloudinary provider later;
callers only use save / delete / public_url and never build URLs themselves."""
from functools import lru_cache
from pathlib import Path
from typing import Protocol

from app.core.config import get_settings


class StorageProvider(Protocol):
    def save(self, key: str, data: bytes) -> None: ...
    def delete(self, key: str) -> None: ...
    def public_url(self, key: str) -> str: ...


class LocalStorageProvider:
    def __init__(self, root: str, url_prefix: str) -> None:
        self.root = Path(root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)
        self.url_prefix = url_prefix

    def _path(self, key: str) -> Path:
        path = (self.root / key).resolve()
        if self.root not in path.parents:  # defense in depth against path traversal
            raise ValueError("Invalid storage key")
        return path

    def save(self, key: str, data: bytes) -> None:
        self._path(key).write_bytes(data)

    def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)

    def public_url(self, key: str) -> str:
        return f"{self.url_prefix}/{key}"  # relative; clients resolve against their API base URL

    def local_path(self, key: str) -> Path | None:
        path = self._path(key)
        return path if path.is_file() else None


@lru_cache
def get_storage() -> LocalStorageProvider:
    settings = get_settings()
    return LocalStorageProvider(settings.storage_local_path, f"{settings.api_v1_prefix}/files")