# Full-Stack Developer Portfolio & CMS (B.Tech 3rd Year CSE Project)

A modular **4-tier full-stack web application** designed and built by **Rajat** (B.Tech Computer Science & Engineering, 3rd Year). It transforms a static portfolio into a database-backed web system with strict separation of concerns across **Frontend**, **Backend**, **Server**, and **Database** layers.

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                     FRONTEND (Presentation Layer)                 |
|  frontend/index.html, admin.html, css/, js/api.js, app.js, admin  |
+---------------------------------+---------------------------------+
                                  | HTTP / JSON (Fetch API)
                                  v
+-------------------------------------------------------------------+
|                       SERVER (ASGI Runtime Layer)                 |
|  server/main.py, config.py, middleware.py (Starlette + Uvicorn)   |
+---------------------------------+---------------------------------+
                                  | Dispatches /api/* routes
                                  v
+-------------------------------------------------------------------+
|                    BACKEND (Application & Auth Layer)             |
|  backend/routes/, backend/services/, auth.py, validators.py       |
+---------------------------------+---------------------------------+
                                  | Parameterized SQL Queries
                                  v
+-------------------------------------------------------------------+
|                    DATABASE (Persistence Layer)                   |
|  database/schema.sql, connection.py, repositories.py, seed.py     |
|  SQLite 3 (WAL mode + Foreign Key enforcement)                    |
+-------------------------------------------------------------------+
```

---

## Project Structure

```text
rajat-portfolio-fullstack/
├── frontend/                   # Presentation Layer
│   ├── index.html              # Public portfolio interface
│   ├── admin.html              # Protected Admin CMS portal
│   ├── css/
│   │   ├── style.css           # Main responsive dark UI theme
│   │   └── admin.css           # Admin portal styles
│   └── js/
│       ├── api.js              # Centralized Fetch API client & XSS escaping
│       ├── app.js              # Portfolio rendering, filtering, modal & contact form
│       └── admin.js            # Admin auth, project/skill CRUD, inbox triage
├── backend/                    # Business Logic & REST API Layer
│   ├── auth.py                 # PBKDF2-HMAC-SHA256 hashing & HMAC-SHA256 tokens
│   ├── validators.py           # Request sanitization & schema validation
│   ├── services/
│   │   ├── portfolio_service.py
│   │   └── contact_service.py
│   └── routes/
│       ├── helpers.py
│       ├── api_routes.py       # Public REST endpoints
│       └── admin_routes.py     # Token-protected Admin CRUD endpoints
├── server/                     # Web/API Server Layer
│   ├── config.py               # Environment & path settings
│   ├── middleware.py           # Security headers & request timing logger
│   └── main.py                 # ASGI app factory & Uvicorn launcher
├── database/                   # Data Access & Schema Layer
│   ├── schema.sql              # Normalized SQLite schema & indexes
│   ├── connection.py           # Connection & transaction context manager
│   ├── repositories.py         # Parameterized DAO repositories
│   └── seed.py                 # Idempotent initial seed data
└── tests/
    └── test_api.py             # Automated integration tests
```

---

## Database Schema (`database/schema.sql`)

| Table | Purpose |
| :--- | :--- |
| `admin_users` | Stores salted PBKDF2-HMAC-SHA256 admin credentials |
| `profile` | Single-row portfolio owner profile, education & coursework |
| `skills` | Categorized technical skills with proficiency levels |
| `projects` | Portfolio projects with tech stack, highlights & URLs |
| `contact_messages` | Visitor contact submissions with `unread`/`read`/`archived` triage |
| `page_views` | Lightweight visit analytics tracking |

---

## REST API Endpoints

### Public Endpoints (`/api`)
- `GET /api/health` — API + SQLite health & counts
- `GET /api/portfolio` — Profile, grouped skills, categories & summary stats
- `GET /api/projects?category=&q=` — Filterable & searchable project list
- `GET /api/projects/{id}` — Single project details
- `POST /api/contact` — Validate & save contact inquiry to SQLite
- `POST /api/analytics/view` — Record a page visit

### Protected Admin Endpoints (`/api/admin`, requires `Authorization: Bearer <token>`)
- `POST /api/admin/login` — Verify credentials & issue signed token
- `GET /api/admin/dashboard` — Fetch admin metrics, projects, skills & messages
- `POST /api/admin/projects` / `PUT /api/admin/projects/{id}` / `DELETE /api/admin/projects/{id}`
- `POST /api/admin/skills` / `DELETE /api/admin/skills/{id}`
- `PATCH /api/admin/messages/{id}` / `DELETE /api/admin/messages/{id}`

---

## Running Locally

1. Navigate to the project directory:
   ```bash
   cd rajat-portfolio-fullstack
   ```
2. (Optional) Copy `.env.example` to `.env` and customize `SECRET_KEY` and `ADMIN_PASSWORD`.
3. Start the server:
   ```bash
   python -m server.main
   ```
4. Open in browser:
   - Portfolio: `http://127.0.0.1:8000/`
   - Admin CMS: `http://127.0.0.1:8000/admin.html` (Default: `rajat` / `yourPassword`)

## Running Automated Tests

```bash
python -m unittest discover -s tests -v
```
