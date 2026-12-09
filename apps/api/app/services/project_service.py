import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import ServiceError
from app.models import Project, ProjectStatus, ProjectType, User, WorkspaceRole
from app.schemas.project import ProjectCreate, ProjectUpdate
from app.services import workspace_service as ws


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def list_projects(
    db: Session,
    user: User,
    *,
    workspace_id: uuid.UUID | None,
    project_type: ProjectType | None,
    search: str | None,
    status: ProjectStatus,
    limit: int,
    offset: int,
) -> tuple[list[Project], int]:
    workspace_id = workspace_id or ws.default_workspace_id(db, user)
    ws.require_membership(db, workspace_id, user)

    query = select(Project).where(Project.workspace_id == workspace_id, Project.status == status)
    if project_type:
        query = query.where(Project.project_type == project_type)
    if search and search.strip():
        pattern = f"%{_escape_like(search.strip())}%"
        query = query.where(or_(Project.name.ilike(pattern, escape="\\"), Project.description.ilike(pattern, escape="\\")))

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    items = db.scalars(query.order_by(Project.updated_at.desc()).limit(limit).offset(offset)).all()
    return list(items), total


def create_project(db: Session, user: User, data: ProjectCreate) -> Project:
    workspace_id = data.workspace_id or ws.default_workspace_id(db, user)
    ws.require_membership(db, workspace_id, user)
    project = Project(
        workspace_id=workspace_id,
        created_by=user.id,
        name=data.name,
        description=data.description,
        project_type=data.project_type,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def get_project(db: Session, project_id: uuid.UUID, user: User) -> tuple[Project, WorkspaceRole]:
    """Loads a project only if the user belongs to its workspace; otherwise 404."""
    project = db.get(Project, project_id)
    if project is None:
        raise ServiceError(404, "Project not found")
    try:
        member = ws.require_membership(db, project.workspace_id, user)
    except ServiceError:
        raise ServiceError(404, "Project not found") from None
    return project, member.role


def update_project(db: Session, project_id: uuid.UUID, user: User, data: ProjectUpdate) -> Project:
    project, _ = get_project(db, project_id, user)
    changes = data.model_dump(exclude_unset=True)
    for required in ("name", "project_type", "status"):
        if required in changes and changes[required] is None:
            raise ServiceError(422, f"{required} cannot be null")
    for field, value in changes.items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return project


def delete_project(db: Session, project_id: uuid.UUID, user: User) -> None:
    project, role = get_project(db, project_id, user)
    if project.created_by != user.id and role not in ws.MANAGE_ROLES:
        raise ServiceError(403, "Only the creator or a workspace admin can delete this project")
    db.delete(project)
    db.commit()