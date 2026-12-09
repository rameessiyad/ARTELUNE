import copy
import uuid

from pydantic import ValidationError
from sqlalchemy import exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ServiceError
from app.models import DesignDocument, Project, ProjectType, Template, TemplateCategory, TemplateFavorite, User
from app.schemas.design import DesignUpdate
from app.schemas.template import CATEGORY_LABELS, CategoryRead, TemplateRead, TemplateUse
from app.services import workspace_service as ws

# Which project type a design created from each template category is filed under.
_PROJECT_TYPE = {
    TemplateCategory.SOCIAL_POST: ProjectType.SOCIAL_MEDIA,
    TemplateCategory.INSTAGRAM_STORY: ProjectType.SOCIAL_MEDIA,
    TemplateCategory.YOUTUBE_THUMBNAIL: ProjectType.SOCIAL_MEDIA,
    TemplateCategory.POSTER: ProjectType.POSTER,
    TemplateCategory.INVITATION: ProjectType.POSTER,
    TemplateCategory.PRESENTATION: ProjectType.PRESENTATION,
    TemplateCategory.LOGO: ProjectType.LOGO,
}


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _read(t: Template, is_favorite: bool) -> TemplateRead:
    return TemplateRead(
        id=t.id, name=t.name, slug=t.slug, description=t.description, category=t.category,
        category_label=CATEGORY_LABELS[t.category], thumbnail_url=t.thumbnail_url, canvas_width=t.canvas_width,
        canvas_height=t.canvas_height, is_favorite=is_favorite, created_at=t.created_at,
    )


def _fav_exists(user: User):
    return exists().where(TemplateFavorite.template_id == Template.id, TemplateFavorite.user_id == user.id)


def list_templates(
    db: Session, user: User, *, q: str | None, category: TemplateCategory | None, favorites_only: bool, sort: str, limit: int, offset: int,
) -> tuple[list[TemplateRead], int]:
    fav = _fav_exists(user)
    query = select(Template, fav.label("is_fav")).where(Template.is_published.is_(True))
    if category:
        query = query.where(Template.category == category)
    if favorites_only:
        query = query.where(fav)
    if q and q.strip():
        pattern = f"%{_escape_like(q.strip())}%"
        query = query.where(Template.name.ilike(pattern, escape="\\") | Template.description.ilike(pattern, escape="\\"))
    total = db.scalar(select(func.count()).select_from(query.with_only_columns(Template.id).subquery())) or 0
    if sort == "popular":
        pop = select(func.count()).where(TemplateFavorite.template_id == Template.id).scalar_subquery()
        order = (pop.desc(), Template.created_at.desc(), Template.id)
    else:
        order = {
            "newest": (Template.created_at.desc(), Template.id),
            "oldest": (Template.created_at.asc(), Template.id),
            "name": (func.lower(Template.name).asc(), Template.id),
        }[sort]
    rows = db.execute(query.order_by(*order).limit(limit).offset(offset)).all()
    return [_read(t, bool(f)) for t, f in rows], total


def list_categories(db: Session) -> list[CategoryRead]:
    counts = dict(db.execute(select(Template.category, func.count()).where(Template.is_published.is_(True)).group_by(Template.category)).all())
    return [CategoryRead(category=c, label=label, count=counts.get(c, 0)) for c, label in CATEGORY_LABELS.items()]


def _published(db: Session, template_id: uuid.UUID) -> Template:
    t = db.get(Template, template_id)
    if t is None or not t.is_published:
        raise ServiceError(404, "Template not found")
    return t


def get_template(db: Session, template_id: uuid.UUID, user: User) -> TemplateRead:
    t = _published(db, template_id)
    return _read(t, db.scalar(select(_fav_exists(user).where(Template.id == t.id))) or False)


def set_favorite(db: Session, template_id: uuid.UUID, user: User, value: bool) -> TemplateRead:
    """Idempotent: favoriting twice or un-favoriting a non-favorite is a no-op."""
    t = _published(db, template_id)
    existing = db.scalar(select(TemplateFavorite).where(TemplateFavorite.user_id == user.id, TemplateFavorite.template_id == t.id))
    if value and existing is None:
        try:
            db.add(TemplateFavorite(user_id=user.id, template_id=t.id))
            db.commit()
        except IntegrityError:  # concurrent double-click
            db.rollback()
    elif not value and existing is not None:
        db.delete(existing)
        db.commit()
    return _read(t, value)


def use_template(db: Session, template_id: uuid.UUID, user: User, data: TemplateUse) -> tuple[Project, DesignDocument]:
    """Creates a NEW project + design document from a deep copy of the template. The template is never modified."""
    t = _published(db, template_id)
    workspace_id = data.workspace_id or ws.default_workspace_id(db, user)
    ws.require_membership(db, workspace_id, user)

    canvas = copy.deepcopy(t.serialized_canvas_json)
    try:  # same rules as a normal save: size limits, no embedded base64 images, valid dimensions
        DesignUpdate(
            base_version=1, canvas_json=canvas, canvas_width=t.canvas_width, canvas_height=t.canvas_height, background_color=t.background_color,
        )
    except ValidationError:
        raise ServiceError(422, "This template is unavailable right now") from None

    project = Project(
        workspace_id=workspace_id, created_by=user.id, name=data.name or t.name, description=t.description or None,
        project_type=_PROJECT_TYPE.get(t.category, ProjectType.CUSTOM), thumbnail_url=t.thumbnail_url,
    )
    db.add(project)
    db.flush()
    doc = DesignDocument(
        project_id=project.id, workspace_id=workspace_id, canvas_width=t.canvas_width, canvas_height=t.canvas_height,
        background_color=t.background_color, canvas_json=canvas,
    )
    db.add(doc)
    db.commit()  # one transaction: both rows exist or neither does
    db.refresh(project)
    db.refresh(doc)
    return project, doc
