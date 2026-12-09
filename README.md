# ARTELUNE

**Create without limits.** AI-Powered Visual Design Studio.

> **Status: Phase 3 — Design editor.** Auth, workspaces and projects (Phase 2) plus a real Fabric.js canvas editor at `/editor/[projectId]`: text, shapes, image upload, layers, undo/redo, zoom/pan, autosave to PostgreSQL and PNG export. No AI, payments or invitations yet (AI Studio is an honest placeholder).

## Structure

```
ARTELUNE/
??? apps/
?   ??? web/   Next.js 16 (App Router) ? TypeScript ? Tailwind v4 ? Framer Motion
?   ??? api/   FastAPI ? Pydantic v2 ? pydantic-settings
??? docs/      Architecture notes
??? README.md
```

The two apps are fully independent: separate dependencies, config and env files. They only talk over HTTP.

## Run it

Requirements: Node 20+, Python 3.11+, PostgreSQL 14+.

### 1. Database
```sql
CREATE ROLE prismora LOGIN PASSWORD 'choose-a-password';
CREATE DATABASE prismora OWNER prismora;
CREATE DATABASE prismora_test OWNER prismora;   -- used by the test suite
```

> Internal identifiers (database/role names, auth cookie names, localStorage keys) keep the legacy `prismora` prefix so existing data and sessions keep working. The product is ARTELUNE.

### 2. Backend (http://localhost:8000, docs at `/api/v1/docs`)
```powershell
cd apps/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env                # then set DATABASE_URL and SECRET_KEY
alembic upgrade head                  # create/upgrade tables
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (http://localhost:3000)
```powershell
cd apps/web
npm install
copy .env.example .env.local          # optional; defaults to http://localhost:8000
npm run dev
```
Open http://localhost:3000 and create an account.

**Checks:** `cd apps/api && pytest` (uses `prismora_test`; override with `TEST_DATABASE_URL`) · `cd apps/web && npm run typecheck && npm test && npm run build`

**Browser E2E** (both servers running; needs Edge/Chrome, set `E2E_BROWSER` if not auto-found): `cd apps/web && npm run e2e` — registers a throwaway user, builds a design, checks autosave, reload persistence and PNG export.

### Migrations
```powershell
alembic upgrade head                                   # apply
alembic revision --autogenerate -m "describe change"   # after editing models; review the file!
alembic downgrade -1                                   # roll back one step
```

## Environment variables

**apps/api/.env** (never commit; see `.env.example`)

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes | – | `postgresql+psycopg://user:pass@host:5432/db` |
| `SECRET_KEY` | yes | – | ≥32 chars; signs access tokens |
| `APP_ENV` | no | `development` | `production` turns on `Secure` cookies |
| `CORS_ORIGINS` | no | `http://localhost:3000,http://127.0.0.1:3000` | comma-separated, explicit origins only |
| `ACCESS_TOKEN_MINUTES` | no | `15` | |
| `REFRESH_TOKEN_DAYS` / `REFRESH_TOKEN_REMEMBER_DAYS` | no | `1` / `30` | without / with "Remember me" |
| `COOKIE_SAMESITE`, `COOKIE_DOMAIN` | no | `lax`, unset | web and API must share a site |
| `STORAGE_LOCAL_PATH`, `MAX_UPLOAD_BYTES` | no | `./storage`, `10485760` | local upload directory (git-ignored) and per-file size cap |
| `RATE_LIMIT_ENABLED`, `AUTH_RATE_LIMIT_ATTEMPTS`, `AUTH_RATE_LIMIT_WINDOW_SECONDS` | no | `true`, `10`, `60` | per IP + auth route |

**apps/web/.env.local**: `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`).

## Database schema

| Table | Key columns / constraints |
|---|---|
| `users` | `id` UUID PK, `email` UNIQUE (stored lowercase), `full_name`, `hashed_password` (Argon2id), `avatar_url`, `is_active`, timestamps |
| `workspaces` | `id`, `slug` UNIQUE, `name`, `description`, `owner_id` → users (RESTRICT), timestamps |
| `workspace_members` | `id`, `workspace_id` → workspaces (CASCADE), `user_id` → users (CASCADE), `role` (`owner`/`admin`/`member`), `joined_at`; UNIQUE(`workspace_id`,`user_id`) |
| `projects` | `id`, `workspace_id` → workspaces (CASCADE), `created_by` → users (RESTRICT), `name`, `description`, `project_type`, `thumbnail_url`, `status` (`active`/`archived`), timestamps; index (`workspace_id`,`updated_at`) |
| `design_documents` | `id`, `project_id` → projects (CASCADE, **UNIQUE**: one document per project), `workspace_id` → workspaces (CASCADE), `canvas_width`/`canvas_height`, `background_color` (`#RRGGBB` or `transparent`), `canvas_json` (JSONB, Fabric serialization), `version` (optimistic concurrency), timestamps |
| `assets` | `id`, `workspace_id` → workspaces (CASCADE), `uploaded_by` → users, `filename`, `content_type`, `size_bytes`, `storage_key` UNIQUE |
| `refresh_tokens` | `id`, `user_id`, `family_id`, `token_hash` UNIQUE (SHA-256; raw token never stored), `remember`, `expires_at`, `revoked_at` |

Project types: `social_media`, `presentation`, `logo`, `poster`, `custom`.

## API

All under `/api/v1`. Auth is cookie-based; every non-GET request except login/register needs the `X-CSRF-Token` header (value returned by login/register/refresh/`/auth/csrf`).

| Method & path | Description |
|---|---|
| `GET /health` | Service health |
| `POST /auth/register` | Create user + personal workspace + session (201) |
| `POST /auth/login` | Sign in (`remember_me` extends the session) |
| `POST /auth/refresh` | Rotate refresh token, issue new access token |
| `POST /auth/logout` | Revoke the refresh-token family, clear cookies (204) |
| `GET /auth/me` | Current user |
| `GET /auth/csrf` | Recover the CSRF token after a page reload |
| `GET /workspaces` | Workspaces the user belongs to (with their role) |
| `GET /workspaces/{id}` | One workspace (404 if not a member) |
| `PATCH /workspaces/{id}` | Edit name/description (owner/admin) |
| `GET /workspaces/{id}/members` | Members (any member) |
| `GET /projects` | Query: `workspace_id`, `project_type`, `q`, `status`, `limit`, `offset` → `{items,total}` |
| `POST /projects` | Create (`workspace_id` optional, defaults to your first workspace) |
| `GET/PATCH/DELETE /projects/{id}` | Delete: creator or workspace owner/admin |
| `GET /projects/{id}/design` | The design document; created empty (1080×1080) on first open, so older projects just work |
| `PUT /projects/{id}/design` | Save `{base_version, canvas_json, canvas_width, canvas_height, background_color}`. **409** (with `current_version`) if `base_version` is stale. Rejects base64 images, >2000 objects, >5 MB |
| `POST /workspaces/{id}/assets` | Multipart image upload (PNG/JPEG/GIF/WebP, ≤10 MB, validated by file *content*; SVG rejected) |
| `GET /workspaces/{id}/assets` | Recent uploads in the workspace |
| `GET /files/{key}` | Serves an upload. Keys are 128-bit random, so URLs are unguessable capability links (needed because canvas image loads can't send cookies) |

## Editor

Route `/editor/[projectId]` (outside the dashboard shell). Layout: header · tool rail + slide-out panel · Fabric canvas · properties panel (a drawer below 1024px).

**Architecture** (`apps/web/src/features/editor`)
- `engine/editor-engine.ts` — the *only* file that touches Fabric. React reads immutable snapshots (selection, layers, viewport, history, artboard) through `useSyncExternalStore`; pointer interactions (drag/resize/pan/zoom) never go through React state.
- `engine/` pure modules (no Fabric/React, unit-tested): `history` (snapshot undo/redo, limit 50), `viewport` (zoom/pan math), `serialization` (asset-path round-trip), `layers` (stack order), `save-controller` (autosave state machine), `fonts`, `export`.
- The artboard has fixed design dimensions; zoom/pan only change Fabric's viewport transform. Export renders from the serialized document on an offscreen canvas, so it is independent of zoom.
- **History** records one entry per completed action (drag end, resize end, text-edit exit, property commit); slider/color drags and arrow-key nudges are debounced into one step.
- **Autosave** (`SaveController`): 1.5 s debounce, one request in flight, edits made mid-flight trigger a follow-up save, "Saved" is shown only after the server confirms *and* no newer edits exist, network/5xx errors retry with backoff, 409 stops and offers "Reload latest", `beforeunload` warns while work is unsaved, leaving via the back button flushes first.
- **Storage**: `app/services/storage.py` is a provider interface (`save/delete/public_url`); only the local provider exists. Documents store images as `assetPath` references (never base64 or host URLs).
- Fonts: curated list in `engine/fonts.ts`, loaded from Google Fonts on demand (with a timeout); add families there.

**Keyboard shortcuts** — Ctrl/⌘+Z undo · +Shift+Z / +Y redo · +S save · +A select all · +D duplicate · Delete/Backspace delete · Arrows nudge 1px (Shift 10px) · Ctrl/⌘ + / − zoom · +0 fit · +1 100% · Ctrl/⌘+scroll zoom at cursor · scroll or Space+drag pan · Esc deselect. All stand down while typing in an input or editing canvas text.

## Security model

- **Tokens**: 15-min JWT access token + opaque refresh token, both in `HttpOnly` cookies (`Secure` in production, `SameSite=Lax`). Nothing sensitive is in `localStorage`; the refresh cookie is scoped to `/api/v1/auth`.
- **Rotation**: each refresh revokes the old token and issues a new one. Re-using a rotated token revokes the whole login family. Logout revokes it too.
- **CSRF**: double-submit token on all state-changing cookie-authenticated requests.
- **Authorization**: every workspace/project operation goes through one membership check; non-members get 404 so IDs can't be probed. The frontend-supplied workspace ID is never trusted.
- **Passwords**: Argon2id; min 8 chars with a letter and a number; login errors are generic and timing-equalized.
- **Errors**: unhandled exceptions return `{"detail":"Internal server error"}`; traces stay in server logs.

## Frontend layout (`apps/web/src`)

- `app/(auth)` login/register · `app/(studio)` authenticated app (guarded by `RequireAuth`; `template.tsx` = page transitions).
- `features/auth|workspace|projects|dashboard|settings|templates` — domain UI, contexts and hooks.
- `lib/api/` — client (credentials, CSRF, single-flight silent refresh on 401) + per-resource modules.
- `components/ui` — primitives; all colors are semantic tokens defined for light and dark in `app/globals.css`. Theme is handled by `next-themes` (class strategy, no flash).
- `lib/motion.ts` — shared easings/variants; reduced-motion respected.

## Known limitations

- **Editor:** no multi-page designs, grouping, snapping/guides, copy-paste between designs, touch pinch-zoom (wheel/trackpad pinch work), or non-PNG export (PDF/SVG are planned). Image "crop" is a clip shape (rounded/circle), not free cropping. Local file storage only; unreferenced uploads are not garbage-collected. Fonts come from Google Fonts, so offline falls back to system fonts. Fabric.js 6.9 is pinned (7.x exists; upgrade deliberately).
- Collaboration is last-writer-detects-conflict only (409 → reload); there is no merge or live co-editing.

- **Route protection is client-side** (a guard component); the API is the real enforcement. Cookies are set by the API, so Next.js middleware can't validate them when web and API are on different hosts.
- **Rate limiting is in-process** (per server instance); move to Redis before running multiple workers.
- Search, notifications and the templates catalogue are still UI shells/sample data. Forgot-password is a placeholder. No invitations, multi-workspace creation, avatars upload or billing.
- Dropdowns/modals lack full focus-trapping and arrow-key navigation.
- Production needs HTTPS and web/API on the same site (e.g. `app.` and `api.` subdomains) with `COOKIE_DOMAIN` set.
