import uuid
from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from app.api.deps import CurrentUser, DbSession
from app.models import ProjectStatus, ProjectType
from app.schemas.project import ProjectCreate, ProjectList, ProjectRead, ProjectUpdate
from app.services import project_service as svc

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=ProjectList)
def list_projects(
    db: DbSession,
    user: CurrentUser,
    workspace_id: uuid.UUID | None = None,
    project_type: ProjectType | None = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    status_filter: Annotated[ProjectStatus, Query(alias="status")] = ProjectStatus.ACTIVE,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ProjectList:
    items, total = svc.list_projects(
        db, user, workspace_id=workspace_id, project_type=project_type, search=q, status=status_filter, limit=limit, offset=offset
    )
    return ProjectList(items=[ProjectRead.model_validate(p) for p in items], total=total)


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
def create_project(data: ProjectCreate, db: DbSession, user: CurrentUser) -> ProjectRead:
    return ProjectRead.model_validate(svc.create_project(db, user, data))


@router.get("/{project_id}", response_model=ProjectRead)
def get_project(project_id: uuid.UUID, db: DbSession, user: CurrentUser) -> ProjectRead:
    project, _ = svc.get_project(db, project_id, user)
    return ProjectRead.model_validate(project)


@router.patch("/{project_id}", response_model=ProjectRead)
def update_project(project_id: uuid.UUID, data: ProjectUpdate, db: DbSession, user: CurrentUser) -> ProjectRead:
    return ProjectRead.model_validate(svc.update_project(db, project_id, user, data))


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: uuid.UUID, db: DbSession, user: CurrentUser) -> Response:
    svc.delete_project(db, project_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)