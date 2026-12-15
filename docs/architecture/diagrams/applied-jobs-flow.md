# Diagram: applied jobs flow

```mermaid
flowchart LR
  Page["Job page HTML"] --> Extract["POST /api/applied-jobs"]
  Extract --> LLM["job_extract LLM"]
  LLM --> DB[(applied_jobs)]
  DB --> UI["Applied Jobs UI"]
  UI --> Status["PATCH status"]
  UI --> Research["POST .../research"]
  UI --> Practice["POST .../interviews"]
  Research --> Brief["job_research + Wikipedia"]
  Practice --> Interview["5-question mix interview"]
```
