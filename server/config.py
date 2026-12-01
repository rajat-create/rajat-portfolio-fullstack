"""Centralized server & environment configuration."""

from dataclasses import dataclass
import os
from pathlib import Path
import warnings

from dotenv import load_dotenv


ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env", override=True)

DEV_SECRET_PLACEHOLDER = "dev-only-change-this-secret-key-in-production"
DEV_ENVS = {"dev", "development", "test", "testing"}


@dataclass(frozen=True)
class Settings:
    """Immutable application settings loaded from environment variables."""

    app_name: str
    env: str
    host: str
    port: int
    debug: bool
    secret_key: str
    db_path: Path
    frontend_dir: Path
    admin_username: str
    admin_password: str
    cors_origins: list[str]


def _parse_port(raw_port: str | None, default: int = 8000) -> int:
    """Parse SERVER_PORT safely, falling back to default when unset or blank."""
    if raw_port is None or not raw_port.strip():
        return default
    return int(raw_port.strip())


def _resolve_secret_key(env: str) -> str:
    """Resolve SECRET_KEY and enforce strict rules outside dev/test."""
    raw_secret = os.getenv("SECRET_KEY", "").strip()
    is_dev_or_test = env.lower() in DEV_ENVS

    if not raw_secret or raw_secret == DEV_SECRET_PLACEHOLDER:
        if not is_dev_or_test:
            raise RuntimeError(
                f"SECRET_KEY must be set to a strong unique value when APP_ENV='{env}'."
            )
        warnings.warn(
            f"Using insecure default SECRET_KEY in '{env}' mode. Set SECRET_KEY in .env before production.",
            UserWarning,
            stacklevel=2,
        )
        return DEV_SECRET_PLACEHOLDER

    if len(raw_secret) < 32 and not is_dev_or_test:
        raise RuntimeError(
            f"SECRET_KEY should be at least 32 characters long when APP_ENV='{env}'."
        )

    return raw_secret


def load_settings(db_path_override: Path | None = None) -> Settings:
    """Build Settings from environment variables."""
    load_dotenv(ROOT_DIR / ".env", override=True)

    env = os.getenv("APP_ENV", "development").strip()
    raw_db = os.getenv("DATABASE_PATH", "database/portfolio.db").strip()
    db_path = db_path_override or (ROOT_DIR / raw_db)
    raw_origins = os.getenv("CORS_ORIGINS", "*")
    cors_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    secret_key = _resolve_secret_key(env)
    admin_password = os.getenv("ADMIN_PASSWORD", "")

    if not admin_password and env.lower() not in DEV_ENVS:
        warnings.warn(
            f"ADMIN_PASSWORD is empty when APP_ENV='{env}'.",
            UserWarning,
            stacklevel=2,
        )

    return Settings(
        app_name=os.getenv("APP_NAME", "Rajat Portfolio Full-Stack"),
        env=env,
        host=os.getenv("SERVER_HOST", "127.0.0.1"),
        port=_parse_port(os.getenv("SERVER_PORT"), default=8000),
        debug=os.getenv("DEBUG", "false").strip().lower() == "true",
        secret_key=secret_key,
        db_path=db_path,
        frontend_dir=ROOT_DIR / "frontend",
        admin_username=os.getenv("ADMIN_USERNAME", "rajat").strip() or "rajat",
        admin_password=admin_password,
        cors_origins=cors_origins,
    )