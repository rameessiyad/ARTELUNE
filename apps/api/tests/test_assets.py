import io

from tests.conftest import new_client, signup

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


def _ws(c) -> str:
    return c.get("/api/v1/workspaces").json()[0]["id"]


def _upload(c, ws, data=PNG, name="logo.png", ctype="image/png"):
    return c.post(f"/api/v1/workspaces/{ws}/assets", files={"file": (name, io.BytesIO(data), ctype)})


def test_upload_stores_file_and_serves_it(client, user):
    ws = _ws(client)
    res = _upload(client, ws)
    assert res.status_code == 201
    asset = res.json()
    assert asset["content_type"] == "image/png" and asset["url"].startswith("/api/v1/files/")
    served = new_client().get(asset["url"])  # public capability URL, no cookies needed
    assert served.status_code == 200 and served.content == PNG and served.headers["content-type"] == "image/png"
    assert [a["id"] for a in client.get(f"/api/v1/workspaces/{ws}/assets").json()] == [asset["id"]]


def test_upload_rejects_bad_files(client, user):
    ws = _ws(client)
    assert _upload(client, ws, b"<svg onload=alert(1)/>", "x.svg", "image/svg+xml").status_code == 415
    assert _upload(client, ws, b"not an image at all", "fake.png", "image/png").status_code == 415  # lying content-type
    assert _upload(client, ws, b"", "empty.png").status_code == 422
    assert _upload(client, ws, PNG + b"\x00" * (10 * 1024 * 1024)).status_code == 413


def test_upload_requires_workspace_membership_and_auth(client, user):
    ws = _ws(client)
    other = new_client()
    signup(other, "grace@example.com", "Grace Hopper")
    assert _upload(other, ws).status_code == 404
    assert other.get(f"/api/v1/workspaces/{ws}/assets").status_code == 404
    assert _upload(new_client(), ws).status_code in (401, 403)  # CSRF check runs before auth


def test_file_endpoint_rejects_traversal_and_unknown_keys(client):
    assert client.get("/api/v1/files/..%2F..%2Fsecret.png").status_code == 404
    assert client.get("/api/v1/files/" + "a" * 32 + ".png").status_code == 404
    assert client.get("/api/v1/files/notakey.exe").status_code == 404