from tests.conftest import PASSWORD, new_client, signup


def test_register_creates_user_personal_workspace_and_session(client):
    body = signup(client)
    assert "hashed_password" not in str(body)
    assert client.get("/api/v1/auth/me").json()["user"]["email"] == "ada@example.com"
    workspaces = client.get("/api/v1/workspaces").json()
    assert len(workspaces) == 1 and workspaces[0]["role"] == "owner"
    assert client.cookies.get("prismora_access") and "access_token" not in body


def test_register_rejects_duplicate_email_weak_password_and_mismatch(client, user):
    payload = {"full_name": "Ada", "email": "ADA@example.com", "password": PASSWORD, "confirm_password": PASSWORD}
    assert new_client().post("/api/v1/auth/register", json=payload).status_code == 409
    weak = {**payload, "email": "x@example.com", "password": "alllowercase", "confirm_password": "alllowercase"}
    assert new_client().post("/api/v1/auth/register", json=weak).status_code == 422
    mismatch = {**payload, "email": "y@example.com", "confirm_password": "different1"}
    assert new_client().post("/api/v1/auth/register", json=mismatch).status_code == 422


def test_login_success_and_failures(client, user):
    c = new_client()
    assert c.post("/api/v1/auth/login", json={"email": "ada@example.com", "password": "wrong"}).status_code == 401
    assert c.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": PASSWORD}).status_code == 401
    ok = c.post("/api/v1/auth/login", json={"email": "ada@example.com", "password": PASSWORD, "remember_me": True})
    assert ok.status_code == 200 and "Max-Age" in ok.headers["set-cookie"] + "".join(ok.headers.get_list("set-cookie"))
    assert c.get("/api/v1/auth/me").status_code == 200


def test_protected_endpoints_require_auth():
    c = new_client()
    for path in ("/api/v1/auth/me", "/api/v1/workspaces", "/api/v1/projects"):
        assert c.get(path).status_code == 401


def test_csrf_required_for_state_changing_requests(client, user):
    del client.headers["X-CSRF-Token"]
    assert client.post("/api/v1/projects", json={"name": "x"}).status_code == 403
    client.headers["X-CSRF-Token"] = "wrong"
    assert client.post("/api/v1/projects", json={"name": "x"}).status_code == 403


def test_refresh_rotates_and_reuse_revokes_family(client, user):
    old_refresh = client.cookies.get("prismora_refresh")
    res = client.post("/api/v1/auth/refresh")
    assert res.status_code == 200
    client.headers["X-CSRF-Token"] = res.json()["csrf_token"]
    new_refresh = client.cookies.get("prismora_refresh")
    assert new_refresh != old_refresh

    # Replaying the old (rotated) token is treated as theft: the whole family is revoked.
    attacker = new_client()
    attacker.cookies.set("prismora_refresh", old_refresh, path="/api/v1/auth")
    attacker.cookies.set("prismora_csrf", "t")
    assert attacker.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": "t"}).status_code == 401
    assert client.post("/api/v1/auth/refresh").status_code == 401  # legit holder's new token is dead too


def test_logout_revokes_refresh_token(client, user):
    refresh = client.cookies.get("prismora_refresh")
    assert client.post("/api/v1/auth/logout").status_code == 204
    assert client.get("/api/v1/auth/me").status_code == 401  # cookies cleared
    replay = new_client()
    replay.cookies.set("prismora_refresh", refresh, path="/api/v1/auth")
    replay.cookies.set("prismora_csrf", "t")
    assert replay.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": "t"}).status_code == 401