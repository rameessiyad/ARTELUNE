"""Idempotent starter-template seeding.

    python -m app.seeds.seed_templates            # insert any missing templates (never duplicates; safe to re-run)
    python -m app.seeds.seed_templates --refresh  # also overwrite existing seeded templates with the current definitions

Matching is by `slug`, so re-running never creates duplicates. Without --refresh existing rows are left
untouched, which keeps any later admin edits intact.
"""
import hashlib
import json
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_session_factory
from app.models import Template
from app.seeds.template_data import TEMPLATES, TemplateSeed
from app.seeds.thumbnail import render_svg
from app.services.storage import get_storage


def _store_thumbnail(seed: TemplateSeed) -> str:
    svg = render_svg(seed.canvas, seed.width, seed.height, seed.background)
    # Content-addressed key: changed designs get a new URL, so immutable caching never serves a stale thumbnail.
    key = hashlib.sha256(seed.slug.encode() + svg).hexdigest()[:32] + ".svg"
    storage = get_storage()
    if not storage.exists(key):
        storage.save(key, svg)
    return storage.public_url(key)


def seed(db: Session, refresh: bool = False) -> tuple[int, int, int]:
    """Returns (created, updated, skipped)."""
    existing = {t.slug: t for t in db.scalars(select(Template))}
    created = updated = skipped = 0
    for s in TEMPLATES:
        row = existing.get(s.slug)
        if row is not None and not refresh:
            skipped += 1
            continue
        thumb = _store_thumbnail(s)
        if row is None:
            db.add(Template(
                slug=s.slug, name=s.name, description=s.description, category=s.category, thumbnail_url=thumb, canvas_width=s.width,
                canvas_height=s.height, background_color=s.background, serialized_canvas_json=s.canvas, is_published=True,
            ))
            created += 1
        else:
            old_thumb = row.thumbnail_url
            row.name, row.description, row.category, row.thumbnail_url = s.name, s.description, s.category, thumb
            row.canvas_width, row.canvas_height, row.background_color, row.serialized_canvas_json = s.width, s.height, s.background, s.canvas
            if old_thumb and old_thumb != thumb:
                try:
                    get_storage().delete(old_thumb.rsplit("/", 1)[-1])
                except Exception:  # noqa: BLE001 - stale thumbnail cleanup is best-effort
                    pass
            updated += 1
    db.commit()
    return created, updated, skipped


def main() -> None:
    with get_session_factory()() as db:
        created, updated, skipped = seed(db, refresh="--refresh" in sys.argv)
    print(json.dumps({"created": created, "updated": updated, "skipped": skipped, "total_definitions": len(TEMPLATES)}))


if __name__ == "__main__":
    main()
