import uuid

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ServiceError
from app.models import DesignDocument, Project, User
from app.schemas.design import DesignUpdate
from app.services import project_service


def _by_project(db: Session, project_id: uuid.UUID) -> DesignDocument | None:
    return db.scalar(select(DesignDocument).where(DesignDocument.project_id == project_id))


def get_or_create(db: Session, project_id: uuid.UUID, user: User) -> DesignDocument:
    """Returns the project's design document, creating an empty one on first open.

    Lazy creation means projects made before the editor existed keep working.
    Project access is verified first (non-members get 404).
    """
    project, _ = project_service.get_project(db, project_id, user)
    doc = _by_project(db, project.id)
    if doc is not None:
        return doc
    doc = DesignDocument(project_id=project.id, workspace_id=project.workspace_id, canvas_json={"objects": []})
    try:
        db.add(doc)
        db.commit()
    except IntegrityError:  # two tabs opened the editor at once
        db.rollback()
        existing = _by_project(db, project.id)
        if existing is None:
            raise
        return existing
    db.refresh(doc)
    return doc


def save(db: Session, project_id: uuid.UUID, user: User, data: DesignUpdate) -> DesignDocument:
    """Optimistic-concurrency save: succeeds only if `base_version` is still current."""
    doc = get_or_create(db, project_id, user)
    result = db.execute(
        update(DesignDocument)
        .where(DesignDocument.id == doc.id, DesignDocument.version == data.base_version)  # atomic compare-and-set
        .values(
            canvas_json=data.canvas_json,
            canvas_width=data.canvas_width,
            canvas_height=data.canvas_height,
            background_color=data.background_color,
            version=DesignDocument.version + 1,
            updated_at=func.now(),
        )
    )
    if result.rowcount == 0:
        db.rollback()
        current = db.scalar(select(DesignDocument.version).where(DesignDocument.id == doc.id))
        raise ServiceError(409, "This design was changed elsewhere. Reload to get the latest version.", {"current_version": current})
    db.execute(update(Project).where(Project.id == project_id).values(updated_at=func.now()))
    db.commit()
    db.refresh(doc)
    return doc