# Rajat Portfolio — Frontend (React + Vite)

React 19 + Vite SPA for the `mern-stack` portfolio and Admin CMS.

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run lint     # Run Oxlint checks
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build locally
```

## Environment Variables

Copy `.env.example` to `.env` and set:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

- For production (Vercel), set `VITE_API_BASE_URL=https://rajat-portfolio-fullstack-backend.onrender.com/api` and redeploy whenever it changes (Vite embeds `VITE_*` variables at build time).
- [src/api/client.js](src/api/client.js) strips trailing slashes and appends `/api` automatically if omitted, and falls back to the Render API URL when unset.
- [vercel.json](vercel.json) rewrites all routes to `/index.html` so refreshing `/admin` works in production.

## Key Modules

- `src/pages/PortfolioPage.jsx` — Public portfolio, GSAP hero, skills matrix, debounced project search/filtering, Markdown modal, and honeypot-protected contact form.
- `src/pages/AdminPage.jsx` — JWT-protected CMS with analytics, Cloudinary image/PDF uploads, `@dnd-kit` drag-and-drop project reordering, skills CRUD, and inbox triage.
- `src/components/HeroCanvas.jsx` — GSAP timeline and 60 FPS HTML5 Canvas code-glyph portrait sampler.
- `src/components/SeoHead.jsx` — Open Graph, Twitter Card, and JSON-LD `Person` metadata via `react-helmet-async`.
