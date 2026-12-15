# Admin console

Platform operators manage users, view stats, and jump into LLM model configuration.

**Back to:** [admin index](README.md) · [Auth roles](../users/auth.md) · [LLM config](llm-config.md)

---

## Purpose

Emails listed in `ADMIN_EMAILS` get `role: "admin"` and can access `/admin/*` (gated by `RequireAdmin` + `@Roles(admin)`).

---

## Areas

```mermaid
flowchart TB
  Admin["Admin role"] --> Stats["/admin stats charts"]
  Admin --> Users["/admin/users"]
  Admin --> Detail["/admin/users/:id/details"]
  Admin --> Models["/admin/models keys + features"]
```

| UI route | Capability |
|----------|------------|
| `/admin` | KPIs, growth, interviews, jobs, token charts (`recharts`) |
| `/admin/users` | List / delete users |
| `/admin/users/:userId/details` | Profile snippet, activity, usage CSV, edit name/email |
| `/admin/models` | Managed API keys + per-feature model/prompt overrides — see [llm-config.md](llm-config.md) |

---

## Key files

| Path | Role |
|------|------|
| `backend/src/modules/admin/admin.controller.ts` | All `/api/admin/*` |
| `backend/src/repositories/admin.repository.ts` | Stats / users SQL |
| `backend/src/repositories/llmUsage.repository.ts` | Usage aggregations |
| `backend/src/llm/llmConfigAdmin.service.ts` | Keys + feature settings cache |
| `frontend/src/pages/AdminDashboard.jsx` | Overview |
| `frontend/src/pages/AdminUsers.jsx` / `AdminUserDetails.jsx` | User admin |
| `frontend/src/pages/AdminModels.jsx` | Models & keys |
| `frontend/src/components/admin/*` | KPI + chart cards |

---

## API (all require admin)

| Method | Path |
|--------|------|
| `GET` | `/api/admin/me` |
| `GET` | `/api/admin/stats` |
| `GET` | `/api/admin/users` |
| `GET` | `/api/admin/users/:id` |
| `PATCH` | `/api/admin/users/:id` |
| `DELETE` | `/api/admin/users/:id` |
| `GET` | `/api/admin/users/:id/usage` (+ `/export`) |
| `GET/POST/DELETE` | `/api/admin/api-keys` |
| `GET/PATCH` | `/api/admin/models` / `:featureKey` |
| `GET` | `/api/admin/models/usage` |

Guards:

- Cannot change own email via admin PATCH
- Cannot delete self
- Non-admins receive `403 Admin access denied`

---

## Stats filters

Shared ranges with usage/progress (`this_month` default for admin). Optional filters on model usage: `apiKeyId`, `feature`, `model`, `provider`.
