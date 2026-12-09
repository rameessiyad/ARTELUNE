import io
from pathlib import Path

from app.services.storage import get_storage
from tests.conftest import make_jpeg, make_png, new_client, signup


def _ws(c) -> str:
    return c.get("/api/v1/workspaces").json()[0]["id"]


def _up(c, ws, name="a.png", data=None, folder_id=None):
    data = data or make_png()
    ctype = "image/jpeg" if name.endswith(("jpg", "jpeg")) else "image/png"
    res = c.post(f"/api/v1/workspaces/{ws}/assets", files={"file": (name, io.BytesIO(data), ctype)}, data={"folder_id": folder_id} if folder_id else None)
    assert res.status_code == 201, res.text
    return res.json()


def _other():
    c = new_client()
    signup(c, "grace@example.com", "Grace Hopper")
    return c


def test_list_search_filter_sort_and_paginate(client, user):
    ws = _ws(client)
    _up(client, ws, "banana.png")
    _up(client, ws, "apple.jpg", make_jpeg())
    _up(client, ws, "cherry_pie.png")
    url = f"/api/v1/workspaces/{ws}/assets"
    assert [a["name"] for a in client.get(url, params={"q": "an"}).json()["items"]] == ["banana.png"]
    assert client.get(url, params={"q": "%"}).json()["total"] == 0  # LIKE wildcards are escaped
    assert client.get(url, params={"q": "_"}).json()["total"] == 1  # only the literal underscore matches
    assert [a["name"] for a in client.get(url, params={"file_type": "jpg"}).json()["items"]] == ["apple.jpg"]
    assert [a["name"] for a in client.get(url, params={"sort": "name"}).json()["items"]] == ["apple.jpg", "banana.png", "cherry_pie.png"]
    assert [a["name"] for a in client.get(url, params={"sort": "oldest"}).json()["items"]][0] == "banana.png"
    page = client.get(url, params={"limit": 2, "offset": 2, "sort": "name"}).json()
    assert page["total"] == 3 and [a["name"] for a in page["items"]] == ["cherry_pie.png"]
    assert client.get(url, params={"file_type": "gif"}).status_code == 422


def test_rename_favorite_and_details(client, user):
    ws = _ws(client)
    a = _up(client, ws)
    url = f"/api/v1/workspaces/{ws}/assets/{a['id']}"
    res = client.patch(url, json={"name": "  Hero image  ", "is_favorite": True})
    assert res.status_code == 200 and res.json()["name"] == "Hero image" and res.json()["is_favorite"] is True
    assert res.json()["original_filename"] == "a.png"  # the original name is kept
    assert client.get(url).json()["is_favorite"] is True
    assert client.get(f"/api/v1/workspaces/{ws}/assets", params={"favorites": True}).json()["total"] == 1
    assert client.patch(url, json={"name": "   "}).status_code == 422
    assert client.patch(url, json={"name": "a/b"}).status_code == 422
    assert client.patch(url, json={"name": None}).status_code == 422
    assert client.patch(url, json={"is_favorite": None}).status_code == 422


def test_delete_removes_row_and_stored_file(client, user):
    ws = _ws(client)
    a = _up(client, ws)
    key = a["asset_url"].rsplit("/", 1)[1]
    assert get_storage().exists(key)
    assert client.delete(f"/api/v1/workspaces/{ws}/assets/{a['id']}").status_code == 204
    assert not get_storage().exists(key)  # no orphaned bytes
    assert client.get(f"/api/v1/workspaces/{ws}/assets/{a['id']}").status_code == 404
    assert client.get(a["asset_url"]).status_code == 404


def test_folder_crud_and_moving_assets(client, user):
    ws = _ws(client)
    f = client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "Logos"})
    assert f.status_code == 201
    fid = f.json()["id"]
    assert client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "logos"}).status_code == 409  # case-insensitive duplicate
    assert client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "Sub", "parent_folder_id": fid}).status_code == 201

    a = _up(client, ws)
    moved = client.patch(f"/api/v1/workspaces/{ws}/assets/{a['id']}", json={"folder_id": fid})
    assert moved.json()["folder_id"] == fid
    inside = client.get(f"/api/v1/workspaces/{ws}/assets", params={"folder_id": fid}).json()
    assert inside["total"] == 1
    assert client.get(f"/api/v1/workspaces/{ws}/assets", params={"root_only": True}).json()["total"] == 0
    folders = {x["name"]: x for x in client.get(f"/api/v1/workspaces/{ws}/asset-folders").json()}
    assert folders["Logos"]["asset_count"] == 1

    assert client.patch(f"/api/v1/workspaces/{ws}/asset-folders/{fid}", json={"name": "Brand logos"}).json()["name"] == "Brand logos"
    # back to root, then into a folder at upload time
    assert client.patch(f"/api/v1/workspaces/{ws}/assets/{a['id']}", json={"folder_id": None}).json()["folder_id"] is None
    b = _up(client, ws, "b.png", folder_id=fid)
    assert b["folder_id"] == fid


def test_deleting_a_folder_never_deletes_its_assets(client, user):
    ws = _ws(client)
    parent = client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "Parent"}).json()["id"]
    child = client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "Child", "parent_folder_id": parent}).json()["id"]
    a = _up(client, ws, folder_id=child)
    assert client.delete(f"/api/v1/workspaces/{ws}/asset-folders/{parent}").status_code == 204
    assert client.get(f"/api/v1/workspaces/{ws}/asset-folders").json() == []  # subfolder went with it
    again = client.get(f"/api/v1/workspaces/{ws}/assets/{a['id']}").json()
    assert again["folder_id"] is None  # asset survived at the root
    assert get_storage().exists(a["asset_url"].rsplit("/", 1)[1])


def test_other_workspaces_cannot_touch_assets_or_folders(client, user):
    ws = _ws(client)
    a = _up(client, ws)
    folder = client.post(f"/api/v1/workspaces/{ws}/asset-folders", json={"name": "Private"}).json()["id"]
    other = _other()
    ows = _ws(other)
    base, obase = f"/api/v1/workspaces/{ws}", f"/api/v1/workspaces/{ows}"
    # not a member of ws: everything is 404 (existence isn't revealed)
    assert other.get(f"{base}/assets/{a['id']}").status_code == 404
    assert other.patch(f"{base}/assets/{a['id']}", json={"name": "x"}).status_code == 404
    assert other.delete(f"{base}/assets/{a['id']}").status_code == 404
    assert other.get(f"{base}/asset-folders").status_code == 404
    assert other.delete(f"{base}/asset-folders/{folder}").status_code == 404
    # own workspace but someone else's asset/folder ids: also 404, and no cross-workspace links
    assert other.get(f"{obase}/assets/{a['id']}").status_code == 404
    assert other.delete(f"{obase}/assets/{a['id']}").status_code == 404
    assert other.patch(f"{obase}/asset-folders/{folder}", json={"name": "x"}).status_code == 404
    mine = _up(other, ows, "mine.png")
    assert other.patch(f"{obase}/assets/{mine['id']}", json={"folder_id": folder}).status_code == 404
    assert other.post(f"{obase}/assets", files={"file": ("a.png", io.BytesIO(make_png()), "image/png")}, data={"folder_id": folder}).status_code == 404
    assert other.post(f"{obase}/asset-folders", json={"name": "Z", "parent_folder_id": folder}).status_code == 404
    assert client.get(f"{base}/assets/{a['id']}").status_code == 200  # untouched


def test_only_uploader_or_admin_can_delete(client, user):
    from sqlalchemy import text
    from app.db.session import get_engine
    ws = _ws(client)
    a = _up(client, ws)
    other = _other()
    uid = other.get("/api/v1/auth/me").json()["user"]["id"]
    with get_engine().begin() as conn:
        conn.execute(text("INSERT INTO workspace_members (id, workspace_id, user_id, role) VALUES (gen_random_uuid(), :w, :u, 'member')"), {"w": ws, "u": uid})
    assert other.get(f"/api/v1/workspaces/{ws}/assets/{a['id']}").status_code == 200  # members can browse and reuse
    assert other.delete(f"/api/v1/workspaces/{ws}/assets/{a['id']}").status_code == 403
    assert client.delete(f"/api/v1/workspaces/{ws}/assets/{a['id']}").status_code == 204  # owner may


def test_asset_endpoints_require_csrf(client, user):
    ws = _ws(client)
    a = _up(client, ws)
    del client.headers["X-CSRF-Token"]
    assert client.patch(f"/api/v1/workspaces/{ws}/assets/{a['id']}", json={"name": "x"}).status_code == 403
    assert client.delete(f"/api/v1/workspaces/{ws}/asset-folders/{a['id']}").status_code == 403
