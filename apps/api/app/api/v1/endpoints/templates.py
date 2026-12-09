import uuid
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import CurrentUser, DbSession
from app.models import TemplateCategory
from app.schemas.design import DesignRead
from app.schemas.project import ProjectRead
from app.schemas.template import CategoryRead, TemplateList, TemplateRead, TemplateSort, TemplateUse, TemplateUseResult
from app.services import template_service as svc

router = APIRouter(prefix="/templates", tags=["templates"])

# NOTE: fixed paths (/categories, /favorites) are declared before /{template_id} so they are never parsed as IDs.


@router.get("", response_model=TemplateList)
def list_templates(
    db: DbSession, user: CurrentUser,
    q: Annotated[str | None, Query(max_length=100)] = None,
    category: TemplateCategory | None = None,
    sort: TemplateSort = "newest",
    limit: Annotated[int, Query(ge=1, le=60)] = 24,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TemplateList:
    items, total = svc.list_templates(db, user, q=q, category=category, favorites_only=False, sort=sort, limit=limit, offset=offset)
    return TemplateList(items=items, total=total)


@router.get("/categories", response_model=list[CategoryRead])
def list_categories(db: DbSession, user: CurrentUser) -> list[CategoryRead]:
    return svc.list_categories(db)


@router.get("/favorites", response_model=TemplateList)
def list_favorites(
    db: DbSession, user: CurrentUser,
    q: Annotated[str | None, Query(max_length=100)] = None,
    category: TemplateCategory | None = None,
    sort: TemplateSort = "newest",
    limit: Annotated[int, Query(ge=1, le=60)] = 24,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TemplateList:
    items, total = svc.list_templates(db, user, q=q, category=category, favorites_only=True, sort=sort, limit=limit, offset=offset)
    return TemplateList(items=items, total=total)


@router.get("/{template_id}", response_model=TemplateRead)
def get_template(template_id: uuid.UUID, db: DbSession, user: CurrentUser) -> TemplateRead:
    return svc.get_template(db, template_id, user)


@router.post("/{template_id}/favorite", response_model=TemplateRead)
def favorite(template_id: uuid.UUID, db: DbSession, user: CurrentUser) -> TemplateRead:
    return svc.set_favorite(db, template_id, user, True)


@router.delete("/{template_id}/favorite", response_model=TemplateRead)
def unfavorite(template_id: uuid.UUID, db: DbSession, user: CurrentUser) -> TemplateRead:
    return svc.set_favorite(db, template_id, user, False)


@router.post("/{template_id}/use", response_model=TemplateUseResult, status_code=status.HTTP_201_CREATED)
def use_template(template_id: uuid.UUID, db: DbSession, user: CurrentUser, data: TemplateUse | None = None) -> TemplateUseResult:
    project, doc = svc.use_template(db, template_id, user, data or TemplateUse())
    return TemplateUseResult(project=ProjectRead.model_validate(project), design=DesignRead.model_validate(doc, from_attributes=True))
