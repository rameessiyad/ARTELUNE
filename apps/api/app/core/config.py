from functools import lru_cache
from typing import Annotated, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings, loaded from environment variables / `.env`."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "ARTELUNE API"
    app_env: str = "development"
    app_version: str = "0.4.0"
    api_v1_prefix: str = "/api/v1"
    # Comma-separated in the environment, e.g. "http://localhost:3000,https://app.example.com"
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Database (required; no default so credentials never live in code)
    database_url: str

    # Auth
    secret_key: str  # signs access tokens; use `python -c "import secrets; print(secrets.token_urlsafe(48))"`
    access_token_minutes: int = 15
    refresh_token_days: int = 1  # session length without "remember me"
    refresh_token_remember_days: int = 30
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cookie_domain: str | None = None

    # File storage (local provider for development; add S3/Cloudinary providers behind the same interface)
    storage_backend: Literal["local", "s3", "cloudinary"] = "local"  # only "local" is implemented today
    storage_local_path: str = "./storage"
    max_upload_bytes: int = 10 * 1024 * 1024
    max_svg_bytes: int = 512 * 1024

    # Rate limiting for auth endpoints (in-process; swap for Redis when scaling out)
    rate_limit_enabled: bool = True
    auth_rate_limit_attempts: int = 10
    auth_rate_limit_window_seconds: int = 60

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("secret_key")
    @classmethod
    def _secret_long_enough(cls, value: str) -> str:
        if len(value) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # values come from the environment