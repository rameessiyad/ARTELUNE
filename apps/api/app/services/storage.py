"""Storage abstraction.

Callers depend only on the `StorageProvider` protocol (save / delete / exists / public_url) and obtain a
provider from `get_storage()`. Adding S3-compatible or Cloudinary storage means writing one class that
satisfies the protocol and registering it in `_PROVIDERS`; no service or endpoint code changes.
"""
from collections.abc import Callable
from functools import lru_cache
from pathlib import Path
from typing import Protocol

from app.core.config import Settings, get_settings


class StorageProvider(Protocol):
    def save(self, key: str, data: bytes) -> None: ...
    def delete(self, key: str) -> None: ...
    def exists(self, key: str) -> bool: ...
    def public_url(self, key: str) -> str: ...


class LocalStorageProvider:
    """Development provider: files on local disk, served by `GET /files/{key}`."""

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

    def exists(self, key: str) -> bool:
        return self._path(key).is_file()

    def public_url(self, key: str) -> str:
        return f"{self.url_prefix}/{key}"  # relative; clients resolve against their API base URL

    def local_path(self, key: str) -> Path | None:
        path = self._path(key)
        return path if path.is_file() else None


def _local(settings: Settings) -> StorageProvider:
    return LocalStorageProvider(settings.storage_local_path, f"{settings.api_v1_prefix}/files")


def _not_implemented(name: str) -> Callable[[Settings], StorageProvider]:
    def factory(_: Settings) -> StorageProvider:
        raise NotImplementedError(f"The '{name}' storage provider is not implemented yet. Implement StorageProvider and register it in app/services/storage.py.")
    return factory


_PROVIDERS: dict[str, Callable[[Settings], StorageProvider]] = {
    "local": _local,
    "s3": _not_implemented("s3"),  # future: S3-compatible object storage
    "cloudinary": _not_implemented("cloudinary"),  # future: Cloudinary
}


@lru_cache
def get_storage() -> StorageProvider:
    settings = get_settings()
    return _PROVIDERS[settings.storage_backend](settings)
