# Diagram: extension architecture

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
