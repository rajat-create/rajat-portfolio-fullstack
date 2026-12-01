"""Data Access Layer (Repositories) using parameterized SQLite queries."""

import json
from pathlib import Path
from typing import Any, Optional

from database.connection import db_session


def _row_to_dict(row: Any) -> dict[str, Any]:
    """Convert a sqlite3.Row into a plain dictionary."""
    return dict(row) if row is not None else {}


class ProfileRepository:
    """Queries for the portfolio owner profile."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def get_profile(self) -> Optional[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            row = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            if not row:
                return None
            data = _row_to_dict(row)
            data["coursework"] = json.loads(data.pop("coursework_json", "[]"))
            return data

    def upsert_profile(self, data: dict[str, Any]) -> dict[str, Any]:
        coursework_json = json.dumps(data.get("coursework", []))
        with db_session(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO profile (
                    id, brand_name, full_name, headline, badge_text,
                    bio_primary, bio_secondary, degree, year_status,
                    location, email, github_url, linkedin_url, resume_url,
                    coursework_json, updated_at
                )
                VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
                ON CONFLICT(id) DO UPDATE SET
                    brand_name = excluded.brand_name,
                    full_name = excluded.full_name,
                    headline = excluded.headline,
                    badge_text = excluded.badge_text,
                    bio_primary = excluded.bio_primary,
                    bio_secondary = excluded.bio_secondary,
                    degree = excluded.degree,
                    year_status = excluded.year_status,
                    location = excluded.location,
                    email = excluded.email,
                    github_url = excluded.github_url,
                    linkedin_url = excluded.linkedin_url,
                    resume_url = excluded.resume_url,
                    coursework_json = excluded.coursework_json,
                    updated_at = datetime('now')
                """,
                (
                    data["brand_name"],
                    data["full_name"],
                    data["headline"],
                    data["badge_text"],
                    data["bio_primary"],
                    data["bio_secondary"],
                    data["degree"],
                    data["year_status"],
                    data["location"],
                    data["email"],
                    data["github_url"],
                    data.get("linkedin_url", ""),
                    data.get("resume_url", ""),
                    coursework_json,
                ),
            )
        return self.get_profile() or {}


class SkillRepository:
    """Queries for technical skills grouped by category."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def list_skills(self, category: Optional[str] = None) -> list[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            if category:
                rows = conn.execute(
                    "SELECT * FROM skills WHERE category = ? ORDER BY sort_order ASC, id ASC",
                    (category,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM skills ORDER BY sort_order ASC, id ASC"
                ).fetchall()
            return [_row_to_dict(r) for r in rows]

    def create_skill(self, data: dict[str, Any]) -> dict[str, Any]:
        with db_session(self.db_path) as conn:
            cur = conn.execute(
                """
                INSERT INTO skills (category, name, proficiency, sort_order)
                VALUES (?, ?, ?, ?)
                """,
                (
                    data["category"],
                    data["name"],
                    int(data.get("proficiency", 80)),
                    int(data.get("sort_order", 0)),
                ),
            )
            row = conn.execute(
                "SELECT * FROM skills WHERE id = ?", (cur.lastrowid,)
            ).fetchone()
            return _row_to_dict(row)

    def delete_skill(self, skill_id: int) -> bool:
        with db_session(self.db_path) as conn:
            cur = conn.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
            return cur.rowcount > 0


class ProjectRepository:
    """Queries for portfolio projects."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    @staticmethod
    def _hydrate(row: Any) -> dict[str, Any]:
        data = _row_to_dict(row)
        data["tech_stack"] = json.loads(data.pop("tech_stack_json", "[]"))
        data["highlights"] = json.loads(data.pop("highlights_json", "[]"))
        data["is_featured"] = bool(data.get("is_featured", 0))
        return data

    def list_projects(
        self, category: Optional[str] = None, search: Optional[str] = None
    ) -> list[dict[str, Any]]:
        query = "SELECT * FROM projects WHERE 1=1"
        params: list[Any] = []

        if category and category.lower() != "all":
            query += " AND LOWER(category) = LOWER(?)"
            params.append(category)

        if search:
            like = f"%{search.strip()}%"
            query += (
                " AND (title LIKE ? OR summary LIKE ? OR description LIKE ?"
                " OR tech_stack_json LIKE ?)"
            )
            params.extend([like, like, like, like])

        query += " ORDER BY is_featured DESC, sort_order ASC, id DESC"

        with db_session(self.db_path) as conn:
            rows = conn.execute(query, params).fetchall()
            return [self._hydrate(r) for r in rows]

    def get_by_id(self, project_id: int) -> Optional[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            row = conn.execute(
                "SELECT * FROM projects WHERE id = ?", (project_id,)
            ).fetchone()
            return self._hydrate(row) if row else None

    def get_by_slug(self, slug: str) -> Optional[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            row = conn.execute(
                "SELECT * FROM projects WHERE slug = ?", (slug,)
            ).fetchone()
            return self._hydrate(row) if row else None

    def create_project(self, data: dict[str, Any]) -> dict[str, Any]:
        with db_session(self.db_path) as conn:
            cur = conn.execute(
                """
                INSERT INTO projects (
                    title, slug, category, summary, description,
                    tech_stack_json, highlights_json, github_url, live_url,
                    is_featured, sort_order
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    data["title"],
                    data["slug"],
                    data["category"],
                    data["summary"],
                    data["description"],
                    json.dumps(data.get("tech_stack", [])),
                    json.dumps(data.get("highlights", [])),
                    data.get("github_url", ""),
                    data.get("live_url", ""),
                    1 if data.get("is_featured", True) else 0,
                    int(data.get("sort_order", 0)),
                ),
            )
            created = conn.execute(
                "SELECT * FROM projects WHERE id = ?", (cur.lastrowid,)
            ).fetchone()
            return self._hydrate(created)

    def update_project(
        self, project_id: int, data: dict[str, Any]
    ) -> Optional[dict[str, Any]]:
        existing = self.get_by_id(project_id)
        if not existing:
            return None

        merged = {**existing, **data}
        with db_session(self.db_path) as conn:
            conn.execute(
                """
                UPDATE projects SET
                    title = ?,
                    slug = ?,
                    category = ?,
                    summary = ?,
                    description = ?,
                    tech_stack_json = ?,
                    highlights_json = ?,
                    github_url = ?,
                    live_url = ?,
                    is_featured = ?,
                    sort_order = ?,
                    updated_at = datetime('now')
                WHERE id = ?
                """,
                (
                    merged["title"],
                    merged["slug"],
                    merged["category"],
                    merged["summary"],
                    merged["description"],
                    json.dumps(merged.get("tech_stack", [])),
                    json.dumps(merged.get("highlights", [])),
                    merged.get("github_url", ""),
                    merged.get("live_url", ""),
                    1 if merged.get("is_featured", True) else 0,
                    int(merged.get("sort_order", 0)),
                    project_id,
                ),
            )
        return self.get_by_id(project_id)

    def delete_project(self, project_id: int) -> bool:
        with db_session(self.db_path) as conn:
            cur = conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
            return cur.rowcount > 0


class ContactMessageRepository:
    """Queries for contact form submissions."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def create_message(self, data: dict[str, Any]) -> dict[str, Any]:
        with db_session(self.db_path) as conn:
            cur = conn.execute(
                """
                INSERT INTO contact_messages (
                    sender_name, sender_email, subject, message, status, ip_address
                )
                VALUES (?, ?, ?, ?, 'unread', ?)
                """,
                (
                    data["sender_name"],
                    data["sender_email"],
                    data.get("subject", "Portfolio Inquiry"),
                    data["message"],
                    data.get("ip_address", ""),
                ),
            )
            row = conn.execute(
                "SELECT * FROM contact_messages WHERE id = ?", (cur.lastrowid,)
            ).fetchone()
            return _row_to_dict(row)

    def list_messages(self, status: Optional[str] = None) -> list[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            if status and status in {"unread", "read", "archived"}:
                rows = conn.execute(
                    "SELECT * FROM contact_messages WHERE status = ? ORDER BY id DESC",
                    (status,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM contact_messages ORDER BY id DESC"
                ).fetchall()
            return [_row_to_dict(r) for r in rows]

    def update_status(self, message_id: int, status: str) -> Optional[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            conn.execute(
                "UPDATE contact_messages SET status = ? WHERE id = ?",
                (status, message_id),
            )
            row = conn.execute(
                "SELECT * FROM contact_messages WHERE id = ?", (message_id,)
            ).fetchone()
            return _row_to_dict(row) if row else None

    def delete_message(self, message_id: int) -> bool:
        with db_session(self.db_path) as conn:
            cur = conn.execute(
                "DELETE FROM contact_messages WHERE id = ?", (message_id,)
            )
            return cur.rowcount > 0


class AdminUserRepository:
    """Queries for admin user accounts."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def get_by_username(self, username: str) -> Optional[dict[str, Any]]:
        with db_session(self.db_path) as conn:
            row = conn.execute(
                "SELECT * FROM admin_users WHERE username = ?", (username,)
            ).fetchone()
            return _row_to_dict(row) if row else None

    def create_user(
        self, username: str, password_hash: str, full_name: str
    ) -> dict[str, Any]:
        with db_session(self.db_path) as conn:
            cur = conn.execute(
                """
                INSERT INTO admin_users (username, password_hash, full_name)
                VALUES (?, ?, ?)
                """,
                (username, password_hash, full_name),
            )
            row = conn.execute(
                "SELECT id, username, full_name, created_at FROM admin_users WHERE id = ?",
                (cur.lastrowid,),
            ).fetchone()
            return _row_to_dict(row)


class AnalyticsRepository:
    """Queries for lightweight portfolio visit tracking and summary metrics."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def record_view(self, page_path: str, user_agent: str = "") -> None:
        with db_session(self.db_path) as conn:
            conn.execute(
                "INSERT INTO page_views (page_path, user_agent) VALUES (?, ?)",
                (page_path, user_agent[:255]),
            )

    def get_summary(self) -> dict[str, int]:
        with db_session(self.db_path) as conn:
            projects_count = conn.execute(
                "SELECT COUNT(*) FROM projects"
            ).fetchone()[0]
            skills_count = conn.execute(
                "SELECT COUNT(*) FROM skills"
            ).fetchone()[0]
            total_views = conn.execute(
                "SELECT COUNT(*) FROM page_views"
            ).fetchone()[0]
            unread_messages = conn.execute(
                "SELECT COUNT(*) FROM contact_messages WHERE status = 'unread'"
            ).fetchone()[0]
            total_messages = conn.execute(
                "SELECT COUNT(*) FROM contact_messages"
            ).fetchone()[0]
            return {
                "projects_count": projects_count,
                "skills_count": skills_count,
                "total_views": total_views,
                "unread_messages": unread_messages,
                "total_messages": total_messages,
            }
