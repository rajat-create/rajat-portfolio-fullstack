"""Idempotent database seed module for B.Tech 3rd Year Portfolio Project."""

from pathlib import Path

from backend.auth import hash_password
from database.connection import db_session, init_database
from database.repositories import (
    AdminUserRepository,
    ProfileRepository,
    ProjectRepository,
    SkillRepository,
)


DEFAULT_PROFILE = {
    "brand_name": "Rajat.dev",
    "full_name": "Rajat",
    "headline": "I build clean, scalable web & software systems.",
    "badge_text": "B.Tech CSE (3rd Year) • Full-Stack & Systems Developer",
    "bio_primary": (
        "I am a 3rd-year B.Tech Computer Science & Engineering undergraduate with a strong "
        "foundation in Data Structures, Algorithms, Database Management Systems, and Computer Vision. "
        "While my academic work spans low-level C++ systems and Python machine learning pipelines, "
        "my primary focus is crafting responsive, accessible, and well-architected full-stack web applications."
    ),
    "bio_secondary": (
        "I enjoy taking ideas from architectural design to live deployments—whether that means building "
        "multi-tier REST APIs backed by relational databases, interactive data dashboards, or high-throughput "
        "compression utilities."
    ),
    "degree": "B.Tech in Computer Science & Engineering",
    "year_status": "3rd Year Undergraduate (Pre-Final Year)",
    "location": "Uttarakhand, India",
    "email": "rajatmajumdar33@gmail.com",
    "github_url": "https://github.com/rajat-create",
    "linkedin_url": "https://linkedin.com",
    "resume_url": "#contact",
    "coursework": [
        "Data Structures & Algorithms",
        "Database Management Systems (SQLite, MongoDB, Neo4j)",
        "Operating Systems & Storage Virtualization",
        "Computer Networks & Web Engineering",
        "Digital Image Processing & Computer Vision",
    ],
}

DEFAULT_SKILLS = [
    ("Web Development", "HTML5", 92, 1),
    ("Web Development", "CSS3", 90, 2),
    ("Web Development", "JavaScript (ES6+)", 88, 3),
    ("Web Development", "REST APIs (Starlette / FastAPI)", 86, 4),
    ("Web Development", "Streamlit", 85, 5),
    ("Web Development", "Responsive UI Design", 88, 6),
    ("Languages", "Python", 90, 1),
    ("Languages", "C++", 86, 2),
    ("Languages", "SQL", 85, 3),
    ("Languages", "JavaScript", 87, 4),
    ("Databases & Tools", "SQLite", 88, 1),
    ("Databases & Tools", "MongoDB", 84, 2),
    ("Databases & Tools", "Neo4j", 76, 3),
    ("Databases & Tools", "Git & GitHub", 89, 4),
    ("Databases & Tools", "Netlify & Uvicorn", 82, 5),
    ("Databases & Tools", "VS Code", 92, 6),
    ("Data & AI Libraries", "OpenCV", 83, 1),
    ("Data & AI Libraries", "NumPy & Pandas", 85, 2),
    ("Data & AI Libraries", "Scikit-Learn", 80, 3),
    ("Data & AI Libraries", "MediaPipe", 78, 4),
]

DEFAULT_PROJECTS = [
    {
        "title": "Full-Stack Developer Portfolio & CMS",
        "slug": "fullstack-developer-portfolio-cms",
        "category": "Full-Stack",
        "summary": (
            "B.Tech 3rd Year 4-layer web application separating Frontend, Backend REST API, "
            "ASGI Server, and SQLite Database with an authenticated Admin CMS."
        ),
        "description": (
            "Designed and implemented using a clean multi-tier architecture: modular HTML/CSS/JS "
            "presentation layer, Python Starlette REST backend with PBKDF2 authentication and HMAC "
            "signed tokens, Uvicorn ASGI server with security middleware, and normalized SQLite schema."
        ),
        "tech_stack": ["HTML5", "CSS3", "JavaScript", "Python", "Starlette", "SQLite"],
        "highlights": [
            "4-layer separation: frontend/, backend/, server/, database/",
            "Protected Admin Dashboard for live CRUD on projects, skills, and inbox messages",
            "Parameterized SQL queries & input validation preventing injection and XSS",
        ],
        "github_url": "https://github.com/rajat-create",
        "live_url": "/",
        "is_featured": True,
        "sort_order": 1,
    },
    {
        "title": "Student Management System Dashboard",
        "slug": "student-management-system-dashboard",
        "category": "Full-Stack",
        "summary": (
            "A full-stack CRUD web dashboard backed by MongoDB featuring dynamic student record "
            "filtering, automated analytics, and real-time database synchronization."
        ),
        "description": (
            "Built an academic management dashboard enabling faculty and administrators to create, "
            "query, update, and analyze student records with real-time aggregation metrics and "
            "validation pipelines."
        ),
        "tech_stack": ["Python", "Streamlit", "MongoDB", "PyMongo"],
        "highlights": [
            "Full CRUD operations backed by MongoDB collections",
            "Dynamic cohort filtering and visual GPA/attendance analytics",
            "Modular repository layer for clean database separation",
        ],
        "github_url": "https://github.com/rajat-create",
        "live_url": "",
        "is_featured": True,
        "sort_order": 2,
    },
    {
        "title": "HuffStream: Huffman File Compression Utility",
        "slug": "huffstream-file-compression-utility",
        "category": "Systems & C++",
        "summary": (
            "High-performance file compressor built in C++ featuring chunked buffered streaming, "
            "CLI benchmarking, SHA-256 integrity checks, and a browser-based interface."
        ),
        "description": (
            "Implemented canonical Huffman coding from scratch in C++ with bit-level buffered I/O, "
            "benchmarking throughput and compression ratios across large binary and text corpora, "
            "paired with a web frontend for interactive inspection."
        ),
        "tech_stack": ["C++", "Data Structures", "SHA-256", "HTML/CSS/JS"],
        "highlights": [
            "Priority-queue Huffman tree construction and bit-packed stream encoding",
            "Chunked streaming architecture for memory-bounded large file processing",
            "SHA-256 checksum verification guaranteeing lossless round-trip recovery",
        ],
        "github_url": "https://github.com/rajat-create",
        "live_url": "",
        "is_featured": True,
        "sort_order": 3,
    },
    {
        "title": "Computer Vision & ML Web Tools",
        "slug": "computer-vision-ml-web-tools",
        "category": "AI & Vision",
        "summary": (
            "Interactive NLP text classification web app and real-time computer vision utilities "
            "including Haar Cascade attendance logging and MediaPipe gesture controls."
        ),
        "description": (
            "A suite of applied machine learning and computer vision tools combining OpenCV face "
            "detection for automated attendance logging, MediaPipe hand-landmark gesture tracking, "
            "and Scikit-Learn text classification pipelines."
        ),
        "tech_stack": ["Python", "OpenCV", "Scikit-Learn", "MediaPipe", "Streamlit"],
        "highlights": [
            "Real-time webcam face detection and CSV/DB attendance logging",
            "Hand-landmark gesture recognition using MediaPipe",
            "TF-IDF + linear classifier pipeline for instant NLP categorization",
        ],
        "github_url": "https://github.com/rajat-create",
        "live_url": "",
        "is_featured": True,
        "sort_order": 4,
    },
    {
        "title": "Dynamic URL-Driven Interactive Web App",
        "slug": "dynamic-url-driven-web-app",
        "category": "Frontend",
        "summary": (
            "Mobile-first, responsive web application featuring dynamic URL query parameter parsing "
            "for real-time content personalization, deployed via Netlify."
        ),
        "description": (
            "Crafted a zero-dependency client-side web utility that parses URLSearchParams safely "
            "to render personalized views, shareable deep links, and responsive card layouts."
        ),
        "tech_stack": ["HTML5", "CSS3", "Vanilla JS", "Netlify"],
        "highlights": [
            "Safe DOM rendering preventing reflected XSS from URL parameters",
            "Mobile-first CSS Grid/Flexbox responsive layout",
            "Continuous static deployment pipeline on Netlify",
        ],
        "github_url": "https://github.com/rajat-create",
        "live_url": "",
        "is_featured": False,
        "sort_order": 5,
    },
]


import os
from pathlib import Path


def seed_database(
    db_path: Path,
    admin_username: str | None = None,
    admin_password: str | None = None,
) -> None:
    """Initialize schema and insert initial records only if tables are empty."""
    init_database(db_path)

    resolved_username = admin_username or os.getenv("ADMIN_USERNAME", "rajat")
    resolved_password = admin_password or os.getenv("ADMIN_PASSWORD")

    profile_repo = ProfileRepository(db_path)
    if profile_repo.get_profile() is None:
        profile_repo.upsert_profile(DEFAULT_PROFILE)

    skill_repo = SkillRepository(db_path)
    if not skill_repo.list_skills():
        for category, name, proficiency, sort_order in DEFAULT_SKILLS:
            skill_repo.create_skill(
                {
                    "category": category,
                    "name": name,
                    "proficiency": proficiency,
                    "sort_order": sort_order,
                }
            )

    if resolved_password:
        # Create/ensure admin user in AdminUserRepository using resolved_username & resolved_password
        ...

    project_repo = ProjectRepository(db_path)
    if not project_repo.list_projects():
        for project in DEFAULT_PROJECTS:
            project_repo.create_project(project)

    admin_repo = AdminUserRepository(db_path)
    if admin_repo.get_by_username(admin_username) is None:
        admin_repo.create_user(
            username=admin_username,
            password_hash=hash_password(admin_password),
            full_name="Rajat (Admin)",
        )

    # Ensure page_views table is accessible
    with db_session(db_path) as conn:
        conn.execute("SELECT 1 FROM page_views LIMIT 1")
