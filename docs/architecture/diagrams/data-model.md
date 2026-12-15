# Diagram: data model

```mermaid
erDiagram
  users ||--o{ interviews : owns
  users ||--o| user_profile : has
  users ||--o{ applied_jobs : saves
  users ||--o{ llm_usage_events : generates
  interviews ||--o{ interview_questions : has
  interviews ||--o| interview_summary : graded_as
  interviews ||--o{ whiteboard_submissions : captures
  applied_jobs ||--o{ interviews : practice
  topics ||--o{ concepts : contains
  interview_questions }o--|| topics : tagged
  interview_questions }o--o| concepts : tagged
  llm_api_keys ||--o{ llm_feature_settings : keyed_by
  llm_api_keys ||--o{ llm_usage_events : attributed
```
