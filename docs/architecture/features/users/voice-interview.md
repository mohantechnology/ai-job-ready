# Voice interviews

Setup → mic check → OpenAI Realtime WebRTC session → grading → results.

**Back to:** [users index](README.md) · [Architecture lifecycle](../../overview.md)

---

## Purpose

Let a candidate practice a mock interview with a spoken AI interviewer (“Alex”), optionally submit typed code or whiteboard drawings, then receive per-question and overall scores.

---

## End-to-end flow

![Interview lifecycle](../../images/interview-lifecycle.jpg)

```mermaid
flowchart TD
  Setup["Setup wizard 8 steps"] --> Create["POST /api/interviews"]
  Create --> QGen["question_generation LLM"]
  QGen --> List["Interview list"]
  List --> Mic["Mic check page"]
  Mic --> Token["POST /api/realtime/token"]
  Token --> WebRTC["Browser WebRTC to OpenAI"]
  WebRTC --> Tools["set_current_question / end_interview"]
  Tools --> Complete["POST /api/webhook/interview-complete"]
  Complete --> Grade["interview_grading LLM"]
  Grade --> Results["Results page"]
```

---

## Setup wizard (frontend)

Route: `/interviews/create` → `frontend/src/pages/SetupWizard.jsx`

| Step | Input |
|------|--------|
| 1 | Job title |
| 2 | Seniority: `junior` / `mid` / `senior` |
| 3 | Type: `technical` / `non-technical` / `mix` / `other` |
| 4 | Topics (max 20) |
| 5 | Question count (1–29) |
| 6 | Resume: reuse latest, PDF parse, paste, or skip (≤6000 chars stored) |
| 7 | Additional info (≤8000) |
| 8 | Assistance: `always` / `on_request` / `never` |

Validation: `backend/src/utils/validateInterviewInput.ts`.

---

## Question generation

On create, `backend/src/services/questionGeneration.service.ts`:

- Builds a planned question list (topic/concept tagged)
- Can bias from past concept scores (`taxonomy.repository.ts`)
- Interview row is still created if generation fails

Stored in `interview_questions`.

---

## Realtime session

| Piece | Location |
|-------|----------|
| Mint secret | `POST /api/realtime/token` → `openaiRealtime.service.ts` |
| Client hook | `frontend/src/hooks/useRealtimeInterview.js` |
| Live UI | `frontend/src/pages/Interview.jsx` |

Backend calls OpenAI `client_secrets` with:

- Model from feature `realtime_interview` (default `OPENAI_REALTIME_MODEL`)
- Server VAD, barge-in, input transcription (`gpt-4o-mini-transcribe`)
- Instructions template (persona Alex + planned questions + assistance rules)
- Tools declared for the client: `set_current_question`, `end_interview`

**There is no Nest WebSocket gateway.** Media stays between browser and OpenAI.

### During the call

- Mic mute / speaking avatar / transcript panel
- Code answers via CodeMirror (`TextEditorPanel`) sent on the realtime data channel
- Whiteboard via Excalidraw → compressed JPEG → `POST /api/interviews/:id/whiteboard` + data channel image
- Client reports token usage: `POST /api/usage/events`

---

## Completion & grading

```mermaid
sequenceDiagram
  participant FE as Interview page
  participant BE as Webhook module
  participant LLM as Grading service
  participant DB as Postgres

  FE->>BE: transcript + endedReason
  BE->>DB: mark completed if not already
  BE->>LLM: overall + per-question scores
  LLM-->>BE: score feedback strengths improvements
  BE->>DB: interview_summary + question rows
  FE->>FE: navigate to /interviews/results/:id
```

- Idempotent if already completed
- Scores: overall 0–100; questions 0–10
- Provider can be OpenAI or Cursor per admin config
- Drawings are **stored and displayed**, not graded as images

---

## Key routes (API)

| Method | Path |
|--------|------|
| `POST` | `/api/interviews` |
| `GET` | `/api/interviews` |
| `GET` | `/api/interviews/:id` |
| `POST` | `/api/interviews/:id/start` |
| `POST` | `/api/realtime/token` |
| `POST` | `/api/interviews/:id/whiteboard` |
| `GET` | `/api/interviews/:id/whiteboard/:submissionId` |
| `POST` | `/api/webhook/interview-complete` |

---

## UI routes

| Path | Page |
|------|------|
| `/interviews` | List |
| `/interviews/create` | Wizard |
| `/interviews/mic-check/:id` | Mic permission + meter |
| `/interviews/:id` | Live session |
| `/interviews/results/:id` | Scores, transcript, code, whiteboard |

Completed interviews cannot restart (backend `409`; UI redirects to results).
