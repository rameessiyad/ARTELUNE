<div align="center">

# ARTELUNE

**Create without limits.**
An AI-ready visual design studio: a browser-based canvas editor with a template library, a reusable asset library and workspaces.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-4169e1?logo=postgresql&logoColor=white)
![Fabric.js](https://img.shields.io/badge/Fabric.js-6-ff6b35)
![Status](https://img.shields.io/badge/status-Phase%204-9b6dff)

<img src="docs/screenshots/templates-dark.png" alt="ARTELUNE template library in the dark theme" width="860" />

</div>

> **Status: Phase 4.** Auth, workspaces, projects, the design editor, the template library and the asset library are working. AI generation, payments, team invitations and the brand kit are **not built yet** (the AI Studio and Brand Kit pages are placeholders).

## Features

**Design editor** (`/editor/[projectId]`)
- Fabric.js canvas: text, shapes, images, layers (reorder, rename, lock, hide), undo/redo, zoom and pan
- Autosave to PostgreSQL with optimistic concurrency (a stale tab can't overwrite newer work)
- PNG export at 1× and 2×
- Assets tool in the toolbar: browse, search and insert images from your library

**Template library** (`/templates`)
- 15 original starter templates across 10 categories (social posts, Instagram stories, YouTube thumbnails, posters, presentations, logos, business cards, banners, invitations, custom)
- Search, category tabs, sorting, favorites, preview, incremental loading
- **Use template** creates your own independent copy as a new project; the original is never changed

**Asset library** (`/assets`)
- Upload PNG, JPEG, WebP and SVG; drag and drop; multi-file
- Nestable folders, favorites, rename, move, delete, details and copy-URL
- Reuse the same assets across every design in the workspace

**Platform**
- Cookie-based auth (HttpOnly tokens, refresh-token rotation with reuse detection, CSRF protection, rate limiting)
- Workspaces with roles (owner, admin, member); every query is workspace-authorized
- Deep-dark neon theme and a refined light theme sharing one set of design tokens; Framer Motion animations that respect reduced-motion

## Screenshots

| Dashboard | Editor with the Assets tool |
|---|---|
| ![Dashboard](docs/screenshots/dashboard-dark.png) | ![Editor](docs/screenshots/editor-assets-dark.png) |

| Asset library | Light theme |
|---|---|
| ![Assets](docs/screenshots/assets-dark.png) | ![Templates, light](docs/screenshots/templates-light.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Fabric.js |
| Backend | FastAPI, Pydantic v2, SQLAlchemy 2, Alembic |
| Database | PostgreSQL (JSONB for design documents) |
| Auth | Argon2 password hashing, JWT access tokens in HttpOnly cookies |
| Storage | Provider abstraction (local disk today; S3-compatible and Cloudinary slots reserved) |
| Tests | pytest, Vitest, Playwright (browser end-to-end) |

## Project structure

```
apps/
  web/   Next.js frontend (feature folders: auth, projects, templates, assets, editor, workspace)
  api/   FastAPI backend (models, services, endpoints, seeds, Alembic migrations)
docs/    Architecture notes and screenshots
```

The two apps are independent (separate dependencies, config and env files) and only talk over HTTP.

## Getting started

**Requirements:** Node 20+, Python 3.11+, PostgreSQL 14+.

### 1. Database
```sql
CREATE ROLE prismora LOGIN PASSWORD 'choose-a-password';
CREATE DATABASE prismora OWNER prismora;
CREATE DATABASE prismora_test OWNER prismora;   -- used by the test suite
```
> The database, cookie and localStorage identifiers keep a legacy `prismora` prefix so existing data and sessions keep working. The product is ARTELUNE.

### 2. Backend (http://localhost:8000, docs at `/api/v1/docs`)
```powershell
cd apps/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env                # then set DATABASE_URL and SECRET_KEY
alembic upgrade head                  # create/upgrade tables
python -m app.seeds.seed_templates    # load the starter templates (idempotent)
uvicorn app.main:app --reload --port 8000
```
Generate a secret with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

### 3. Frontend (http://localhost:3000)
```powershell
cd apps/web
npm install
copy .env.example .env.local          # optional; defaults to http://localhost:8000
npm run dev
```
Open http://localhost:3000 and create an account.

## Configuration

**`apps/api/.env`** (never commit it; see `.env.example`)

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes | – | `postgresql+psycopg://user:pass@host:5432/db` |
| `SECRET_KEY` | yes | – | at least 32 characters; signs access tokens |
| `APP_ENV` | no | `development` | `production` enables `Secure` cookies |
| `CORS_ORIGINS` | no | `http://localhost:3000,http://127.0.0.1:3000` | comma-separated explicit origins |
| `STORAGE_BACKEND` | no | `local` | only `local` is implemented |
| `STORAGE_LOCAL_PATH` | no | `./storage` | upload directory (git-ignored) |
| `MAX_UPLOAD_BYTES`, `MAX_SVG_BYTES` | no | 10 MB, 512 KB | per-file caps |
| `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS`, `REFRESH_TOKEN_REMEMBER_DAYS` | no | `15`, `1`, `30` | session lengths |
| `COOKIE_SAMESITE`, `COOKIE_DOMAIN` | no | `lax`, unset | web and API must share a site |
| `RATE_LIMIT_ENABLED` | no | `true` | per IP and auth route |

**`apps/web/.env.local`:** `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`).

## Testing

```powershell
cd apps/api && pytest                                   # backend (uses prismora_test; override with TEST_DATABASE_URL)
cd apps/web && npm run typecheck && npm test            # frontend types + unit tests
cd apps/web && npm run e2e                              # browser E2E; both servers must be running
```
The E2E suite needs Edge or Chrome; set `E2E_BROWSER` if it isn't found automatically. It registers a throwaway user in your dev database.

## API overview

All routes are under `/api/v1`. Writes require the CSRF header. Interactive docs are at `/api/v1/docs`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| Workspaces | `GET /workspaces`, workspace settings and members |
| Projects | `GET/POST /projects`, `GET/PATCH/DELETE /projects/{id}` |
| Designs | `GET/PUT /projects/{id}/design` |
| Templates | `GET /templates`, `/templates/categories`, `/templates/favorites`, `/templates/{id}`; `POST/DELETE /templates/{id}/favorite`; `POST /templates/{id}/use` |
| Assets | `POST/GET /workspaces/{ws}/assets`; `GET/PATCH/DELETE /workspaces/{ws}/assets/{id}` |
| Folders | `GET/POST /workspaces/{ws}/asset-folders`; `PATCH/DELETE …/{id}` |

## Architecture notes

- **Authorization:** one gate, `workspace_service.require_membership`. Non-members get 404 so workspace and asset IDs can't be probed.
- **Designs:** stored as Fabric.js JSON. Images are referenced by library path, never embedded as base64, so designs stay small and survive host changes.
- **Upload security:** file type is decided from the bytes, not the filename or Content-Type. Image headers are parsed for real dimensions. SVG is rebuilt from an allow-list (no scripts, event handlers, external references or entities) and served with a sandboxing CSP.
- **Templates:** global, read-only to users, with an `is_published` flag ready for a future admin tool. Thumbnails are small SVGs rendered from each template's own JSON at seed time.
- **Storage:** services use a small `StorageProvider` protocol. Adding S3 or Cloudinary means implementing it and registering it in `apps/api/app/services/storage.py`. File bytes never go into PostgreSQL.
- **Migrations:** Alembic, with the Phase 4 migration (`0003`) preserving existing asset rows.

## Known limitations

- Asset thumbnails are the stored originals (lazy-loaded); there is no server-side resizing yet.
- Deleting an asset that a design already uses leaves that design with a missing image.
- Templates are managed through the seed script; there is no admin UI yet.
- Template thumbnails use fallback fonts (the editor shows the real fonts).
- Rate limiting is in-process, so it is single-instance only.

## Roadmap

- [ ] AI generation (AI Studio)
- [ ] Brand kit
- [ ] Team invitations
- [ ] Admin-managed templates
- [ ] S3 / Cloudinary storage providers

## License

No license has been chosen yet. Add a `LICENSE` file before publishing if you want others to use the code.
