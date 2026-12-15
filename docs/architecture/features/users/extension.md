# Form Filler extension

Plasmo browser extension that autofills job applications, saves jobs, and analyzes postings against the JobReady API.

**Back to:** [users index](README.md) · [Setup: extension](../../../SETUP.md#5-browser-extension-optional)

---

## Purpose

On any job application page:

1. **Autofill** — detect fields, stream LLM answers, fill the DOM
2. **Save job** — extract posting into Applied Jobs
3. **Analyze** — get a fit / summary without necessarily saving
4. **Confirm answers** — persist low-confidence answers into the job profile

Display name in package: **Form Filler**.

---

## Architecture

```mermaid
flowchart TB
  Page["Job application page"]
  CS["Content scripts detect + panel"]
  BG["Background worker"]
  API["NestJS /api"]
  Web["Web app login"]

  Page --> CS
  CS -->|"field tags + fill"| Page
  CS --> BG
  BG -->|"NDJSON stream fill"| API
  BG -->|"save job / summary / profile"| API
  Web -->|"voicebot_token sync"| CS
```

---

## Key files

| Path | Role |
|------|------|
| `extension/contents/detect.ts` | Tag form fields |
| `extension/contents/panel.tsx` | Floating panel UI |
| `extension/contents/authSync.ts` | Copy JWT from site storage |
| `extension/adapters/generic.ts` | Generic site adapter (others commented out) |
| `extension/lib/streamFill.ts` | Consume NDJSON fill stream |
| `extension/lib/savePrompt.ts` | Save / Undo / Clear for uncertain answers |
| `extension/popup.tsx` | Toolbar popup |
| `backend/src/modules/job-form/` | `POST /api/form/fill` stream |
| `backend/src/services/jobbotOpenai.service.ts` / `jobbotCursor.service.ts` | Providers |

---

## Auth sync

1. User opens `{WEB_URL}/login?from=extension` (or register)
2. Web app stores `voicebot_token` / `voicebot_user`
3. Content script copies them into `chrome.storage`
4. Background validates with `GET /api/auth/me`

Env (Plasmo public):

- `PLASMO_PUBLIC_API_BASE_URL` — default `http://localhost:6102`
- `PLASMO_PUBLIC_WEB_URL` — default `http://localhost:6101`

---

## Form fill stream

```mermaid
sequenceDiagram
  participant Ext as Extension
  participant API as JobFormController
  participant LLM as Cursor or OpenAI

  Ext->>API: POST /api/form/fill pageHtml+profile
  API->>LLM: Stream completion
  loop NDJSON
    API-->>Ext: start / delta / done or error
    Ext->>Ext: Fill DOM fields as answers arrive
  end
```

Provider is chosen by the `form_fill` LLM feature setting (Admin → Manage models), not by the URL name. `/api/form/fill/cursor` uses the same handler.

---

## Scripts

```bash
cd extension
npm run dev            # Chrome MV3
npm run dev:firefox
npm run build
npm run package
```

Load unpacked from the Plasmo build output (typically `build/chrome-mv3-dev` in development).
