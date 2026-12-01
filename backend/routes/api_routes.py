"""Public REST API routes for the portfolio frontend."""

from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from backend.routes.helpers import (
    error_response,
    get_contact_service,
    get_portfolio_service,
    parse_json_body,
)
from backend.validators import ValidationError


async def health_check(request: Request) -> JSONResponse:
    """Health check endpoint verifying API + SQLite database availability."""
    service = get_portfolio_service(request)
    stats = service.get_admin_stats()
    return JSONResponse(
        {
            "ok": True,
            "status": "healthy",
            "service": "Rajat Portfolio API",
            "database": "sqlite3",
            "stats": {
                "projects": stats["projects_count"],
                "skills": stats["skills_count"],
            },
        }
    )


async def get_portfolio_overview(request: Request) -> JSONResponse:
    """Return profile metadata, grouped skills, categories, and summary stats."""
    service = get_portfolio_service(request)
    overview = service.get_public_overview()
    return JSONResponse({"ok": True, **overview})


async def list_projects(request: Request) -> JSONResponse:
    """List portfolio projects with optional category and search query params."""
    category = request.query_params.get("category")
    search = request.query_params.get("q")
    service = get_portfolio_service(request)
    projects = service.list_projects(category=category, search=search)
    return JSONResponse({"ok": True, "projects": projects, "count": len(projects)})


async def get_project_detail(request: Request) -> JSONResponse:
    """Return single project details by numeric ID."""
    raw_id = request.path_params.get("project_id", "")
    try:
        project_id = int(raw_id)
    except ValueError:
        return error_response("Invalid project ID.", status_code=400)

    service = get_portfolio_service(request)
    project = service.get_project(project_id)
    if not project:
        return error_response("Project not found.", status_code=404)
    return JSONResponse({"ok": True, "project": project})


async def submit_contact(request: Request) -> JSONResponse:
    """Validate and persist a contact inquiry into SQLite."""
    try:
        payload = await parse_json_body(request)
        client_ip = request.client.host if request.client else ""
        contact_service = get_contact_service(request)
        saved = contact_service.submit_inquiry(payload, ip_address=client_ip)
        return JSONResponse(
            {
                "ok": True,
                "message": "Thank you! Your message has been saved to the database.",
                "inquiry": {
                    "id": saved["id"],
                    "sender_name": saved["sender_name"],
                    "subject": saved["subject"],
                    "created_at": saved["created_at"],
                },
            },
            status_code=201,
        )
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)


async def record_visit(request: Request) -> JSONResponse:
    """Record a lightweight page view event."""
    try:
        payload = await parse_json_body(request)
        page_path = payload.get("page_path", "/")
        user_agent = request.headers.get("User-Agent", "")
        service = get_portfolio_service(request)
        service.record_page_view(page_path, user_agent)
        return JSONResponse({"ok": True}, status_code=201)
    except ValidationError as exc:
        return error_response(exc.message, status_code=422, field=exc.field)


public_api_routes = [
    Route("/health", health_check, methods=["GET"]),
    Route("/portfolio", get_portfolio_overview, methods=["GET"]),
    Route("/projects", list_projects, methods=["GET"]),
    Route("/projects/{project_id}", get_project_detail, methods=["GET"]),
    Route("/contact", submit_contact, methods=["POST"]),
    Route("/analytics/view", record_visit, methods=["POST"]),
]
