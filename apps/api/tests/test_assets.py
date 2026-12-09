import io

from tests.conftest import SVG, make_jpeg, make_png, make_webp, new_client, signup

PNG = make_png()


def _ws(c) -> str:
    return c.get("/api/v1/workspaces").json()[0]["id"]


def _upload(c, ws, data=PNG, name="logo.png", ctype="image/png", folder_id=None):
    return c.post(f"/api/v1/workspaces/{ws}/assets", files={"file": (name, io.BytesIO(data), ctype)}, data={"folder_id": folder_id} if folder_id else None)


def test_upload_stores_file_with_metadata_and_serves_it(client, user):
    ws = _ws(client)
    res = _upload(client, ws)
    assert res.status_code == 201, res.text
    a = res.json()
    assert (a["file_type"], a["mime_type"], a["width"], a["height"], a["name"], a["is_favorite"]) == ("png", "image/png", 4, 3, "logo.png", False)
    assert a["asset_url"].startswith("/api/v1/files/") and a["folder_id"] is None
    served = new_client().get(a["asset_url"])  # public capability URL, no cookies needed
    assert served.status_code == 200 and served.content == PNG and served.headers["content-type"] == "image/png"
    listing = client.get(f"/api/v1/workspaces/{ws}/assets").json()
    assert listing["total"] == 1 and listing["items"][0]["id"] == a["id"]


def test_all_supported_formats_are_accepted_with_dimensions(client, user):
    ws = _ws(client)
    jpg = _upload(client, ws, make_jpeg(), "photo.jpeg", "image/jpeg").json()
    webp = _upload(client, ws, make_webp(), "pic.webp", "image/webp").json()
    svg = _upload(client, ws, SVG, "icon.svg", "image/svg+xml").json()
    assert (jpg["file_type"], jpg["width"], jpg["height"]) == ("jpg", 8, 6)
    assert (webp["file_type"], webp["width"], webp["height"]) == ("webp", 10, 5)
    assert (svg["file_type"], svg["width"], svg["height"]) == ("svg", 40, 20)
    served = new_client().get(svg["asset_url"])
    assert served.headers["content-type"] == "image/svg+xml" and "sandbox" in served.headers["content-security-policy"]


def test_upload_rejects_bad_files(client, user):
    ws = _ws(client)
    assert _upload(client, ws, b"not an image at all", "fake.png").status_code == 415  # lying extension + MIME
    assert _upload(client, ws, b"", "empty.png").status_code == 422
    assert _upload(client, ws, PNG + b"\x00" * (10 * 1024 * 1024)).status_code == 413
    assert _upload(client, ws, b"\x89PNG\r\n\x1a\n" + b"\x00" * 64).status_code == 415  # PNG magic but corrupt header
    assert _upload(client, ws, b"GIF89a" + b"\x00" * 32, "a.gif", "image/gif").status_code == 415  # GIF is not supported for new uploads
    assert _upload(client, ws, PNG, "photo.jpg").status_code == 415  # extension disagrees with content
    assert _upload(client, ws, PNG, "x.png", "text/html").status_code == 415  # declared MIME not allowed
    assert _upload(client, ws, b"<svg onload=alert(1)/>", "x.svg", "image/svg+xml").status_code == 415
    assert client.get(f"/api/v1/workspaces/{ws}/assets").json()["total"] == 0  # nothing leaked into the library


def test_svg_is_sanitized_before_storage(client, user):
    ws = _ws(client)
    evil = (
        b'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="50" height="50" onload="alert(1)">'
        b'<script>alert(1)</script><foreignObject><iframe src="http://evil"/></foreignObject>'
        b'<image xlink:href="http://evil/x.png" width="5" height="5"/>'
        b'<a xlink:href="javascript:alert(1)"><rect width="9" height="9" fill="url(http://evil/p)" onclick="x()" style="fill:red;background:url(http://evil)"/></a>'
        b'<circle r="4" cx="5" cy="5" fill="#00ff00"/></svg>'
    )
    res = _upload(client, ws, evil, "evil.svg", "image/svg+xml")
    assert res.status_code == 201, res.text
    body = new_client().get(res.json()["asset_url"]).text.lower()
    for bad in ("script", "onload", "onclick", "foreignobject", "iframe", "javascript", "evil", "<image", "<a "):
        assert bad not in body, bad
    assert "<circle" in body and "<rect" not in body  # safe geometry survives; the rect lived inside a disallowed <a>


def test_svg_with_doctype_or_entities_is_rejected(client, user):
    ws = _ws(client)
    bomb = b'<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaa">]><svg xmlns="http://www.w3.org/2000/svg" width="1" height="1">&a;</svg>'
    assert _upload(client, ws, bomb, "bomb.svg", "image/svg+xml").status_code == 415
    assert _upload(client, ws, b'<svg xmlns="http://www.w3.org/2000/svg"></svg>', "nosize.svg", "image/svg+xml").status_code == 415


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
