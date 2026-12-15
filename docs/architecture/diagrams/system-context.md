# Diagram: system context

```mermaid
flowchart TB
  subgraph clients [Clients]
    Web["Web app React/Vite"]
    Ext["Form Filler extension"]
  end

  subgraph app [Application]
    API["NestJS API :6102"]
  end

  subgraph data [Data]
    PG[(PostgreSQL)]
  end

  subgraph external [External]
    RT["OpenAI Realtime WebRTC"]
    Chat["OpenAI Chat / Responses"]
    Cursor["Cursor SDK"]
    Wiki["Wikipedia API"]
  end

  Web -->|"REST Bearer JWT"| API
  Ext -->|"REST Bearer JWT"| API
  Web <-->|"WebRTC + data channel"| RT
  API -->|"mint client secret"| RT
  API --> PG
  API --> Chat
  API --> Cursor
  API --> Wiki
```
