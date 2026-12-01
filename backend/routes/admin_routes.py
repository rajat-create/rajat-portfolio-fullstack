"""Protected Admin REST API routes for managing projects, skills, and inbox messages."""

import sqlite3

from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from backend.auth import create_access_token, verify_password
from backend.routes.helpers import (
    error_response,
    get_contact_service,
    get_portfolio_service,
    parse_json_body,
    require_admin,
)
from backend.validators import ValidationError, require_non_empty_str
from database.repositories import AdminUserRepository


async def admin_login(request: Request) -> JSONResponse:
    """Authenticate admin credentials and return an HMAC-signed Bearer token."""
    try:
        payload = await parse_json_body(request)
        username = require_non_empty_str(
            payload.get("username"), "username", min_len=2, max_len=60
        )
        password = require_non_empty_str(
            payload.get("password"), "password", min_len=4, max_len=128
        )
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)

    users_repo = AdminUserRepository(request.app.state.settings.db_path)
    user = users_repo.get_by_username(username)
    if not user or not verify_password(password, user["password_hash"]):
        return error_response("Invalid username or password.", status_code=401)

    token = create_access_token(
        subject=user["username"],
        secret_key=request.app.state.settings.secret_key,
    )
    return JSONResponse(
        {
            "ok": True,
            "token": token,
            "user": {
                "username": user["username"],
                "full_name": user["full_name"],
            },
        }
    )


async def admin_dashboard(request: Request) -> JSONResponse:
    """Return summary metrics, messages, projects, and skills for the admin portal."""
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    portfolio = get_portfolio_service(request)
    contact = get_contact_service(request)
    return JSONResponse(
        {
            "ok": True,
            "admin": claims["sub"],
            "stats": portfolio.get_admin_stats(),
            "projects": portfolio.list_projects(),
            "skills": portfolio.skills.list_skills(),
            "messages": contact.list_messages(),
        }
    )


async def admin_create_project(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        payload = await parse_json_body(request)
        project = get_portfolio_service(request).create_project(payload)
        return JSONResponse({"ok": True, "project": project}, status_code=201)
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)


async def admin_update_project(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        project_id = int(request.path_params["project_id"])
    except ValueError:
        return error_response("Invalid project ID.", status_code=400)

    try:
        payload = await parse_json_body(request)
        updated = get_portfolio_service(request).update_project(project_id, payload)
        if not updated:
            return error_response("Project not found.", status_code=404)
        return JSONResponse({"ok": True, "project": updated})
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)


async def admin_delete_project(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        project_id = int(request.path_params["project_id"])
    except ValueError:
        return error_response("Invalid project ID.", status_code=400)

    deleted = get_portfolio_service(request).delete_project(project_id)
    if not deleted:
        return error_response("Project not found.", status_code=404)
    return JSONResponse({"ok": True, "deleted_id": project_id})


async def admin_create_skill(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        payload = await parse_json_body(request)
        skill = get_portfolio_service(request).create_skill(payload)
        return JSONResponse({"ok": True, "skill": skill}, status_code=201)
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)
    except sqlite3.IntegrityError:
        return error_response(
            "This skill already exists in the selected category.", status_code=409
        )


async def admin_delete_skill(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        skill_id = int(request.path_params["skill_id"])
    except ValueError:
        return error_response("Invalid skill ID.", status_code=400)

    deleted = get_portfolio_service(request).delete_skill(skill_id)
    if not deleted:
        return error_response("Skill not found.", status_code=404)
    return JSONResponse({"ok": True, "deleted_id": skill_id})


async def admin_update_message_status(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        message_id = int(request.path_params["message_id"])
    except ValueError:
        return error_response("Invalid message ID.", status_code=400)

    try:
        payload = await parse_json_body(request)
        status = str(payload.get("status", "")).strip().lower()
        updated = get_contact_service(request).update_message_status(
            message_id, status
        )
        if not updated:
            return error_response("Message not found.", status_code=404)
        return JSONResponse({"ok": True, "message": updated})
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)


async def admin_delete_message(request: Request) -> JSONResponse:
    claims = require_admin(request)
    if not claims:
        return error_response("Authentication required.", status_code=401)

    try:
        message_id = int(request.path_params["message_id"])
    except ValueError:
        return error_response("Invalid message ID.", status_code=400)

    deleted = get_contact_service(request).delete_message(message_id)
    if not deleted:
        return error_response("Message not found.", status_code=404)
    return JSONResponse({"ok": True, "deleted_id": message_id})


admin_api_routes = [
    Route("/admin/login", admin_login, methods=["POST"]),
    Route("/admin/dashboard", admin_dashboard, methods=["GET"]),
    Route("/admin/projects", admin_create_project, methods=["POST"]),
    Route("/admin/projects/{project_id}", admin_update_project, methods=["PUT"]),
    Route("/admin/projects/{project_id}", admin_delete_project, methods=["DELETE"]),
    Route("/admin/skills", admin_create_skill, methods=["POST"]),
    Route("/admin/skills/{skill_id}", admin_delete_skill, methods=["DELETE"]),
    Route(
        "/admin/messages/{message_id}",
        admin_update_message_status,
        methods=["PATCH"],
    ),
    Route("/admin/messages/{message_id}", admin_delete_message, methods=["DELETE"]),
]
