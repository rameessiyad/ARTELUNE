import secrets

from fastapi import Request, Response

from app.core.config import get_settings
from app.core.errors import ServiceError
from app.services.auth_service import IssuedSession

ACCESS_COOKIE = "prismora_access"
REFRESH_COOKIE = "prismora_refresh"
CSRF_COOKIE = "prismora_csrf"
CSRF_HEADER = "x-csrf-token"
REFRESH_PATH_SUFFIX = "/auth"  # refresh cookie is only ever sent to auth endpoints


def _common() -> dict:
    s = get_settings()
    return {"secure": s.is_production, "samesite": s.cookie_samesite, "domain": s.cookie_domain}


def set_session_cookies(response: Response, session: IssuedSession) -> str:
    """Sets HttpOnly access/refresh cookies plus a readable CSRF cookie. Returns the CSRF token."""
    s = get_settings()
    response.set_cookie(ACCESS_COOKIE, session.access_token, max_age=session.access_max_age, httponly=True, path="/", **_common())
    response.set_cookie(
        REFRESH_COOKIE, session.refresh_token, max_age=session.refresh_max_age, httponly=True,
        path=f"{s.api_v1_prefix}{REFRESH_PATH_SUFFIX}", **_common(),
    )
    csrf = secrets.token_urlsafe(32)
    response.set_cookie(CSRF_COOKIE, csrf, max_age=session.refresh_max_age, httponly=False, path="/", **_common())
    return csrf


def clear_session_cookies(response: Response) -> None:
    s = get_settings()
    kw = {"domain": s.cookie_domain}
    response.delete_cookie(ACCESS_COOKIE, path="/", **kw)
    response.delete_cookie(REFRESH_COOKIE, path=f"{s.api_v1_prefix}{REFRESH_PATH_SUFFIX}", **kw)
    response.delete_cookie(CSRF_COOKIE, path="/", **kw)


def verify_csrf(request: Request) -> None:
    """Double-submit CSRF check: the X-CSRF-Token header must match the CSRF cookie.

    Browsers attach cookies automatically, but a cross-site attacker can neither read the
    cookie nor set a custom header, so state-changing requests are rejected.
    """
    if request.method in {"GET", "HEAD", "OPTIONS"}:
        return
    cookie = request.cookies.get(CSRF_COOKIE)
    header = request.headers.get(CSRF_HEADER)
    if not cookie or not header or not secrets.compare_digest(cookie, header):
        raise ServiceError(403, "CSRF validation failed")