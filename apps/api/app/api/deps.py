from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.api.cookies import ACCESS_COOKIE
from app.core.errors import ServiceError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(request: Request, db: DbSession) -> User:
    token = request.cookies.get(ACCESS_COOKIE)
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    if user is None or not user.is_active:
        raise ServiceError(401, "Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]