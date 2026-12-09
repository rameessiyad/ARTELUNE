from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_returns_structured_payload() -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert {"service", "version", "environment", "timestamp"} <= body.keys()


def test_cors_allows_frontend_origin_with_credentials() -> None:
    response = client.get("/api/v1/health", headers={"Origin": "http://localhost:3000"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert response.headers["access-control-allow-credentials"] == "true"

def test_cors_preflight_allows_every_method_the_frontend_uses() -> None:
    for method in ("GET", "POST", "PUT", "PATCH", "DELETE"):
        response = client.options(
            "/api/v1/projects",
            headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": method, "Access-Control-Request-Headers": "content-type,x-csrf-token"},
        )
        assert response.status_code == 200, method