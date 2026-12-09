from fastapi import APIRouter, Depends, Request, Response, status

from app.api.cookies import CSRF_COOKIE, REFRESH_COOKIE, clear_session_cookies, set_session_cookies, verify_csrf
from app.api.deps import CurrentUser, DbSession
from app.core.rate_limit import auth_rate_limit
from app.schemas.auth import LoginRequest, RegisterRequest, SessionRead
from app.schemas.user import UserRead
from pydantic import BaseModel
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


class CsrfRead(BaseModel):
    csrf_token: str


@router.get("/csrf", response_model=CsrfRead)
def csrf(request: Request) -> CsrfRead:
    """Lets the SPA (re)learn its CSRF token after a reload, before it can call /refresh."""
    return CsrfRead(csrf_token=request.cookies.get(CSRF_COOKIE, ""))


def _respond(response: Response, session: auth_service.IssuedSession) -> SessionRead:
    csrf = set_session_cookies(response, session)
    return SessionRead(user=UserRead.model_validate(session.user), csrf_token=csrf)


@router.post("/register", response_model=SessionRead, status_code=status.HTTP_201_CREATED, dependencies=[Depends(auth_rate_limit)])
def register(data: RegisterRequest, response: Response, db: DbSession) -> SessionRead:
    return _respond(response, auth_service.register(db, data))


@router.post("/login", response_model=SessionRead, dependencies=[Depends(auth_rate_limit)])
def login(data: LoginRequest, response: Response, db: DbSession) -> SessionRead:
    return _respond(response, auth_service.login(db, data))


@router.post("/refresh", response_model=SessionRead, dependencies=[Depends(auth_rate_limit), Depends(verify_csrf)])
def refresh(request: Request, response: Response, db: DbSession) -> SessionRead:
    return _respond(response, auth_service.refresh(db, request.cookies.get(REFRESH_COOKIE)))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(verify_csrf)])
def logout(request: Request, response: Response, db: DbSession) -> None:
    auth_service.logout(db, request.cookies.get(REFRESH_COOKIE))
    clear_session_cookies(response)


@router.get("/me", response_model=SessionRead)
def me(request: Request, user: CurrentUser) -> SessionRead:
    # Lets a freshly loaded page recover its in-memory CSRF token from the cookie.
    return SessionRead(user=UserRead.model_validate(user), csrf_token=request.cookies.get(CSRF_COOKIE, ""))