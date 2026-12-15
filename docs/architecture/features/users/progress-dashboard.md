# Progress & dashboard

User-facing analytics for practice quality and application pipeline health.

**Back to:** [users index](README.md)

---

## Purpose

- **Dashboard overview** (`/dashboard`) — applications, offer rate, practice stats, attention items, recent activity
- **Interview progress** (`/dashboard/interview-progress`) — score trend, topic/concept mastery

Both support date ranges: `this_week`, `last_week`, `this_month`, `last_month`, `all`, `custom` (`from`/`to`).

---

## Flow

```mermaid
flowchart LR
  UI["RangeFilter"] --> Dash["GET /api/dashboard"]
  UI --> Prog["GET /api/progress"]
  Dash --> RepoD["dashboard.repository"]
  Prog --> RepoP["progress.repository"]
  RepoD --> DB[(interviews jobs summaries)]
  RepoP --> DB
```

---

## Key files

| Path | Role |
|------|------|
| `frontend/src/pages/Progress.jsx` | Dashboard overview (route `/dashboard`) |
| `frontend/src/pages/InterviewProgress.jsx` | Score/topic charts |
| `frontend/src/components/dashboard/RangeFilter.jsx` | Shared range control |
| `backend/src/modules/dashboard/` | Aggregate home payload |
| `backend/src/modules/progress/` | Trends + taxonomy scores |
| `backend/src/utils/progressRanges.ts` | Range → date window |

---

## Dashboard payload (high level)

- Job pipeline counts / stage breakdown
- Practice coverage (interviews started/completed)
- Progress snapshot
- Attention: unfinished interviews, jobs without practice, stale applications, weakest topic
- Recent applications and interviews

## Progress payload (high level)

- Summary stats for the range
- `scoreTrend` over time
- `topics` / `concepts` mastery from graded questions

---

## Related UI

Account → **Usage** (`/setting/usage`) is separate: token consumption, not interview scores. See [usage.md](usage.md).
