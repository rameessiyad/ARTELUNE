import os
import tempfile

# Must be set before the app (and its cached settings) are imported.
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://prismora:prismora_dev@localhost:5432/prismora_test"
)
os.environ["SECRET_KEY"] = "test-secret-key-test-secret-key-test-secret-key"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["STORAGE_LOCAL_PATH"] = os.path.join(tempfile.gettempdir(), "prismora-test-storage")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

import app.models  # noqa: E402,F401
from app.core.rate_limit import reset_rate_limits  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_engine  # noqa: E402
from app.main import app  # noqa: E402

PASSWORD = "Sup3rsecret!"


@pytest.fixture(scope="session", autouse=True)
def _schema():
    engine = get_engine()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture(autouse=True)
def _clean_db():
    reset_rate_limits()
    yield
    with get_engine().begin() as conn:
        conn.execute(text("TRUNCATE users, workspaces, workspace_members, projects, refresh_tokens, design_documents, assets RESTART IDENTITY CASCADE"))


def new_client() -> TestClient:
    return TestClient(app)


def signup(client: TestClient, email: str = "ada@example.com", name: str = "Ada Lovelace") -> dict:
    """Registers a user; the client keeps the auth cookies and sends the CSRF header from now on."""
    res = client.post("/api/v1/auth/register", json={"full_name": name, "email": email, "password": PASSWORD, "confirm_password": PASSWORD})
    assert res.status_code == 201, res.text
    body = res.json()
    client.headers["X-CSRF-Token"] = body["csrf_token"]
    return body


@pytest.fixture
def client() -> TestClient:
    return new_client()


@pytest.fixture
def user(client: TestClient) -> dict:
    return signup(client)