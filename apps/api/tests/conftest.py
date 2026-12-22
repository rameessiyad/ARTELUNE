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
        conn.execute(text("TRUNCATE users, workspaces, workspace_members, projects, refresh_tokens, design_documents, presentations, slides, assets, asset_folders, templates, template_favorites RESTART IDENTITY CASCADE"))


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

# ---- tiny valid image builders (real headers, so content validation is exercised honestly)
import struct  # noqa: E402
import zlib  # noqa: E402


def make_png(w: int = 4, h: int = 3) -> bytes:
    def chunk(tag: bytes, body: bytes) -> bytes:
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body))
    raw = b"".join(b"\x00" + b"\xff\x00\x00" * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def make_jpeg(w: int = 8, h: int = 6) -> bytes:
    return b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00" + b"\xff\xc0\x00\x11\x08" + struct.pack(">HH", h, w) + b"\x03\x01\x22\x00\x02\x11\x01\x03\x11\x01" + b"\xff\xd9"


def make_webp(w: int = 10, h: int = 5) -> bytes:
    body = b"VP8X" + struct.pack("<I", 10) + b"\x00\x00\x00\x00" + (w - 1).to_bytes(3, "little") + (h - 1).to_bytes(3, "little")
    return b"RIFF" + struct.pack("<I", len(body) + 4) + b"WEBP" + body


SVG = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect width="40" height="20" fill="#7565F5"/></svg>'
