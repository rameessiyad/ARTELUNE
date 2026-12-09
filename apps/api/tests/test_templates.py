import copy

import pytest

from app.db.session import get_session_factory
from app.models import Template, TemplateCategory
from app.seeds.seed_templates import seed
from app.seeds.template_data import TEMPLATES
from tests.conftest import new_client, signup


@pytest.fixture
def seeded(client, user):
    with get_session_factory()() as db:
        seed(db)
    return client


def _list(c, **params):
    res = c.get("/api/v1/templates", params=params)
    assert res.status_code == 200, res.text
    return res.json()


def test_seed_is_idempotent(seeded):
    with get_session_factory()() as db:
        assert seed(db) == (0, 0, len(TEMPLATES))  # second run creates nothing
        assert seed(db, refresh=True) == (0, len(TEMPLATES), 0)
        assert db.query(Template).count() == len(TEMPLATES)
    assert _list(seeded)["total"] == len(TEMPLATES)


def test_templates_contain_real_fabric_objects_and_thumbnails(seeded):
    with get_session_factory()() as db:
        for t in db.query(Template).all():
            objs = t.serialized_canvas_json["objects"]
            assert len(objs) >= 5 and {o["type"] for o in objs} <= {"Rect", "Circle", "Triangle", "Textbox"}
            assert any(o["type"] == "Textbox" for o in objs) and all(o["id"] and o["name"] for o in objs)
            assert t.thumbnail_url and t.thumbnail_url.endswith(".svg")
    first = _list(seeded)["items"][0]
    res = new_client().get(first["thumbnail_url"])
    assert res.status_code == 200 and res.headers["content-type"] == "image/svg+xml" and b"<svg" in res.content
    assert b"script" not in res.content.lower()


def test_listing_requires_authentication(seeded):
    assert new_client().get("/api/v1/templates").status_code == 401
    assert new_client().get("/api/v1/templates/categories").status_code == 401


def test_list_does_not_ship_canvas_json(seeded):
    item = _list(seeded)["items"][0]
    assert "serialized_canvas_json" not in item and "canvas_json" not in item
    assert {"name", "category", "category_label", "canvas_width", "canvas_height", "thumbnail_url", "is_favorite"} <= item.keys()


def test_search_filter_sort_and_pagination(seeded):
    assert {t["name"] for t in _list(seeded, q="thumbnail")["items"]} >= {"Bold Video Thumbnail", "Tutorial Thumbnail"}
    assert _list(seeded, q="zzzz-nothing")["total"] == 0
    assert _list(seeded, q="%")["total"] == 0  # wildcard is literal
    cat = _list(seeded, category="youtube_thumbnail")
    assert cat["total"] == 2 and all(t["category"] == "youtube_thumbnail" and (t["canvas_width"], t["canvas_height"]) == (1280, 720) for t in cat["items"])
    names = [t["name"] for t in _list(seeded, sort="name", limit=60)["items"]]
    assert names == sorted(names, key=str.lower)
    p1, p2 = _list(seeded, limit=5, offset=0), _list(seeded, limit=5, offset=5)
    assert len(p1["items"]) == 5 and p1["total"] == p2["total"] == len(TEMPLATES)
    assert not {t["id"] for t in p1["items"]} & {t["id"] for t in p2["items"]}
    assert seeded.get("/api/v1/templates", params={"category": "bogus"}).status_code == 422
    assert seeded.get("/api/v1/templates", params={"limit": 500}).status_code == 422


def test_categories_cover_all_requested_types(seeded):
    cats = {c["category"]: c for c in seeded.get("/api/v1/templates/categories").json()}
    assert set(cats) == {c.value for c in TemplateCategory} and len(cats) == 10
    assert cats["social_post"]["count"] == 3 and cats["custom"]["count"] == 0
    assert all(cats[k]["count"] >= 1 for k in cats if k != "custom")


def test_unpublished_templates_are_hidden_everywhere(seeded):
    tid = _list(seeded)["items"][0]["id"]
    with get_session_factory()() as db:
        db.get(Template, tid).is_published = False
        db.commit()
    assert _list(seeded)["total"] == len(TEMPLATES) - 1
    assert seeded.get(f"/api/v1/templates/{tid}").status_code == 404
    assert seeded.post(f"/api/v1/templates/{tid}/favorite").status_code == 404
    assert seeded.post(f"/api/v1/templates/{tid}/use").status_code == 404


def test_preview_data(seeded):
    t = _list(seeded, q="Product Announcement")["items"][0]
    detail = seeded.get(f"/api/v1/templates/{t['id']}").json()
    assert detail["name"] == "Modern Product Announcement" and detail["description"] and (detail["canvas_width"], detail["canvas_height"]) == (1080, 1080)
    assert seeded.get("/api/v1/templates/00000000-0000-0000-0000-000000000000").status_code == 404
    assert seeded.get("/api/v1/templates/not-a-uuid").status_code == 422


def test_favorites_are_per_user_and_idempotent(seeded):
    items = _list(seeded)["items"]
    a, b = items[0]["id"], items[1]["id"]
    assert seeded.post(f"/api/v1/templates/{a}/favorite").json()["is_favorite"] is True
    assert seeded.post(f"/api/v1/templates/{a}/favorite").status_code == 200  # double favorite is a no-op
    seeded.post(f"/api/v1/templates/{b}/favorite")
    favs = seeded.get("/api/v1/templates/favorites").json()
    assert favs["total"] == 2 and all(t["is_favorite"] for t in favs["items"])
    assert {t["id"]: t["is_favorite"] for t in _list(seeded)["items"]}[a] is True

    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    assert other.get("/api/v1/templates/favorites").json()["total"] == 0  # not shared between users
    assert all(not t["is_favorite"] for t in other.get("/api/v1/templates").json()["items"])

    assert seeded.delete(f"/api/v1/templates/{a}/favorite").json()["is_favorite"] is False
    assert seeded.delete(f"/api/v1/templates/{a}/favorite").status_code == 200  # idempotent
    assert [t["id"] for t in seeded.get("/api/v1/templates/favorites").json()["items"]] == [b]
    pop = _list(seeded, sort="popular")["items"]
    assert pop[0]["id"] == b  # most-favorited first


def test_favorite_requires_csrf(seeded):
    tid = _list(seeded)["items"][0]["id"]
    del seeded.headers["X-CSRF-Token"]
    assert seeded.post(f"/api/v1/templates/{tid}/favorite").status_code == 403


def test_use_template_creates_independent_project_and_design(seeded):
    t = _list(seeded, q="Product Announcement")["items"][0]
    with get_session_factory()() as db:
        original = copy.deepcopy(db.get(Template, t["id"]).serialized_canvas_json)
    res = seeded.post(f"/api/v1/templates/{t['id']}/use", json={})
    assert res.status_code == 201, res.text
    body = res.json()
    project, design = body["project"], body["design"]
    assert project["name"] == "Modern Product Announcement" and project["workspace_id"] == design["workspace_id"]
    assert (design["canvas_width"], design["canvas_height"], design["version"]) == (1080, 1080, 1)
    assert design["canvas_json"] == original and design["project_id"] == project["id"]
    # the editor opens it like any other project
    assert seeded.get(f"/api/v1/projects/{project['id']}/design").json()["id"] == design["id"]

    # editing the copy must not touch the template, and a second copy is independent of the first
    edited = copy.deepcopy(design["canvas_json"])
    edited["objects"][0]["fill"] = "#FF0000"
    assert seeded.put(f"/api/v1/projects/{project['id']}/design", json={
        "base_version": 1, "canvas_json": edited, "canvas_width": 1080, "canvas_height": 1080, "background_color": "#FFFFFF"}).status_code == 200
    with get_session_factory()() as db:
        assert db.get(Template, t["id"]).serialized_canvas_json == original
    second = seeded.post(f"/api/v1/templates/{t['id']}/use", json={"name": "My launch post"}).json()
    assert second["project"]["id"] != project["id"] and second["project"]["name"] == "My launch post"
    assert second["design"]["canvas_json"] == original


def test_use_template_without_body_uses_default_workspace(seeded):
    tid = _list(seeded)["items"][0]["id"]
    res = seeded.post(f"/api/v1/templates/{tid}/use")
    ws = seeded.get("/api/v1/workspaces").json()[0]["id"]
    assert res.status_code == 201 and res.json()["project"]["workspace_id"] == ws
    assert seeded.get("/api/v1/projects", params={"workspace_id": ws}).json()["total"] == 1


def test_use_template_enforces_auth_workspace_and_validation(seeded):
    tid = _list(seeded)["items"][0]["id"]
    assert new_client().post(f"/api/v1/templates/{tid}/use").status_code in (401, 403)
    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    foreign_ws = seeded.get("/api/v1/workspaces").json()[0]["id"]
    assert other.post(f"/api/v1/templates/{tid}/use", json={"workspace_id": foreign_ws}).status_code == 404  # not a member
    assert other.get("/api/v1/projects").json()["total"] == 0  # nothing was created
    assert seeded.post(f"/api/v1/templates/{tid}/use", json={"name": ""}).status_code == 422
    assert seeded.post(f"/api/v1/templates/{tid}/use", json={"workspace_id": "nope"}).status_code == 422


def test_corrupt_template_fails_cleanly_without_creating_a_project(seeded):
    tid = _list(seeded)["items"][0]["id"]
    with get_session_factory()() as db:
        t = db.get(Template, tid)
        t.serialized_canvas_json = {"objects": [{"type": "Image", "src": "data:image/png;base64,AAAA"}]}
        db.commit()
    assert seeded.post(f"/api/v1/templates/{tid}/use").status_code == 422
    assert seeded.get("/api/v1/projects").json()["total"] == 0  # transaction left nothing behind
