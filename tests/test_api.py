"""Integration tests covering Database, Backend, and Server layers."""

from pathlib import Path
import tempfile
import unittest

from starlette.testclient import TestClient

from server.config import Settings
from server.main import create_app


class PortfolioFullStackTests(unittest.TestCase):
    """End-to-end API and persistence tests against an isolated SQLite DB."""

    def setUp(self) -> None:
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp_dir.name) / "test_portfolio.db"
        root_dir = Path(__file__).resolve().parent.parent
        settings = Settings(
            app_name="Test Portfolio",
            host="127.0.0.1",
            port=8000,
            debug=False,
            secret_key="test-secret-key-for-unit-tests",
            db_path=self.db_path,
            frontend_dir=root_dir / "frontend",
            admin_username="rajat",
            admin_password="TestPassword123",
            cors_origins=["*"],
        )
        self.app = create_app(settings)
        self.client_cm = TestClient(self.app)
        self.client = self.client_cm.__enter__()

    def tearDown(self) -> None:
        self.client_cm.__exit__(None, None, None)
        self.tmp_dir.cleanup()

    def _login_admin(self) -> str:
        res = self.client.post(
            "/api/admin/login",
            json={"username": "rajat", "password": "TestPassword123"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["ok"])
        return data["token"]

    def test_frontend_static_pages_served(self) -> None:
        home = self.client.get("/")
        self.assertEqual(home.status_code, 200)
        self.assertIn("Rajat", home.text)

        admin_page = self.client.get("/admin.html")
        self.assertEqual(admin_page.status_code, 200)
        self.assertIn("Admin CMS Login", admin_page.text)

    def test_health_and_seeded_portfolio(self) -> None:
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["database"], "sqlite3")

        overview = self.client.get("/api/portfolio")
        self.assertEqual(overview.status_code, 200)
        body = overview.json()
        self.assertEqual(body["profile"]["full_name"], "Rajat")
        self.assertGreaterEqual(body["stats"]["projects_count"], 4)
        self.assertGreaterEqual(body["stats"]["skills_count"], 10)

    def test_project_filtering_and_search(self) -> None:
        all_projects = self.client.get("/api/projects").json()["projects"]
        self.assertGreaterEqual(len(all_projects), 4)

        cpp = self.client.get("/api/projects?category=Systems%20%26%20C%2B%2B")
        self.assertEqual(cpp.status_code, 200)
        cpp_items = cpp.json()["projects"]
        self.assertTrue(any("HuffStream" in p["title"] for p in cpp_items))

        search = self.client.get("/api/projects?q=MongoDB")
        self.assertEqual(search.status_code, 200)
        self.assertTrue(
            any("Student Management" in p["title"] for p in search.json()["projects"])
        )

    def test_contact_validation_and_persistence(self) -> None:
        bad = self.client.post(
            "/api/contact",
            json={"name": "A", "email": "not-an-email", "message": "short"},
        )
        self.assertEqual(bad.status_code, 422)

        good = self.client.post(
            "/api/contact",
            json={
                "name": "Priya Verma",
                "email": "priya@example.com",
                "subject": "Internship Interview",
                "message": "Hi Rajat, we loved your Huffman compression project!",
            },
        )
        self.assertEqual(good.status_code, 201)
        self.assertEqual(good.json()["inquiry"]["sender_name"], "Priya Verma")

    def test_admin_auth_and_crud_lifecycle(self) -> None:
        unauth = self.client.get("/api/admin/dashboard")
        self.assertEqual(unauth.status_code, 401)

        bad_login = self.client.post(
            "/api/admin/login",
            json={"username": "rajat", "password": "wrong-password"},
        )
        self.assertEqual(bad_login.status_code, 401)

        token = self._login_admin()
        headers = {"Authorization": f"Bearer {token}"}

        # Create project
        created = self.client.post(
            "/api/admin/projects",
            headers=headers,
            json={
                "title": "Graph Path Visualizer",
                "category": "Algorithms",
                "summary": "Interactive Dijkstra and A* pathfinding visualizer.",
                "description": "Built an interactive canvas visualizer comparing BFS, Dijkstra, and A*.",
                "tech_stack": ["JavaScript", "HTML5 Canvas", "CSS3"],
                "highlights": ["Real-time maze generation", "Step-by-step replay"],
                "github_url": "https://github.com/rajat-create",
                "is_featured": True,
            },
        )
        self.assertEqual(created.status_code, 201)
        project_id = created.json()["project"]["id"]

        # Update project
        updated = self.client.put(
            f"/api/admin/projects/{project_id}",
            headers=headers,
            json={"title": "Graph Path Visualizer v2"},
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["project"]["title"], "Graph Path Visualizer v2")

        # Create and delete skill
        skill_res = self.client.post(
            "/api/admin/skills",
            headers=headers,
            json={"category": "Databases & Tools", "name": "Docker", "proficiency": 75},
        )
        self.assertEqual(skill_res.status_code, 201)
        skill_id = skill_res.json()["skill"]["id"]

        del_skill = self.client.delete(
            f"/api/admin/skills/{skill_id}", headers=headers
        )
        self.assertEqual(del_skill.status_code, 200)

        # Delete project
        del_proj = self.client.delete(
            f"/api/admin/projects/{project_id}", headers=headers
        )
        self.assertEqual(del_proj.status_code, 200)


if __name__ == "__main__":
    unittest.main()
