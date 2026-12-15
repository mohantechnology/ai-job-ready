# Architecture overview

How JobReady’s pieces fit together end to end.

**Back to:** [architecture index](README.md)

---

## System context

![System context](images/system-context.jpg)

```mermaid
flowchart TB
  subgraph clients [Clients]
    Web["Web app React/Vite"]
    Ext["Form Filler extension"]
  end

  subgraph app [Application]
    API["NestJS API :6102"]
  end

  subgraph data [Data]
    PG[(PostgreSQL)]
  end

  subgraph external [External]
    RT["OpenAI Realtime WebRTC"]
    Chat["OpenAI Chat / Responses"]
    Cursor["Cursor SDK"]
    Wiki["Wikipedia API"]
  end

  Web -->|"REST Bearer JWT"| API
  Ext -->|"REST Bearer JWT"| API
  Web <-->|"WebRTC + data channel"| RT
  API -->|"mint client secret"| RT
  API --> PG
  API --> Chat
  API --> Cursor
  API --> Wiki
```

### Responsibilities

| Component | Owns | Does not own |
|-----------|------|----------------|
| **Frontend** | UI, mic, WebRTC peer connection, whiteboard/code UX | Long-lived OpenAI API key |
| **Backend** | Auth, CRUD, question gen, grading, jobs, profile, admin LLM config | Voice media plane |
| **Extension** | Field detection, streamed fill, save/analyze on page | Interview voice |
| **Postgres** | Users, interviews, jobs, profile, usage, LLM settings | — |

Sources: [diagrams/system-context.md](diagrams/system-context.md) · [images/system-context.jpg](images/system-context.jpg)

---

## Interview lifecycle

![Interview lifecycle](images/interview-lifecycle.jpg)

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant BE as NestJS
  participant DB as Postgres
  participant OAI as OpenAI Realtime

  U->>FE: Setup wizard
  FE->>BE: POST /api/interviews
  BE->>BE: Generate questions LLM
  BE->>DB: interviews + interview_questions
  BE-->>FE: interview id

  U->>FE: Mic check then start
  FE->>BE: POST /api/realtime/token
  BE->>OAI: Create client_secrets
  BE->>DB: status in_progress
  BE-->>FE: clientSecret

  FE->>OAI: WebRTC SDP + mic
  loop Turn taking
    OAI-->>FE: Audio + oai-events
    FE->>BE: Optional whiteboard / usage events
  end

  FE->>BE: POST /api/webhook/interview-complete
  BE->>BE: Grade transcript LLM
  BE->>DB: summary + scores
  BE-->>FE: ok
  FE->>U: Results page
```

Sources: [diagrams/interview-lifecycle.md](diagrams/interview-lifecycle.md) · [images/interview-lifecycle.jpg](images/interview-lifecycle.jpg)

---

## Backend module map

Nest bootstraps `AppModule` → feature modules under `backend/src/modules/`:

| Module | Role |
|--------|------|
| `auth` | Register, login, logout, me, account update |
| `interviews` | Create/list/get/start, whiteboard |
| `realtime` | Ephemeral OpenAI Realtime token |
| `webhook` | Complete + grade interview |
| `progress` / `dashboard` | Trends and home overview |
| `applied-jobs` | Job pipeline + practice + research |
| `profile` | Autofill profile + resume prefill |
| `job-form` | NDJSON form-fill stream |
| `usage` | User token usage + export |
| `admin` | Users, stats, API keys, model settings |
| `health` | `GET /health` (public) |

Shared layers: `repositories/` (SQL), `services/` (LLM/OpenAI), `llm/` (feature catalog + admin config cache), `common/` (JWT, guards, roles).

---

## Data model (core tables)

```mermaid
erDiagram
  users ||--o{ interviews : owns
  users ||--o| user_profile : has
  users ||--o{ applied_jobs : saves
  users ||--o{ llm_usage_events : generates
  interviews ||--o{ interview_questions : has
  interviews ||--o| interview_summary : graded_as
  interviews ||--o{ whiteboard_submissions : captures
  applied_jobs ||--o{ interviews : practice
  topics ||--o{ concepts : contains
  interview_questions }o--|| topics : tagged
  interview_questions }o--o| concepts : tagged
  llm_api_keys ||--o{ llm_feature_settings : keyed_by
  llm_api_keys ||--o{ llm_usage_events : attributed
```

| Table | Purpose |
|-------|---------|
| `users` | Accounts (no role column; admin via `ADMIN_EMAILS`) |
| `session` | `connect-pg-simple` sessions |
| `interviews` | Mock sessions + transcript + status |
| `interview_questions` | Planned Qs + per-question scores |
| `interview_summary` | Overall grade |
| `whiteboard_submissions` | Image bytes per question |
| `topics` / `concepts` | Taxonomy for progress |
| `applied_jobs` | Saved postings |
| `user_profile` | Autofill JSON |
| `llm_usage_events` | Token accounting |
| `llm_api_keys` / `llm_feature_settings` | Admin-managed LLM config |

Schema source of truth: [`backend/schema.sql`](../../backend/schema.sql).  
Same ER diagram: [diagrams/data-model.md](diagrams/data-model.md).

---

## Auth boundary

Every non-`@Public()` route goes through `JwtAuthGuard` then `RolesGuard`:

1. Prefer `Authorization: Bearer <jwt>`
2. Else accept Postgres-backed session cookie
3. Attach `req.user = { id, email, role }` where `role` is `user` or `admin` from email allow-list

Details: [features/users/auth.md](features/users/auth.md).

---

## LLM feature catalog

Features are keyed in `backend/src/llm/llmFeatures.ts` and overridable in Admin → Manage models:

| Group | Feature keys |
|-------|----------------|
| Interviews | `job_research`, `question_generation`, `interview_grading`, `realtime_interview` |
| Applied jobs | `form_fill`, `job_extract`, `job_summary` |
| Job profile | `resume_prefill` |

User view: [features/users/usage.md](features/users/usage.md) · Admin config: [features/admin/llm-config.md](features/admin/llm-config.md).

---

## Ports & deploy shapes

| Mode | How |
|------|-----|
| Local npm | Vite `6101` + Nest `6102` + host Postgres |
| Docker dev | `npm run dev` → `docker-compose.dev.yml` |
| Prod images | `docker-compose.yml` / `docker-compose.selfhost.yml` |

Postgres is never started by Compose; point `DB_*` at your instance.
