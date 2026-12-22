import uuid

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ServiceError
from app.models import DesignDocument, Presentation, Project, ProjectType, Slide, User
from app.schemas.presentation import PresentationUpdate
from app.services import project_service

DEFAULT_WIDTH, DEFAULT_HEIGHT = 1920, 1080


def _by_project(db: Session, project_id: uuid.UUID) -> Presentation | None:
    return db.scalar(select(Presentation).where(Presentation.project_id == project_id))


def _require_presentation(project: Project) -> None:
    if project.project_type != ProjectType.PRESENTATION:
        raise ServiceError(400, "Only presentation projects have slides")


def slides_of(db: Session, presentation_id: uuid.UUID) -> list[Slide]:
    return list(db.scalars(select(Slide).where(Slide.presentation_id == presentation_id).order_by(Slide.position)))


def get_or_create(db: Session, project_id: uuid.UUID, user: User) -> Presentation:
    """Returns the project's deck, creating it on first open.

    Backward compatibility: a presentation project made before slides existed may already have a single-canvas
    design document with content. That canvas becomes slide 1 (the old document is left untouched).
    """
    project, _ = project_service.get_project(db, project_id, user)
    _require_presentation(project)
    deck = _by_project(db, project.id)
    if deck is not None:
        return deck

    legacy = db.scalar(select(DesignDocument).where(DesignDocument.project_id == project.id))
    has_content = legacy is not None and bool((legacy.canvas_json or {}).get("objects"))
    deck = Presentation(
        project_id=project.id,
        workspace_id=project.workspace_id,
        slide_width=legacy.canvas_width if has_content else DEFAULT_WIDTH,
        slide_height=legacy.canvas_height if has_content else DEFAULT_HEIGHT,
    )
    try:
        db.add(deck)
        db.flush()
        db.add(
            Slide(
                presentation_id=deck.id,
                position=0,
                layout="blank",
                canvas_json=legacy.canvas_json if has_content else {"objects": []},
                background_color=legacy.background_color if has_content else "#FFFFFF",
            )
        )
        db.commit()
    except IntegrityError:  # two tabs opened the editor at once
        db.rollback()
        existing = _by_project(db, project.id)
        if existing is None:
            raise
        return existing
    db.refresh(deck)
    return deck


def save(db: Session, project_id: uuid.UUID, user: User, data: PresentationUpdate) -> Presentation:
    """Atomic, optimistic-concurrency save of the whole deck structure plus the slides whose content changed."""
    deck = get_or_create(db, project_id, user)
    result = db.execute(
        update(Presentation)
        .where(Presentation.id == deck.id, Presentation.version == data.base_version)  # atomic compare-and-set
        .values(slide_width=data.slide_width, slide_height=data.slide_height, version=Presentation.version + 1, updated_at=func.now())
    )
    if result.rowcount == 0:
        db.rollback()
        current = db.scalar(select(Presentation.version).where(Presentation.id == deck.id))
        raise ServiceError(409, "This presentation was changed elsewhere. Reload to get the latest version.", {"current_version": current})

    existing = {s.id: s for s in slides_of(db, deck.id)}
    incoming_ids = {s.id for s in data.slides}
    try:
        for slide in existing.values():
            if slide.id not in incoming_ids:
                db.delete(slide)
        foreign = db.scalars(select(Slide.id).where(Slide.id.in_(incoming_ids), Slide.presentation_id != deck.id)).first()
        if foreign is not None:  # ids are client-generated; never let one deck claim another's slide
            raise ServiceError(422, "Invalid slide id")
        for position, item in enumerate(data.slides):
            slide = existing.get(item.id)
            if slide is None:
                if item.canvas_json is None:
                    raise ServiceError(422, "New slides must include their content")
                slide = Slide(id=item.id, presentation_id=deck.id, canvas_json=item.canvas_json)
                db.add(slide)
            elif item.canvas_json is not None:
                slide.canvas_json = item.canvas_json
            slide.position = position
            slide.layout = item.layout
            slide.background_color = item.background_color
            slide.notes = item.notes
            slide.is_hidden = item.is_hidden
        db.execute(update(Project).where(Project.id == project_id).values(updated_at=func.now()))
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(deck)
    return deck
