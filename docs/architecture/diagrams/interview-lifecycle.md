# Diagram: interview lifecycle

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant BE as NestJS
  participant DB as Postgres
  participant OAI as OpenAI Realtime

  U->>FE: Setup wizard
  FE->>BE: POST /api/interviews
  BE->>BE: Generate questions LLM
  BE->>DB: interviews + interview_questions
  BE-->>FE: interview id

  U->>FE: Mic check then start
  FE->>BE: POST /api/realtime/token
  BE->>OAI: Create client_secrets
  BE->>DB: status in_progress
  BE-->>FE: clientSecret

  FE->>OAI: WebRTC SDP + mic
  loop Turn taking
    OAI-->>FE: Audio + oai-events
    FE->>BE: Optional whiteboard / usage events
  end

  FE->>BE: POST /api/webhook/interview-complete
  BE->>BE: Grade transcript LLM
  BE->>DB: summary + scores
  BE-->>FE: ok
  FE->>U: Results page
```
