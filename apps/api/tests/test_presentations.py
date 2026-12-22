import uuid

from tests.conftest import new_client, signup


def _project(c, kind="presentation") -> str:
    return c.post("/api/v1/projects", json={"name": "Deck", "project_type": kind}).json()["id"]


def _slide(**over) -> dict:
    return {"id": str(uuid.uuid4()), "layout": "blank", "canvas_json": {"objects": [{"type": "Rect", "id": "r"}]}, "background_color": "#FFFFFF", "notes": "", "is_hidden": False, **over}


def _put(c, pid, version, slides, **over):
    body = {"base_version": version, "slide_width": 1920, "slide_height": 1080, "slides": slides, **over}
    return c.put(f"/api/v1/projects/{pid}/presentation", json=body)


def test_deck_is_created_with_one_blank_slide(client, user):
    pid = _project(client)
    res = client.get(f"/api/v1/projects/{pid}/presentation")
    assert res.status_code == 200
    deck = res.json()
    assert (deck["slide_width"], deck["slide_height"], deck["version"]) == (1920, 1080, 1)
    assert len(deck["slides"]) == 1 and deck["slides"][0]["canvas_json"]["objects"] == []
    assert client.get(f"/api/v1/projects/{pid}/presentation").json()["id"] == deck["id"]  # idempotent


def test_only_presentation_projects_have_slides(client, user):
    pid = _project(client, "poster")
    assert client.get(f"/api/v1/projects/{pid}/presentation").status_code == 400


def test_legacy_single_canvas_becomes_slide_one(client, user):
    pid = _project(client)
    legacy = {"base_version": 1, "canvas_width": 1280, "canvas_height": 720, "background_color": "#112233", "canvas_json": {"objects": [{"type": "Rect", "id": "old"}]}}
    assert client.put(f"/api/v1/projects/{pid}/design", json=legacy).status_code == 200
    deck = client.get(f"/api/v1/projects/{pid}/presentation").json()
    assert (deck["slide_width"], deck["slide_height"]) == (1280, 720)
    assert deck["slides"][0]["canvas_json"]["objects"][0]["id"] == "old" and deck["slides"][0]["background_color"] == "#112233"
    assert client.get(f"/api/v1/projects/{pid}/design").json()["canvas_json"]["objects"][0]["id"] == "old"  # untouched


def test_save_roundtrip_reorder_add_delete_and_partial_content(client, user):
    pid = _project(client)
    first = client.get(f"/api/v1/projects/{pid}/presentation").json()["slides"][0]["id"]
    a, b = _slide(notes="hello"), _slide(is_hidden=True, layout="title")
    res = _put(client, pid, 1, [a, {"id": first, "canvas_json": None}, b], slide_width=1440, slide_height=1080)
    assert res.status_code == 200 and res.json()["version"] == 2
    deck = client.get(f"/api/v1/projects/{pid}/presentation").json()
    assert [s["id"] for s in deck["slides"]] == [a["id"], first, b["id"]]
    assert deck["slide_width"] == 1440 and deck["slides"][0]["notes"] == "hello" and deck["slides"][2]["is_hidden"] and deck["slides"][2]["layout"] == "title"
    assert deck["slides"][1]["canvas_json"]["objects"] == []  # content omitted -> kept

    res = _put(client, pid, 2, [{"id": b["id"], "canvas_json": None}, {"id": a["id"], "canvas_json": {"objects": []}}])
    assert res.status_code == 200
    deck = client.get(f"/api/v1/projects/{pid}/presentation").json()
    assert [s["id"] for s in deck["slides"]] == [b["id"], a["id"]]
    assert deck["slides"][0]["canvas_json"]["objects"][0]["id"] == "r" and deck["slides"][1]["canvas_json"]["objects"] == []


def test_stale_save_conflicts_and_does_not_overwrite(client, user):
    pid = _project(client)
    first = client.get(f"/api/v1/projects/{pid}/presentation").json()["slides"][0]["id"]
    assert _put(client, pid, 1, [{"id": first, "notes": "new", "canvas_json": None}]).status_code == 200
    stale = _put(client, pid, 1, [{"id": first, "notes": "old", "canvas_json": None}])
    assert stale.status_code == 409 and stale.json()["current_version"] == 2
    assert client.get(f"/api/v1/projects/{pid}/presentation").json()["slides"][0]["notes"] == "new"


def test_validation(client, user):
    pid = _project(client)
    first = client.get(f"/api/v1/projects/{pid}/presentation").json()["slides"][0]["id"]
    assert _put(client, pid, 1, []).status_code == 422
    assert _put(client, pid, 1, [{"id": str(uuid.uuid4()), "canvas_json": None}]).status_code == 422  # new slide needs content
    assert _put(client, pid, 1, [_slide(canvas_json={"objects": [{"type": "Image", "src": "data:image/png;base64,AAAA"}]})]).status_code == 422
    assert _put(client, pid, 1, [_slide(background_color="red")]).status_code == 422
    assert _put(client, pid, 1, [_slide(layout="Bad Layout!")]).status_code == 422
    assert _put(client, pid, 1, [{"id": first, "canvas_json": None}, {"id": first, "canvas_json": None}]).status_code == 422
    assert _put(client, pid, 1, [{"id": first, "canvas_json": None}], slide_width=0).status_code == 422
    # a failed save must not bump the version
    assert client.get(f"/api/v1/projects/{pid}/presentation").json()["version"] == 1


def test_cannot_claim_another_decks_slide(client, user):
    p1, p2 = _project(client), _project(client)
    other = client.get(f"/api/v1/projects/{p2}/presentation").json()["slides"][0]["id"]
    client.get(f"/api/v1/projects/{p1}/presentation")
    assert _put(client, p1, 1, [_slide(id=other)]).status_code == 422
    assert client.get(f"/api/v1/projects/{p1}/presentation").json()["version"] == 1


def test_other_users_cannot_access(client, user):
    pid = _project(client)
    stranger = new_client()
    signup(stranger, "eve@example.com", "Eve")
    assert stranger.get(f"/api/v1/projects/{pid}/presentation").status_code == 404
    assert _put(stranger, pid, 1, [_slide()]).status_code == 404
