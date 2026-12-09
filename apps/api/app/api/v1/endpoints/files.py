from fastapi import APIRouter
from fastapi.responses import FileResponse

from app.core.errors import ServiceError
from app.services.asset_service import KEY_RE
from app.services.storage import get_storage

router = APIRouter(prefix="/files", tags=["files"])
_MEDIA = {"png": "image/png", "jpg": "image/jpeg", "gif": "image/gif", "webp": "image/webp"}


@router.get("/{key}", include_in_schema=False)
def serve_file(key: str) -> FileResponse:
    """Serves uploaded images. Keys are 128-bit random, so URLs are unguessable capability links
    (needed because <img>/canvas loads can't send auth cookies cross-origin)."""
    if not KEY_RE.match(key):
        raise ServiceError(404, "File not found")
    path = get_storage().local_path(key)
    if path is None:
        raise ServiceError(404, "File not found")
    return FileResponse(
        path, media_type=_MEDIA[key.rsplit(".", 1)[1]],
        headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin"},
    )