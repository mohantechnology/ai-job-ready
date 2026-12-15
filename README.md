# JobReady

**AI-powered mock interviews and job-application helpers** — practice voice interviews with a realtime AI interviewer, track progress, save applied jobs, and autofill application forms from your browser.

---

## Why JobReady?

Job hunting needs two loops: **practice** and **apply**. JobReady closes both:

1. **Practice** — Configure a mock interview, speak with an AI interviewer over OpenAI Realtime (WebRTC), submit code or whiteboard answers, then get scored feedback.
2. **Apply** — Save job postings, research company/role context, keep a reusable job profile, and autofill forms via a Chrome/Firefox extension.

---

## Features at a glance

| Area | What you get |
|------|----------------|
| **Voice interviews** | Setup wizard → mic check → live WebRTC session with “Alex” → graded results + transcript |
| **Code & whiteboard** | CodeMirror answers and Excalidraw drawings during the call |
| **Progress** | Score trends, topic/concept mastery, dashboard overview |
| **Applied jobs** | Save postings from the page, status pipeline, practice interviews from a job |
| **Job profile** | Canonical autofill fields + resume prefill + answers confirmed on real forms |
| **Form Filler extension** | Streamed form autofill, save job, analyze posting |
| **Usage** | Per-user LLM token usage charts and CSV export |
| **Admin** | Users, platform stats, managed API keys, per-feature model/prompt settings |

---

## Tech stack

| Layer | Stack |
|-------|--------|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4 |
| Backend | NestJS (TypeScript), `pg`, JWT + Postgres sessions |
| Database | PostgreSQL (`backend/schema.sql`) |
| Voice | OpenAI Realtime (browser WebRTC; server mints ephemeral client secret) |
| LLMs | OpenAI Chat / Responses + optional Cursor SDK |
| Extension | Plasmo (Chrome MV3 / Firefox) |

---

## Architecture (brief)

```mermaid
flowchart LR
  Browser["Browser / Extension"]
  FE["Frontend :6101"]
  BE["NestJS API :6102"]
  DB[(PostgreSQL)]
  OAI["OpenAI Realtime"]
  LLM["OpenAI / Cursor LLM"]

  Browser --> FE
  Browser --> BE
  FE -->|"/api proxy"| BE
  BE --> DB
  BE -->|"ephemeral token"| Browser
  Browser <-->|"WebRTC"| OAI
  BE --> LLM
```

- The **API never streams voice**. It creates interviews, questions, grading, jobs, and profiles; for voice it only returns a short-lived Realtime client secret.
- The **browser** connects directly to OpenAI over WebRTC, then posts the transcript back for grading.

For deeper diagrams and per-feature internals, see **[docs/architecture/](docs/architecture/README.md)**.

---

## Repository layout

```
voice-bot/
├── frontend/                 # React web app (port 6101)
├── backend/                  # NestJS API (port 6102)
├── extension/                # Plasmo Form Filler
├── docs/
│   ├── SETUP.md              # Localhost setup guide
│   └── architecture/         # System design + feature deep dives
│       ├── features/users/   # User-facing features
│       └── features/admin/   # Admin features
├── docker-compose*.yml
└── package.json              # Docker workflow scripts
```

---

## Quick start

Full step-by-step (Postgres, env files, Docker **or** npm, extension, admin):

**→ [docs/SETUP.md](docs/SETUP.md)**

Minimum path (after Postgres + `.env` files exist):

```bash
# Option A — Docker (from repo root)
npm run dev

# Option B — npm on host (two terminals)
cd backend && npm ci && npm run dev
cd frontend && npm ci && npm run dev
```

Then open **http://localhost:6101**.

---

## Documentation map

| Doc | Purpose |
|-----|---------|
| [docs/SETUP.md](docs/SETUP.md) | Localhost / Docker / extension setup |
| [docs/architecture/README.md](docs/architecture/README.md) | Index of architecture deep dives |
| [docs/architecture/overview.md](docs/architecture/overview.md) | System design, data model, interview flow |
| [docs/architecture/features/users/](docs/architecture/features/users/) | User features (auth, interviews, jobs, …) |
| [docs/architecture/features/admin/](docs/architecture/features/admin/) | Admin console + LLM config |

---

## Environment

Copy examples only — **never commit real secrets**:

- [`backend/.env.example`](backend/.env.example) → `backend/.env`
- [`frontend/.env.example`](frontend/.env.example) → `frontend/.env`
- Extension: `PLASMO_PUBLIC_API_BASE_URL`, `PLASMO_PUBLIC_WEB_URL` (see setup guide)

Optional backend flags (not always in the example file): `ADMIN_EMAILS`, `JOB_EXTRACT_PROVIDER`, `PROFILE_PREFILL_PROVIDER`.

---

## License / status

Personal / portfolio project. No tests suite yet; scoring and question generation run inline with the request. Whiteboard images are stored and shown on results but are not graded as drawings.
