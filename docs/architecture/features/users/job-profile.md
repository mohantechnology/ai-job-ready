# Job profile

Canonical candidate facts used for form autofill and interview context.

**Back to:** [users index](README.md)

---

## Purpose

Maintain one profile per user:

- **Details** — structured fields from `userDetails.json` (identity, contact, education, work, projects, extras)
- **New / recently confirmed** — answers confirmed while filling real forms (extension)
- **Resume prefill** — LLM extracts fields from pasted/uploaded resume text

---

## Flow

```mermaid
flowchart TD
  Schema["GET /api/user/profile-fields"] --> Form["Job Profile UI"]
  Form --> Save["PUT /api/user/profile"]
  Resume["Resume text"] --> Prefill["POST /api/user/profile-from-resume"]
  Prefill --> LLM["resume_prefill LLM"]
  LLM --> Form
  Ext["Extension confirmed answers"] --> Extra["POST /api/user/save-details"]
  Extra --> DB[(user_profile)]
  Save --> DB
```

---

## Key files

| Path | Role |
|------|------|
| `backend/src/jsonData/userDetails.json` | Field schema groups |
| `backend/src/modules/profile/` | Profile controller |
| `backend/src/services/` resume prefill service | LLM mapping |
| `frontend/src/pages/JobProfile.jsx` | Tabs: Details, Extra, Recently confirmed |
| `frontend/src/components/` ResumeUploadPanel, ProfileSetupForm | Edit / prefill UX |
| `frontend/src/lib/resumeParser.js` | Client PDF → text (`pdfjs-dist`) |

---

## API (`/api/user`)

| Method | Path |
|--------|------|
| `GET` | `/api/user/profile-fields` |
| `GET` | `/api/user/profile` |
| `PUT` | `/api/user/profile` |
| `DELETE` | `/api/user/profile/:key` |
| `POST` | `/api/user/save-details` |
| `POST` | `/api/user/save-answer` |
| `POST` | `/api/user/profile-from-resume` |

Resume text max length: 20_000 characters (server-side).

---

## How the extension uses it

Form fill sends `{ pageHtml, profile, meta }` to `/api/form/fill`. The profile payload is built from stored details + confirmed extras so answers match what the candidate already saved.
