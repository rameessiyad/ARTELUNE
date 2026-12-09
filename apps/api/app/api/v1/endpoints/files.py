from fastapi import APIRouter
from fastapi.responses import FileResponse, RedirectResponse, Response

from app.core.errors import ServiceError
from app.services.asset_service import KEY_RE
from app.services.storage import get_storage

router = APIRouter(prefix="/files", tags=["files"])
_MEDIA = {"png": "image/png", "jpg": "image/jpeg", "gif": "image/gif", "webp": "image/webp", "svg": "image/svg+xml"}


@router.get("/{key}", include_in_schema=False)
def serve_file(key: str) -> Response:
    """Serves uploaded images. Keys are 128-bit random, so URLs are unguessable capability links
    (needed because <img>/canvas loads can't send auth cookies cross-origin)."""
    if not KEY_RE.match(key):
        raise ServiceError(404, "File not found")
    storage = get_storage()
    local_path = getattr(storage, "local_path", None)
    if local_path is None:  # remote providers (S3/Cloudinary) serve their own bytes
        if not storage.exists(key):
            raise ServiceError(404, "File not found")
        return RedirectResponse(storage.public_url(key))
    path = local_path(key)
    if path is None:
        raise ServiceError(404, "File not found")
    ext = key.rsplit(".", 1)[1]
    headers = {"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "cross-origin"}
    if ext == "svg":  # defense in depth: even if navigated to directly, an SVG can't run script or load anything
        headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    return FileResponse(path, media_type=_MEDIA[ext], headers=headers)
