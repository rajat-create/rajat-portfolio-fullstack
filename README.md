# Full-Stack Developer Portfolio & CMS (MERN Stack)

A full-stack portfolio and content management system built by **Rajat** using **MongoDB, Express.js, React (Vite), and Node.js**. This `mern-stack` branch replaces the original Python/Starlette + SQLite architecture (preserved on the `main` branch) with a decoupled REST API, GSAP + HTML5 Canvas hero graphics, Cloudinary media management, privacy-friendly analytics, email notifications, and a JWT-protected Admin CMS with drag-and-drop project reordering.

---

## System Architecture

```text
+-------------------------------------------------------------------+
|                     FRONTEND (frontend/)                          |
|  React 19 + Vite + React Router + GSAP + HTML5 Canvas             |
|  PortfolioPage (/) & AdminPage (/admin) + @dnd-kit + Markdown     |
+---------------------------------+---------------------------------+
                                  | HTTP / JSON / FormData (Fetch API)
                                  v
+-------------------------------------------------------------------+
|                     BACKEND (backend/)                            |
|  Node.js (ESM) + Express 4 + Helmet + CORS + Rate Limiting        |
|  JWT Auth + Zod Validation + Multer/Cloudinary + Nodemailer       |
+---------------------------------+---------------------------------+
                                  | Mongoose ODM
                                  v
+-------------------------------------------------------------------+
|                     DATABASE & EXTERNAL SERVICES                  |
|  MongoDB Atlas (6 collections)                                    |
|  Cloudinary (project thumbnails & resume PDF)                     |
|  SMTP / Nodemailer (owner alerts & visitor auto-receipts)         |
+-------------------------------------------------------------------+
```

---

## Key Features

- **Cinematic Hero (`HeroCanvas.jsx`)**: GSAP-choreographed `RAJAT` → `PORTFOLIO` reveal, radial spotlight bouncing dot, navbar/stats fade-in, `prefers-reduced-motion` fallback, and a 60 FPS HTML5 Canvas code-glyph portrait sampler (`1900` desktop / `700` mobile ambient-only particles) with automatic transparency detection and bust-mask filtering.
- **Public Portfolio (`PortfolioPage.jsx`)**:
  - Dynamic Open Graph, Twitter Card, and JSON-LD `Person` metadata (`SeoHead.jsx`).
  - Categorized Skills matrix, debounced (`220ms`) project search & category filtering (regex-escaped on the server for queries like `C++`).
  - Accessible Markdown project modal (`Escape`/backdrop close, scroll lock) with live modal view tracking.
  - Tracked resume PDF download redirect (`GET /api/resume/download`).
  - Honeypot-protected, rate-limited contact form with optional email alerts and auto-receipts.
- **Admin CMS (`AdminPage.jsx`, `/admin`)**:
  - JWT Bearer login (`bcryptjs` cost `12`, rate-limited to 5 attempts / 15 min) with automatic logout on `401`.
  - Analytics overview (unique daily visitors via rotating salted SHA-256 hash, total page views, resume downloads, unread inquiries).
  - Projects CRUD with Markdown description, Cloudinary thumbnail upload, featured toggle, and `@dnd-kit` drag-and-drop reordering (`PATCH /api/admin/projects/reorder`).
  - Skills CRUD, Contact Inbox triage (`unread` / `read` / `archived`), and Profile + Resume PDF management.
- **Security Hardening**: `helmet`, `cors` origin allowlist, `express-rate-limit` (`loginLimiter` & `contactLimiter`), `website_url` honeypot, Zod request validation (preventing mass assignment on profile/project/skill mutations), `CastError` / duplicate-key error handling, and 5 MB MIME-filtered uploads.

---

## Project Structure

```text
rajat-portfolio-fullstack/
├── backend/                          # Node.js / Express REST API (ESM)
│   ├── server.js                     # Express entrypoint, Helmet, CORS, latency logger, error handler
│   ├── package.json                  # start, dev (--watch), seed scripts
│   ├── .env.example                  # Backend environment variable template
│   ├── config/
│   │   ├── db.js                     # Mongoose MongoDB connection helper
│   │   └── cloudinary.js             # Cloudinary + Multer upload middleware (5 MB, JPG/PNG/WEBP/PDF)
│   ├── models/
│   │   ├── Profile.js                # Singleton profile & resume download counter
│   │   ├── Project.js                # Auto-slugged project, text index, order & view counter
│   │   ├── Skill.js                  # Categorized skills (unique name + category index)
│   │   ├── ContactMessage.js         # Visitor inquiries & triage status
│   │   ├── AdminUser.js              # Admin credentials & last login timestamp
│   │   └── AnalyticsEvent.js         # page_view, project_click & resume_download events
│   ├── middleware/
│   │   ├── asyncHandler.js           # Express 4 async error wrapper
│   │   ├── authMiddleware.js         # JWT Bearer guard (requireAdmin)
│   │   ├── securityMiddleware.js     # Rate limiters & honeypot guard
│   │   └── validateMiddleware.js     # Zod schemas & validateBody helper
│   ├── services/
│   │   ├── analyticsService.js       # Rotating daily SHA-256 visitor hash
│   │   └── emailService.js           # Nodemailer owner alert & visitor confirmation
│   ├── routes/
│   │   ├── publicRoutes.js           # Public /api/* endpoints
│   │   └── adminRoutes.js            # JWT-protected /api/admin/* endpoints
│   └── seed/
│       └── seed.js                   # Idempotent MongoDB seeder (env-guarded admin credentials)
├── frontend/                         # React 19 + Vite SPA
│   ├── index.html                    # Fonts (Inter, JetBrains Mono, Montserrat) & root mount
│   ├── vercel.json                   # SPA rewrite fallback for /admin refreshes
│   ├── .env.example                  # Frontend environment variable template
│   ├── public/images/profile.png     # Portrait sampled by HeroCanvas
│   └── src/
│       ├── main.jsx                  # HelmetProvider & root styles
│       ├── App.jsx                   # React Router (/ and /admin)
│       ├── api/client.js             # Fetch wrapper, JWT header, FormData & 401 handler
│       ├── components/
│       │   ├── HeroCanvas.jsx        # GSAP reveal + canvas code-glyph portrait engine
│       │   ├── Navbar.jsx            # Scroll-aware navbar, resume link & mobile toggle
│       │   ├── SeoHead.jsx           # OG, Twitter & JSON-LD metadata
│       │   ├── ProjectCard.jsx       # Accessible project summary card
│       │   ├── ProjectModal.jsx      # Accessible Markdown detail modal
│       │   ├── ContactForm.jsx       # Honeypot-protected contact form
│       │   └── SortableProjectItem.jsx # @dnd-kit draggable project row
│       ├── pages/
│       │   ├── PortfolioPage.jsx     # Main public portfolio SPA
│       │   └── AdminPage.jsx         # JWT login & 4-tab Admin CMS
│       └── styles/
│           ├── style.css             # Monochrome hero + dark cyber-grid portfolio theme
│           └── admin.css             # Admin CMS & drag-and-drop styles
└── .gitignore                        # Ignores node_modules/, .env, dist/, .DS_Store
```

---

## MongoDB Collections (`backend/models/`)

| Model | Purpose |
| :--- | :--- |
| `Profile` | Singleton owner profile, social links, `resume_url`, and `resume_downloads` count |
| `Project` | Portfolio projects with unique auto-generated `slug`, Markdown `description`, text index, `display_order`, and `modal_opens` |
| `Skill` | Categorized skills (`1–100` proficiency, unique `(name, category)` compound index) |
| `ContactMessage` | Visitor submissions with `unread`/`read`/`archived` status and daily `ip_hash` |
| `AdminUser` | Admin username, `bcryptjs` password hash, and `last_login` |
| `AnalyticsEvent` | Privacy-friendly `page_view`, `project_click`, and `resume_download` events with daily `visitor_hash` |

---

## REST API Endpoints

### Public Endpoints (`/api`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | MongoDB connection status with project and skill counts |
| `GET` | `/api/portfolio` | Profile, `skills_by_category`, categories, and summary stats |
| `GET` | `/api/projects?category=&q=` | Filterable and regex-safe searchable project list |
| `GET` | `/api/projects/:slug` | Fetch project details and increment `modal_opens` |
| `GET` | `/api/resume/download` | Increment `resume_downloads`, log event, and redirect to PDF |
| `POST` | `/api/contact` | Rate-limited, honeypot-checked, Zod-validated contact submission |
| `POST` | `/api/analytics/event` | Record `page_view`, `project_click`, or `resume_download` event |

### Protected Admin Endpoints (`/api/admin`)
All endpoints below except `/api/admin/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Rate-limited login; returns 24-hour HS256 JWT |
| `GET` | `/api/admin/dashboard` | Profile, projects, skills, messages, and analytics aggregates |
| `POST` | `/api/admin/upload` | Upload image (`JPG`/`PNG`/`WEBP`) or resume (`PDF`) to Cloudinary; PDFs auto-update `Profile.resume_url` |
| `PUT` | `/api/admin/profile` | Update validated profile fields |
| `POST` | `/api/admin/projects` | Create project |
| `PUT` | `/api/admin/projects/:id` | Update project |
| `PATCH` | `/api/admin/projects/reorder` | Persist drag-and-drop `orderedIds` via `bulkWrite` |
| `DELETE` | `/api/admin/projects/:id` | Delete project |
| `POST` | `/api/admin/skills` | Create skill |
| `DELETE` | `/api/admin/skills/:id` | Delete skill |
| `PATCH` | `/api/admin/messages/:id` | Update message status (`unread`, `read`, `archived`) |
| `DELETE` | `/api/admin/messages/:id` | Delete contact message |

---

## Environment Variables

### Backend (`backend/.env` — copy from `backend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `PORT` | Express listen port (default `5000`) |
| `NODE_ENV` | Environment mode (`development` / `production`) |
| `MONGO_URI` | MongoDB Atlas / local connection string |
| `JWT_SECRET` | Signing secret (**required**, minimum 32 characters) |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `ADMIN_USERNAME` | Initial admin username for `seed.js` |
| `ADMIN_PASSWORD` | Initial admin password (**minimum 8 characters**) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary upload credentials |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL` | Optional Nodemailer SMTP credentials (default host `smtp.gmail.com`, port `587`) |

### Frontend (`frontend/.env` — copy from `frontend/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for backend API (default fallback: `https://rajat-portfolio-fullstack-backend.onrender.com/api`; local dev: `http://localhost:5000/api`). Trailing slashes are stripped and `/api` is auto-appended in `client.js` if omitted. |

---

## Running Locally

### 1. Backend
```bash
cd backend
npm install
# Copy .env.example to .env and configure MONGO_URI, JWT_SECRET, ADMIN_* (plus optional Cloudinary/SMTP)
npm run seed
npm run dev
```
Verify at `http://localhost:5000/api/health`.

### 2. Frontend
```bash
cd frontend
npm install
# Copy .env.example to .env (defaults to http://localhost:5000/api)
npm run dev
```
Open:
- Portfolio: `http://localhost:5173/`
- Admin CMS: `http://localhost:5173/admin`

### Frontend Checks & Build
```bash
cd frontend
npm run lint
npm run build
```

---

## Deployment Notes

- **Live Backend (Render)**: `https://rajat-portfolio-fullstack-backend.onrender.com` — health check at `/api/health`. Set Root Directory to `backend`, build command `npm install`, start command `npm start`, and configure all required environment variables from `backend/.env.example`.
  - Set `CORS_ORIGINS` to a comma-separated list of exact allowed frontend origins **without trailing slashes** (e.g., `https://<your-vercel-domain>,http://localhost:5173`).
  - Free-tier Render instances spin down after inactivity, so the first request after sleep can take a few seconds.
  - Ensure MongoDB Atlas Network Access allows outbound connections from your hosting provider.
- **Frontend (Vercel)**: Set Root Directory to `frontend`, configure `VITE_API_BASE_URL` to `https://rajat-portfolio-fullstack-backend.onrender.com/api` (baked in at build time — redeploy after changing it), and rely on `frontend/vercel.json` for SPA route rewrites on `/admin`.
- **Legacy Branch**: The original Python (Starlette + Uvicorn + SQLite) version remains available on the `main` branch.
