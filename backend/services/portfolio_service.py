"""Portfolio business logic: profile, skills grouping, project CRUD, and analytics."""

from pathlib import Path
from typing import Any, Optional

from backend.validators import (
    ValidationError,
    parse_string_list,
    require_non_empty_str,
    slugify,
    validate_optional_url,
)
from database.repositories import (
    AnalyticsRepository,
    ProfileRepository,
    ProjectRepository,
    SkillRepository,
)


class PortfolioService:
    """Coordinates portfolio reads, validation, and mutations."""

    def __init__(self, db_path: Path) -> None:
        self.profiles = ProfileRepository(db_path)
        self.skills = SkillRepository(db_path)
        self.projects = ProjectRepository(db_path)
        self.analytics = AnalyticsRepository(db_path)

    def get_public_overview(self) -> dict[str, Any]:
        """Return profile, grouped skills, categories, and public stats."""
        profile = self.profiles.get_profile()
        skills_list = self.skills.list_skills()
        grouped_skills: dict[str, list[dict[str, Any]]] = {}
        for skill in skills_list:
            grouped_skills.setdefault(skill["category"], []).append(skill)

        all_projects = self.projects.list_projects()
        categories = sorted({p["category"] for p in all_projects})
        summary = self.analytics.get_summary()

        return {
            "profile": profile,
            "skills": skills_list,
            "skills_by_category": grouped_skills,
            "categories": categories,
            "stats": {
                "projects_count": summary["projects_count"],
                "skills_count": summary["skills_count"],
                "total_views": summary["total_views"],
            },
        }

    def list_projects(
        self, category: Optional[str] = None, search: Optional[str] = None
    ) -> list[dict[str, Any]]:
        return self.projects.list_projects(category=category, search=search)

    def get_project(self, project_id: int) -> Optional[dict[str, Any]]:
        return self.projects.get_by_id(project_id)

    def _validate_project_payload(
        self, payload: dict[str, Any], is_update: bool = False
    ) -> dict[str, Any]:
        """Validate project creation or partial update payload."""
        cleaned: dict[str, Any] = {}

        if not is_update or "title" in payload:
            title = require_non_empty_str(
                payload.get("title"), "title", min_len=3, max_len=120
            )
            cleaned["title"] = title
            if "slug" not in payload:
                cleaned["slug"] = slugify(title)

        if "slug" in payload and payload.get("slug") is not None:
            cleaned["slug"] = slugify(
                require_non_empty_str(
                    payload.get("slug"), "slug", min_len=2, max_len=140
                )
            )

        if not is_update or "category" in payload:
            cleaned["category"] = require_non_empty_str(
                payload.get("category"), "category", min_len=2, max_len=60
            )

        if not is_update or "summary" in payload:
            cleaned["summary"] = require_non_empty_str(
                payload.get("summary"), "summary", min_len=10, max_len=400
            )

        if not is_update or "description" in payload:
            cleaned["description"] = require_non_empty_str(
                payload.get("description"), "description", min_len=15, max_len=3000
            )

        if not is_update or "tech_stack" in payload:
            tech_stack = parse_string_list(payload.get("tech_stack"), "tech_stack")
            if not tech_stack:
                raise ValidationError(
                    "tech_stack must contain at least one technology.", "tech_stack"
                )
            cleaned["tech_stack"] = tech_stack

        if "highlights" in payload:
            cleaned["highlights"] = parse_string_list(
                payload.get("highlights"), "highlights", max_items=10
            )

        if "github_url" in payload:
            cleaned["github_url"] = validate_optional_url(
                payload.get("github_url"), "github_url"
            )

        if "live_url" in payload:
            cleaned["live_url"] = validate_optional_url(
                payload.get("live_url"), "live_url"
            )

        if "is_featured" in payload:
            cleaned["is_featured"] = bool(payload.get("is_featured"))

        if "sort_order" in payload:
            try:
                cleaned["sort_order"] = int(payload.get("sort_order", 0))
            except (TypeError, ValueError) as exc:
                raise ValidationError(
                    "sort_order must be an integer.", "sort_order"
                ) from exc

        return cleaned

    def create_project(self, payload: dict[str, Any]) -> dict[str, Any]:
        cleaned = self._validate_project_payload(payload, is_update=False)
        base_slug = cleaned["slug"]
        candidate = base_slug
        suffix = 2
        while self.projects.get_by_slug(candidate) is not None:
            candidate = f"{base_slug}-{suffix}"
            suffix += 1
        cleaned["slug"] = candidate
        return self.projects.create_project(cleaned)

    def update_project(
        self, project_id: int, payload: dict[str, Any]
    ) -> Optional[dict[str, Any]]:
        cleaned = self._validate_project_payload(payload, is_update=True)
        return self.projects.update_project(project_id, cleaned)

    def delete_project(self, project_id: int) -> bool:
        return self.projects.delete_project(project_id)

    def create_skill(self, payload: dict[str, Any]) -> dict[str, Any]:
        category = require_non_empty_str(
            payload.get("category"), "category", min_len=2, max_len=60
        )
        name = require_non_empty_str(
            payload.get("name"), "name", min_len=1, max_len=60
        )
        try:
            proficiency = int(payload.get("proficiency", 80))
        except (TypeError, ValueError) as exc:
            raise ValidationError("proficiency must be an integer.", "proficiency") from exc
        if not 1 <= proficiency <= 100:
            raise ValidationError(
                "proficiency must be between 1 and 100.", "proficiency"
            )

        return self.skills.create_skill(
            {
                "category": category,
                "name": name,
                "proficiency": proficiency,
                "sort_order": int(payload.get("sort_order", 0) or 0),
            }
        )

    def delete_skill(self, skill_id: int) -> bool:
        return self.skills.delete_skill(skill_id)

    def record_page_view(self, page_path: str, user_agent: str = "") -> None:
        cleaned_path = require_non_empty_str(page_path, "page_path", min_len=1, max_len=120)
        self.analytics.record_view(cleaned_path, user_agent)

    def get_admin_stats(self) -> dict[str, int]:
        return self.analytics.get_summary()
