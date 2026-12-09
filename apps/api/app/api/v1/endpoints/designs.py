import uuid

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.design import DesignRead, DesignUpdate
from app.services import design_service as svc

router = APIRouter(prefix="/projects/{project_id}/design", tags=["designs"])


@router.get("", response_model=DesignRead)
def get_design(project_id: uuid.UUID, db: DbSession, user: CurrentUser) -> DesignRead:
    """Fetch the project's design document (created empty on first access)."""
    return DesignRead.model_validate(svc.get_or_create(db, project_id, user), from_attributes=True)


@router.put("", response_model=DesignRead)
def save_design(project_id: uuid.UUID, data: DesignUpdate, db: DbSession, user: CurrentUser) -> DesignRead:
    """Save the document. 409 if `base_version` is stale."""
    return DesignRead.model_validate(svc.save(db, project_id, user, data), from_attributes=True)