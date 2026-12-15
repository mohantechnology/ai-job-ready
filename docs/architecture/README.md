# Architecture & internals

Deep dives for how JobReady works. Start with the overview, then open user or admin features.

**Back to:** [root README](../../README.md) · [Local setup](../SETUP.md)

---

## Start here

| Doc | What you’ll learn |
|-----|-------------------|
| [overview.md](overview.md) | System boundaries, interview lifecycle, data model |
| [diagrams/](diagrams/) | Standalone Mermaid sources |
| [images/](images/) | Visual workflow diagrams |

---

## Features by audience

### Users — [features/users/](features/users/)

| Feature | Doc |
|---------|-----|
| Auth & sessions | [auth.md](features/users/auth.md) |
| Voice interviews | [voice-interview.md](features/users/voice-interview.md) |
| Applied jobs | [applied-jobs.md](features/users/applied-jobs.md) |
| Job profile | [job-profile.md](features/users/job-profile.md) |
| Form Filler extension | [extension.md](features/users/extension.md) |
| Progress & dashboard | [progress-dashboard.md](features/users/progress-dashboard.md) |
| Token usage | [usage.md](features/users/usage.md) |

### Admin — [features/admin/](features/admin/)

| Feature | Doc |
|---------|-----|
| Admin console | [console.md](features/admin/console.md) |
| LLM models & keys | [llm-config.md](features/admin/llm-config.md) |

---

## How to read these docs

1. Each feature page has a short **purpose**, a **Mermaid flow**, key **files**, and **API / UI touchpoints**.
2. Diagrams live under [`diagrams/`](diagrams/) (Mermaid) and [`images/`](images/) (PNG visuals).
3. Code paths are relative to the repo root (`backend/`, `frontend/`, `extension/`).
