# Token usage (user)

How a signed-in user sees their own LLM token consumption.

**Back to:** [users index](README.md) · [Admin LLM config](../admin/llm-config.md)

---

## Purpose

- Show personal usage on `/setting/usage`
- Export CSV for the selected date range
- Record realtime interview usage from the browser during a call

Admins configure providers/models/keys separately — see [llm-config.md](../admin/llm-config.md).

---

## Flow

```mermaid
flowchart LR
  UI["Usage page RangeFilter"] --> API["GET /api/usage"]
  UI --> CSV["GET /api/usage/export"]
  Interview["Live interview"] --> Events["POST /api/usage/events"]
  API --> DB[(llm_usage_events)]
  Events --> DB
```

---

## What is recorded

| Source | How |
|--------|-----|
| Server LLM calls | Backend `llmUsage.service.ts` after each feature |
| Realtime (browser) | `POST /api/usage/events` from the interview client |

Stored: feature, provider, model, token counts, duration, status.  
Not stored: prompts, raw page HTML. Users do **not** see which managed API key was used.

Feature keys you may see in the UI: `form_fill`, `job_extract`, `job_summary`, `resume_prefill`, `job_research`, `question_generation`, `interview_grading`, `realtime_interview`.

---

## Key files

| Path | Role |
|------|------|
| `frontend/src/pages/Usage.jsx` | Account → Usage |
| `frontend/src/components/usage/UsagePanel.jsx` | Charts + breakdown |
| `backend/src/modules/usage/` | User usage controller |
| `backend/src/services/llmUsage.service.ts` | Persist events |

---

## API

| Method | Path |
|--------|------|
| `GET` | `/api/usage` — totals, by model/feature, daily, events |
| `GET` | `/api/usage/export` — CSV |
| `POST` | `/api/usage/events` — client realtime events |

Ranges: `this_week`, `last_week`, `this_month` (default), `last_month`, `all`, `custom`.
