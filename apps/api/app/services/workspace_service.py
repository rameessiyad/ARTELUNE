import re
import secrets
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import ServiceError
from app.models import User, Workspace, WorkspaceMember, WorkspaceRole
from app.schemas.workspace import WorkspaceUpdate

MANAGE_ROLES = {WorkspaceRole.OWNER, WorkspaceRole.ADMIN}


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "workspace"
    return f"{base}-{secrets.token_hex(3)}"


def create_workspace(db: Session, *, name: str, owner: User, description: str | None = None) -> Workspace:
    """Creates a workspace plus the owner membership. Caller commits."""
    workspace = Workspace(name=name, slug=_slugify(name), description=description, owner_id=owner.id)
    workspace.members.append(WorkspaceMember(user_id=owner.id, role=WorkspaceRole.OWNER))
    db.add(workspace)
    db.flush()
    return workspace


def require_membership(db: Session, workspace_id: uuid.UUID, user: User, roles: set[WorkspaceRole] | None = None) -> WorkspaceMember:
    """The single authorization gate for workspace-scoped data.

    Non-members get 404 (not 403) so workspace IDs can't be probed.
    """
    member = db.scalar(
        select(WorkspaceMember)
        .options(joinedload(WorkspaceMember.workspace))
        .where(WorkspaceMember.workspace_id == workspace_id, WorkspaceMember.user_id == user.id)
    )
    if member is None:
        raise ServiceError(404, "Workspace not found")
    if roles is not None and member.role not in roles:
        raise ServiceError(403, "You don't have permission to do that")
    return member


def list_memberships(db: Session, user: User) -> list[WorkspaceMember]:
    return list(
        db.scalars(
            select(WorkspaceMember)
            .options(joinedload(WorkspaceMember.workspace))
            .where(WorkspaceMember.user_id == user.id)
            .order_by(WorkspaceMember.joined_at)
        )
    )


def default_workspace_id(db: Session, user: User) -> uuid.UUID:
    memberships = list_memberships(db, user)
    if not memberships:
        raise ServiceError(404, "No workspace found")
    return memberships[0].workspace_id


def update_workspace(db: Session, workspace_id: uuid.UUID, user: User, data: WorkspaceUpdate) -> WorkspaceMember:
    member = require_membership(db, workspace_id, user, MANAGE_ROLES)
    changes = data.model_dump(exclude_unset=True)
    if "name" in changes and changes["name"] is None:
        raise ServiceError(422, "Name cannot be empty")
    for field, value in changes.items():
        setattr(member.workspace, field, value)
    db.commit()
    db.refresh(member.workspace)
    return member


def list_members(db: Session, workspace_id: uuid.UUID, user: User) -> list[WorkspaceMember]:
    require_membership(db, workspace_id, user)
    return list(
        db.scalars(
            select(WorkspaceMember)
            .options(joinedload(WorkspaceMember.user))
            .where(WorkspaceMember.workspace_id == workspace_id)
            .order_by(WorkspaceMember.joined_at)
        )
    )