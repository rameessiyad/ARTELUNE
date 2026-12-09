from tests.conftest import new_client, signup


def _ws_id(c):
    return c.get("/api/v1/workspaces").json()[0]["id"]


def test_update_workspace_and_list_members(client, user):
    ws = _ws_id(client)
    res = client.patch(f"/api/v1/workspaces/{ws}", json={"name": "Studio Ada", "description": "Our home"})
    assert res.status_code == 200 and res.json()["name"] == "Studio Ada"
    members = client.get(f"/api/v1/workspaces/{ws}/members").json()
    assert [m["role"] for m in members] == ["owner"] and "hashed_password" not in str(members)


def test_cannot_access_another_users_workspace(client, user):
    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    ws = _ws_id(client)
    assert other.get(f"/api/v1/workspaces/{ws}").status_code == 404
    assert other.get(f"/api/v1/workspaces/{ws}/members").status_code == 404
    assert other.patch(f"/api/v1/workspaces/{ws}", json={"name": "Hacked"}).status_code == 404
    assert other.get("/api/v1/projects", params={"workspace_id": ws}).status_code == 404
    assert other.post("/api/v1/projects", json={"name": "Sneaky", "workspace_id": ws}).status_code == 404


def test_project_crud_filter_and_search(client, user):
    created = client.post("/api/v1/projects", json={"name": "Summer Launch", "project_type": "social_media", "description": "IG posts"})
    assert created.status_code == 201
    pid = created.json()["id"]
    client.post("/api/v1/projects", json={"name": "Brand Mark", "project_type": "logo"})

    assert client.get("/api/v1/projects").json()["total"] == 2
    assert client.get("/api/v1/projects", params={"project_type": "logo"}).json()["total"] == 1
    assert [p["name"] for p in client.get("/api/v1/projects", params={"q": "summer"}).json()["items"]] == ["Summer Launch"]
    assert client.get("/api/v1/projects", params={"q": "%"}).json()["total"] == 0  # wildcard is escaped

    assert client.get(f"/api/v1/projects/{pid}").json()["name"] == "Summer Launch"
    patched = client.patch(f"/api/v1/projects/{pid}", json={"name": "Winter Launch", "description": None})
    assert patched.json()["name"] == "Winter Launch" and patched.json()["description"] is None
    assert client.patch(f"/api/v1/projects/{pid}", json={"name": None}).status_code == 422

    assert client.delete(f"/api/v1/projects/{pid}").status_code == 204
    assert client.get(f"/api/v1/projects/{pid}").status_code == 404


def test_cannot_read_modify_or_delete_another_users_project(client, user):
    pid = client.post("/api/v1/projects", json={"name": "Private"}).json()["id"]
    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    assert other.get(f"/api/v1/projects/{pid}").status_code == 404
    assert other.patch(f"/api/v1/projects/{pid}", json={"name": "x"}).status_code == 404
    assert other.delete(f"/api/v1/projects/{pid}").status_code == 404
    assert other.get("/api/v1/projects").json()["total"] == 0
    assert client.get(f"/api/v1/projects/{pid}").status_code == 200