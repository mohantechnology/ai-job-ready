# Auth & sessions

How users register, log in, and how the API decides who they are.

**Back to:** [users index](README.md)

---

## Purpose

- Email/password accounts with bcrypt hashes
- JWT for SPA + extension; Postgres session cookie as fallback
- Admin role from `ADMIN_EMAILS` (not a DB column)

---

## Flow

```mermaid
sequenceDiagram
  participant C as Client
  participant API as AuthController
  participant DB as Postgres

  C->>API: POST /api/auth/register or login
  API->>DB: users insert or lookup
  API->>API: sign JWT sub+email
  API->>DB: session.userId cookie
  API-->>C: user + token

  C->>API: later request Bearer JWT
  Note over API: JwtAuthGuard then RolesGuard
  API-->>C: 200 or 401/403
```

---

## Key files

| Path | Role |
|------|------|
| `backend/src/modules/auth/auth.controller.ts` | Register, login, logout, me, account |
| `backend/src/common/auth/jwt.ts` | Sign / verify JWT |
| `backend/src/common/auth/account-role.ts` | Resolve `admin` vs `user` |
| `backend/src/common/guards/jwt-auth.guard.ts` | Bearer or session |
| `backend/src/common/guards/roles.guard.ts` | `@Roles(admin)` |
| `frontend/src/context/AuthContext.jsx` | Login/register/logout UI state |
| `frontend/src/lib/api.js` | Stores `voicebot_token` / `voicebot_user` |
| `frontend/src/components/RequireAuth.jsx` | Route gate |
| `frontend/src/components/RequireAdmin.jsx` | Admin gate |

---

## API

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/api/auth/register` | Public; returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public; updates `last_login_at` |
| `POST` | `/api/auth/logout` | Destroys session (JWT not revoked) |
| `GET` | `/api/auth/me` | Current user + `role` |
| `PATCH` | `/api/auth/account` | Name / password (current password required) |

---

## UI & extension

- Routes: `/login`, `/register`
- Extension login: `/login?from=extension` — after success, token is synced into `chrome.storage` instead of entering the dashboard
- Auth change events: `jobready:auth-changed` + `postMessage` for the extension content script

---

## Security notes

- Set strong `JWT_SECRET` and `SESSION_SECRET` before any shared deploy
- Logout clears the session row/cookie; clients should also drop localStorage JWT
- Admins cannot change their own email or delete themselves via admin APIs
