import uuid

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.presentation import PresentationRead, PresentationSaved, PresentationUpdate, SlideRead
from app.services import presentation_service as svc

router = APIRouter(prefix="/projects/{project_id}/presentation", tags=["presentations"])


def _read(db: DbSession, deck) -> PresentationRead:
    return PresentationRead(
        id=deck.id, project_id=deck.project_id, workspace_id=deck.workspace_id, slide_width=deck.slide_width,
        slide_height=deck.slide_height, version=deck.version, created_at=deck.created_at, updated_at=deck.updated_at,
        slides=[SlideRead.model_validate(s, from_attributes=True) for s in svc.slides_of(db, deck.id)],
    )


@router.get("", response_model=PresentationRead)
def get_presentation(project_id: uuid.UUID, db: DbSession, user: CurrentUser) -> PresentationRead:
    """The deck with all slides (created on first open; a legacy single-canvas design becomes slide 1)."""
    return _read(db, svc.get_or_create(db, project_id, user))


@router.put("", response_model=PresentationSaved)
def save_presentation(project_id: uuid.UUID, data: PresentationUpdate, db: DbSession, user: CurrentUser) -> PresentationSaved:
    """Save the deck. 409 if `base_version` is stale. Slides without `canvas_json` keep their stored content."""
    deck = svc.save(db, project_id, user, data)
    return PresentationSaved(version=deck.version, updated_at=deck.updated_at)
