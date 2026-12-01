"""Shared HTTP request parsing, error responses, and auth guards for routes."""

import json
from typing import Any, Optional

from starlette.requests import Request
from starlette.responses import JSONResponse

from backend.auth import verify_access_token
from backend.services.contact_service import ContactService
from backend.services.portfolio_service import PortfolioService
from backend.validators import ValidationError


async def parse_json_body(request: Request) -> dict[str, Any]:
    """Parse JSON request body safely or raise ValidationError."""
    try:
        data = await request.json()
    except (json.JSONDecodeError, ValueError) as exc:
        raise ValidationError("Invalid JSON request body.") from exc
    if not isinstance(data, dict):
        raise ValidationError("JSON request body must be an object.")
    return data


def error_response(
    message: str, status_code: int = 400, field: str = ""
) -> JSONResponse:
    """Return a consistent JSON error payload."""
    body: dict[str, Any] = {"ok": False, "error": message}
    if field:
        body["field"] = field
    return JSONResponse(body, status_code=status_code)


def get_portfolio_service(request: Request) -> PortfolioService:
    return PortfolioService(request.app.state.settings.db_path)


def get_contact_service(request: Request) -> ContactService:
    return ContactService(request.app.state.settings.db_path)


def require_admin(request: Request) -> Optional[dict[str, Any]]:
    """Extract and verify Bearer token from Authorization header."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    if not token:
        return None
    return verify_access_token(token, request.app.state.settings.secret_key)
