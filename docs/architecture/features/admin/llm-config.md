# LLM models & keys (admin)

How admins choose providers, models, API keys, and prompts per feature — without redeploying.

**Back to:** [admin index](README.md) · [Admin console](console.md) · [User usage](../users/usage.md)

---

## Purpose

1. Store labeled OpenAI / Cursor keys in `llm_api_keys`
2. Override per-feature settings in `llm_feature_settings`
3. Inspect platform-wide and per-user usage (including which key was used)

---

## Feature catalog

Defined in `backend/src/llm/llmFeatures.ts`:

| Group | Feature keys |
|-------|----------------|
| Interviews | `job_research`, `question_generation`, `interview_grading`, `realtime_interview` |
| Applied jobs | `form_fill`, `job_extract`, `job_summary` |
| Job profile | `resume_prefill` |

In-memory cache: `backend/src/llm/llmConfig.store.ts` (refreshed when admin saves).

---

## Configuration resolution

```mermaid
flowchart TD
  Call["Feature call"] --> Override{"llm_feature_settings row?"}
  Override -->|yes| Use["provider model key prompt sampling"]
  Override -->|no| Env["Env defaults OPENAI_* / CURSOR_*"]
  Use --> Run["Execute OpenAI or Cursor"]
  Env --> Run
  Run --> Log["Insert llm_usage_events"]
```

![LLM config resolution](../../images/llm-config-flow.jpg)

Deleting a managed key falls back to server env credentials (`OPENAI_API_KEY` / `CURSOR_API_KEY`).

Same Mermaid source: [../../diagrams/llm-config-flow.md](../../diagrams/llm-config-flow.md).

---

## UI

Route: `/admin/models` → `frontend/src/pages/AdminModels.jsx`

Per feature: provider (`openai` / `cursor`), model, fast mode, reasoning effort, max tokens, system prompt, API key.  
Usage modal can filter by key / feature / model / provider.

---

## Key files

| Path | Role |
|------|------|
| `backend/src/llm/llmConfigAdmin.service.ts` | Keys + feature settings |
| `backend/src/llm/llmFeatures.ts` | Catalog + defaults |
| `backend/src/modules/admin/admin.controller.ts` | Admin routes |
| `frontend/src/pages/AdminModels.jsx` | Manage models UI |

---

## API (admin only)

| Method | Path |
|--------|------|
| `GET/POST/DELETE` | `/api/admin/api-keys` |
| `GET/PATCH` | `/api/admin/models` / `:featureKey` |
| `GET` | `/api/admin/models/usage` |
| `GET` | `/api/admin/users/:id/usage` (+ export) |

---

## Providers in code

| Provider | Used for |
|----------|----------|
| OpenAI Chat Completions | Questions, grading, extract, summary, resume, form fill |
| OpenAI Responses + web search | Job research |
| OpenAI Realtime | Voice |
| Cursor SDK (`@cursor/sdk`) | Form fill and optional other features |
| Wikipedia | Extra company note inside research |

Default env providers (when not overridden): job extract/summary and profile prefill prefer Cursor; chat/realtime use OpenAI keys.
