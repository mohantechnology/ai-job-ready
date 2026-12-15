# Diagram: auth flow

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
