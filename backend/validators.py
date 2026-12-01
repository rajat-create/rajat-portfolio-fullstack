"""Input validation and sanitization helpers for backend services."""

import re
from typing import Any


EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
SLUG_CLEAN_REGEX = re.compile(r"[^a-z0-9]+")


class ValidationError(ValueError):
    """Raised when incoming request data fails validation."""

    def __init__(self, message: str, field: str = "") -> None:
        super().__init__(message)
        self.message = message
        self.field = field


def require_non_empty_str(
    value: Any, field: str, min_len: int = 1, max_len: int = 500
) -> str:
    """Validate and strip a string field within length bounds."""
    if not isinstance(value, str):
        raise ValidationError(f"{field} must be a string.", field)
    cleaned = value.strip()
    if len(cleaned) < min_len:
        raise ValidationError(
            f"{field} must be at least {min_len} character(s).", field
        )
    if len(cleaned) > max_len:
        raise ValidationError(
            f"{field} must be at most {max_len} characters.", field
        )
    return cleaned


def validate_email(value: Any, field: str = "email") -> str:
    """Validate email address format."""
    cleaned = require_non_empty_str(value, field, min_len=5, max_len=150)
    if not EMAIL_REGEX.match(cleaned):
        raise ValidationError("Please provide a valid email address.", field)
    return cleaned.lower()


def validate_optional_url(value: Any, field: str) -> str:
    """Validate optional http(s) or relative path URL."""
    if value is None:
        return ""
    if not isinstance(value, str):
        raise ValidationError(f"{field} must be a string.", field)
    cleaned = value.strip()
    if not cleaned:
        return ""
    allowed_prefixes = ("https://", "http://", "/", "#")
    if not cleaned.startswith(allowed_prefixes):
        raise ValidationError(
            f"{field} must start with https://, http://, /, or #.", field
        )
    return cleaned


def slugify(text: str) -> str:
    """Generate a URL-friendly slug from a title."""
    slug = SLUG_CLEAN_REGEX.sub("-", text.lower()).strip("-")
    return slug or "project"


def parse_string_list(value: Any, field: str, max_items: int = 20) -> list[str]:
    """Normalize either a comma-separated string or a list of strings."""
    if value is None:
        return []
    if isinstance(value, str):
        items = [part.strip() for part in value.split(",") if part.strip()]
    elif isinstance(value, list):
        items = [str(item).strip() for item in value if str(item).strip()]
    else:
        raise ValidationError(f"{field} must be a list or comma-separated string.", field)

    if len(items) > max_items:
        raise ValidationError(f"{field} cannot exceed {max_items} items.", field)
    return items
