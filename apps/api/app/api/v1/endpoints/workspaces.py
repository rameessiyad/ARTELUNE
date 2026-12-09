import uuid

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.models import WorkspaceMember
from app.schemas.workspace import WorkspaceMemberRead, WorkspaceRead, WorkspaceUpdate
from app.services import workspace_service as svc

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


def _read(member: WorkspaceMember) -> WorkspaceRead:
    w = member.workspace
    return WorkspaceRead(
        id=w.id, name=w.name, slug=w.slug, description=w.description, owner_id=w.owner_id,
        role=member.role, created_at=w.created_at, updated_at=w.updated_at,
    )


@router.get("", response_model=list[WorkspaceRead])
def list_workspaces(db: DbSession, user: CurrentUser) -> list[WorkspaceRead]:
    return [_read(m) for m in svc.list_memberships(db, user)]


@router.get("/{workspace_id}", response_model=WorkspaceRead)
def get_workspace(workspace_id: uuid.UUID, db: DbSession, user: CurrentUser) -> WorkspaceRead:
    return _read(svc.require_membership(db, workspace_id, user))


@router.patch("/{workspace_id}", response_model=WorkspaceRead)
def update_workspace(workspace_id: uuid.UUID, data: WorkspaceUpdate, db: DbSession, user: CurrentUser) -> WorkspaceRead:
    return _read(svc.update_workspace(db, workspace_id, user, data))


@router.get("/{workspace_id}/members", response_model=list[WorkspaceMemberRead])
def list_members(workspace_id: uuid.UUID, db: DbSession, user: CurrentUser) -> list[WorkspaceMemberRead]:
    return [
        WorkspaceMemberRead(
            id=m.id, user_id=m.user_id, full_name=m.user.full_name, email=m.user.email,
            avatar_url=m.user.avatar_url, role=m.role, joined_at=m.joined_at,
        )
        for m in svc.list_members(db, workspace_id, user)
    ]