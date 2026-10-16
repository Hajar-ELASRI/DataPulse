# DataPulse architecture

```mermaid
flowchart LR
  G[Python event generator] --> K[Kafka topic]
  K --> C[Validated consumer]
  C --> P[(PostgreSQL)]
  P --> A[FastAPI]
  A --> D[React dashboard]
  H[Historical CSV] --> S[Spark batch]
  S --> B[Bronze Parquet]
  B --> SI[Silver Parquet]
  SI --> GO[Gold Parquet]
  O[Airflow DAG] -. schedules .-> S
```

The streaming and historical paths remain separate. PostgreSQL serves current dashboard queries; Spark materializes historical Parquet layers. The Airflow DAG is configured to schedule the Spark job, but its runtime remains pending verification.
