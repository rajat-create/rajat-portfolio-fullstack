"""ASGI Server entrypoint assembling API routes, middleware, DB lifecycle, and frontend."""

from contextlib import asynccontextmanager
import logging
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Mount
from starlette.staticfiles import StaticFiles
import uvicorn

from backend.routes.admin_routes import admin_api_routes
from backend.routes.api_routes import public_api_routes
from database.seed import seed_database
from server.config import Settings, load_settings
from server.middleware import SecurityAndTimingMiddleware


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return clean JSON errors for unexpected server failures."""
    logging.getLogger("portfolio.server").exception("Unhandled server error: %s", exc)
    return JSONResponse(
        {"ok": False, "error": "Internal server error."},
        status_code=500,
    )


def create_app(settings: Settings | None = None) -> Starlette:
    """Factory creating the Starlette ASGI app for production or testing."""
    cfg = settings or load_settings()

    @asynccontextmanager
    async def lifespan(app_instance: Starlette):
        seed_database(
            cfg.db_path,
            admin_username=cfg.admin_username,
            admin_password=cfg.admin_password,
        )
        yield

    middleware = [
        Middleware(
            CORSMiddleware,
            allow_origins=cfg.cors_origins,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Authorization", "Content-Type"],
        ),
        Middleware(SecurityAndTimingMiddleware),
    ]

    api_routes = [*public_api_routes, *admin_api_routes]
    routes = [
        Mount("/api", routes=api_routes),
        Mount(
            "/",
            app=StaticFiles(directory=str(cfg.frontend_dir), html=True),
            name="frontend",
        ),
    ]

    app_instance = Starlette(
        debug=cfg.debug,
        routes=routes,
        middleware=middleware,
        lifespan=lifespan,
        exception_handlers={Exception: unhandled_exception_handler},
    )
    app_instance.state.settings = cfg
    return app_instance


app = create_app()


if __name__ == "__main__":
    active_settings = load_settings()
    uvicorn.run(
        "server.main:app",
        host=active_settings.host,
        port=active_settings.port,
        reload=active_settings.debug,
    )
