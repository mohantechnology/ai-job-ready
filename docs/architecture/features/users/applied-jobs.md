# Applied jobs

Save job postings, track pipeline status, research roles, and launch practice interviews from a job.

**Back to:** [users index](README.md)

---

## Purpose

Keep a per-user pipeline of applications extracted from real job pages (web app or extension), then practice for that specific posting.

---

## Flow

![Applied jobs flow](../../images/applied-jobs-flow.jpg)

```mermaid
flowchart LR
  Page["Job page HTML"] --> Extract["POST /api/applied-jobs"]
  Extract --> LLM["job_extract LLM"]
  LLM --> DB[(applied_jobs)]
  DB --> UI["Applied Jobs UI"]
  UI --> Status["PATCH status"]
  UI --> Research["POST .../research"]
  UI --> Practice["POST .../interviews"]
  Research --> Brief["job_research + Wikipedia"]
  Practice --> Interview["5-question mix interview"]
```

Statuses: `applied` → `interviewed` → `offered` / `rejected`.

---

## Key files

| Path | Role |
|------|------|
| `backend/src/modules/applied-jobs/` | Controller + module |
| `backend/src/services/` job extract / summary / research | LLM pipelines |
| `backend/src/repositories/` applied jobs repo | SQL upsert by user+URL |
| `frontend/src/pages/AppliedJobs.jsx` | List/cards, filters, search |
| `frontend/src/components/PracticeInterviewModal.jsx` | Autofill vs research practice |
| Extension save | `POST /api/applied-jobs` from current page |

---

## API

| Method | Path | Behavior |
|--------|------|----------|
| `GET` | `/api/applied-jobs` | Saved jobs + linked practice interviews |
| `POST` | `/api/applied-jobs/summary` | LLM summary of `{ pageHtml, meta }` (not persisted) |
| `POST` | `/api/applied-jobs` | Extract fields; upsert by URL (`201` / `200`) |
| `PATCH` | `/api/applied-jobs/:id` | Update `{ status }` |
| `POST` | `/api/applied-jobs/:id/research` | Company/role brief → `additionalInfo` |
| `POST` | `/api/applied-jobs/:id/interviews` | Create 5-Q practice interview; optional `{ research: true }` |

---

## Practice from a job

- Type `mix`, assistance `on_request`, question count `5`
- Uses latest resume text when available
- Optional research brief is folded into interview context
- UI can either create immediately or prefill the setup wizard

---

## Data stored

Company, role, level, location, work mode, salary, topics, summary, description, stripped HTML, extraction JSON, status — unique per `(user, source_key/URL)`.
