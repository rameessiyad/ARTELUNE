from tests.conftest import new_client, signup


def _project(c) -> str:
    return c.post("/api/v1/projects", json={"name": "Poster"}).json()["id"]


def _payload(version: int, objects=None, **over) -> dict:
    body = {
        "base_version": version, "canvas_width": 1080, "canvas_height": 1080, "background_color": "#FFFFFF",
        "canvas_json": {"version": "6.9.1", "objects": objects if objects is not None else [{"type": "Rect", "id": "a", "left": 10}]},
    }
    return {**body, **over}


def test_document_is_created_on_first_open_with_defaults(client, user):
    pid = _project(client)
    res = client.get(f"/api/v1/projects/{pid}/design")
    assert res.status_code == 200
    doc = res.json()
    assert (doc["canvas_width"], doc["canvas_height"], doc["version"]) == (1080, 1080, 1)
    assert doc["canvas_json"]["objects"] == [] and doc["project_id"] == pid
    assert client.get(f"/api/v1/projects/{pid}/design").json()["id"] == doc["id"]  # idempotent, one doc per project


def test_save_persists_roundtrip_and_bumps_version(client, user):
    pid = _project(client)
    res = client.put(f"/api/v1/projects/{pid}/design", json=_payload(1, canvas_width=1920, background_color="transparent"))
    assert res.status_code == 200 and res.json()["version"] == 2
    again = client.get(f"/api/v1/projects/{pid}/design").json()
    assert again["canvas_json"]["objects"][0]["id"] == "a" and again["canvas_width"] == 1920 and again["background_color"] == "transparent"


def test_stale_save_is_rejected_and_does_not_overwrite(client, user):
    pid = _project(client)
    assert client.put(f"/api/v1/projects/{pid}/design", json=_payload(1, [{"type": "Rect", "id": "new"}])).status_code == 200
    stale = client.put(f"/api/v1/projects/{pid}/design", json=_payload(1, [{"type": "Rect", "id": "old"}]))
    assert stale.status_code == 409 and stale.json()["current_version"] == 2
    assert client.get(f"/api/v1/projects/{pid}/design").json()["canvas_json"]["objects"][0]["id"] == "new"


def test_save_validation(client, user):
    pid = _project(client)
    url = f"/api/v1/projects/{pid}/design"
    assert client.put(url, json=_payload(1, [{"type": "Image", "src": "data:image/png;base64,AAAA"}])).status_code == 422
    assert client.put(url, json=_payload(1, background_color="red")).status_code == 422
    assert client.put(url, json=_payload(1, canvas_width=0)).status_code == 422
    assert client.put(url, json=_payload(1, canvas_width=99999)).status_code == 422
    assert client.put(url, json=_payload(1, [{"type": "Rect"}] * 2001)).status_code == 422


def test_save_touches_project_updated_at(client, user):
    pid = _project(client)
    before = client.get(f"/api/v1/projects/{pid}").json()["updated_at"]
    client.put(f"/api/v1/projects/{pid}/design", json=_payload(1))
    assert client.get(f"/api/v1/projects/{pid}").json()["updated_at"] > before


def test_other_users_cannot_read_or_write_a_design(client, user):
    pid = _project(client)
    client.get(f"/api/v1/projects/{pid}/design")
    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    assert other.get(f"/api/v1/projects/{pid}/design").status_code == 404
    assert other.put(f"/api/v1/projects/{pid}/design", json=_payload(1)).status_code == 404
    anon = new_client()
    assert anon.get(f"/api/v1/projects/{pid}/design").status_code == 401


def test_design_requires_csrf(client, user):
    pid = _project(client)
    del client.headers["X-CSRF-Token"]
    assert client.put(f"/api/v1/projects/{pid}/design", json=_payload(1)).status_code == 403