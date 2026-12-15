# Diagram: LLM config resolution

```mermaid
flowchart TD
  Call["Feature call"] --> Override{"llm_feature_settings row?"}
  Override -->|yes| Use["provider model key prompt sampling"]
  Override -->|no| Env["Env defaults OPENAI_* / CURSOR_*"]
  Use --> Run["Execute OpenAI or Cursor"]
  Env --> Run
  Run --> Log["Insert llm_usage_events"]
```
