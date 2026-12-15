# Local setup guide

Run JobReady on your machine. Postgres is **external** (Compose does not start a database).

**Back to:** [root README](../README.md) · [Architecture deep dives](architecture/README.md)

---

## Prerequisites

| Tool | Notes |
|------|--------|
| **Node.js 22** | Matches Dockerfiles |
| **npm** | Comes with Node |
| **PostgreSQL** | Local or remote; create DB `job_ready_db` |
| **OpenAI API key** | Required for voice + most LLM features |
| **Docker** (optional) | Root `npm run dev` / image workflows |
| **Cursor API key** (optional) | Form fill / Cursor-backed features |

---

## 1. Clone and env files

```bash
git clone <your-repo-url> voice-bot
cd voice-bot

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` (placeholders only — use your own values):

| Variable | Purpose |
|----------|---------|
| `PORT` | API port (default `6102`) |
| `OPENAI_API_KEY` | OpenAI key |
| `OPENAI_REALTIME_MODEL` | e.g. `gpt-realtime-mini` |
| `OPENAI_CHAT_MODEL` | e.g. `gpt-4o-mini` |
| `WEBHOOK_URL` | Interview completion URL (JWT still required) |
| `CORS_ORIGIN` | Frontend origin, e.g. `http://localhost:6101` |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Postgres |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Auth JWT |
| `SESSION_SECRET` | Session cookie secret |
| `CURSOR_API_KEY` / `CURSOR_MODEL` | Optional Cursor SDK |

Optional (add manually if needed):

| Variable | Purpose |
|----------|---------|
| `ADMIN_EMAILS` | Comma-separated emails that get `admin` role |
| `JOB_EXTRACT_PROVIDER` | `cursor` (default) or `openai` |
| `PROFILE_PREFILL_PROVIDER` | `cursor` (default) or `openai` |

Frontend `frontend/.env`:

| Variable | Purpose |
|----------|---------|
| `PORT` | Vite port (default `6101`) |
| `VITE_API_URL` | Usually `/api` (proxied) |
| `FRONTEND_URL` | Allowed hosts (comma-separated) |
| `API_PROXY_TARGET` | Backend URL, e.g. `http://localhost:6102` |

---

## 2. PostgreSQL

Create a user/database and apply the schema:

```bash
# Example: create DB (adjust user/password to match backend/.env)
createdb job_ready_db

psql -h localhost -U user_name -d job_ready_db -f backend/schema.sql
```

The schema is idempotent (`IF NOT EXISTS`). It requires the `pgcrypto` extension for UUIDs.

**Docker note:** if the API runs in Compose and Postgres is on the host, set `DB_HOST=host.docker.internal` in `backend/.env` (Compose already adds `extra_hosts` for this).

---

## 3. Run the apps

### Option A — Docker (root scripts)

From the repo root (requires `backend/.env` + `frontend/.env`):

```bash
npm run dev          # build + up docker-compose.dev.yml (foreground)
# or
npm run dev:detach
npm run logs         # if using production compose
npm run dev:down
```

- Frontend: **http://localhost:6101**
- Backend: **http://localhost:6102** (`GET /health` → `{ "status": "ok" }`)

Production-like containers:

```bash
npm start            # docker-compose.yml
npm run stop
```

Self-host without rebuilding on the target machine:

```bash
npm run images:build
npm run images:export          # writes images/*.tar
# copy tars + .env files to the host, then:
npm run images:selfhost
npm run selfhost:down
```

### Option B — npm on the host (no Docker)

```bash
# Terminal 1 — API
cd backend
npm ci
npm run dev          # Nest watch → :6102

# Terminal 2 — Web
cd frontend
npm ci
npm run dev          # Vite → :6101, proxies /api → API_PROXY_TARGET
```

Open **http://localhost:6101**. Register a user, then log in.

---

## 4. Admin access

Admin is **not** a database column. Set:

```env
ADMIN_EMAILS=you@example.com
```

Restart the backend. That email receives `role: "admin"` on login / `/api/auth/me` and can open `/admin` in the UI.

---

## 5. Browser extension (optional)

```bash
cd extension
npm ci

# Create env if needed (Plasmo):
# PLASMO_PUBLIC_API_BASE_URL=http://localhost:6102
# PLASMO_PUBLIC_WEB_URL=http://localhost:6101

npm run dev          # Chrome MV3
# npm run dev:firefox
```

1. Open Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → select `extension/build/chrome-mv3-dev` (path may vary slightly after Plasmo builds).
2. In the web app, log in (or open `/login?from=extension`). The extension syncs `voicebot_token` from the site.
3. On a job page, use the panel: **Autofill**, **Save job**, **Analyze**.

Production build:

```bash
cd extension
npm run build
npm run package
```

---

## 6. Verify

| Check | How |
|-------|-----|
| API up | `curl http://localhost:6102/health` |
| Register / login | UI `/register` → `/dashboard` |
| Create interview | Interviews → New interview → complete wizard |
| Voice | Mic check → allow microphone → live session |
| Extension | Login sync + Save job appears under Applied Jobs |

---

## Troubleshooting

| Symptom | Likely fix |
|---------|------------|
| DB connection errors | Check `DB_*`, Postgres running, schema applied |
| Frontend 502 / API errors | Backend not on `API_PROXY_TARGET`; confirm `:6102` |
| Realtime / voice fails | Valid `OPENAI_API_KEY`; browser mic permission |
| No admin UI | Set `ADMIN_EMAILS` to your account email and re-login |
| Form fill empty | Set `CURSOR_API_KEY` or switch `form_fill` provider in Admin → Manage models |
| Docker cannot reach Postgres | Use `DB_HOST=host.docker.internal` |

---

## Ports reference

| Service | Port |
|---------|------|
| Frontend (Vite) | `6101` |
| Backend (Nest) | `6102` |
| PostgreSQL | `5432` (typical) |
