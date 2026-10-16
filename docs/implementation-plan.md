# DataPulse implementation plan

## Final target architecture

```text
CSV → batch ingest → Spark → Bronze → Silver → Gold (Parquet) ─┐
                                                               ├→ query layer → FastAPI → React
synthetic events → Kafka → consumer → validated event store ──┘
Airflow schedules batch, quality checks, and transformations.
```

## Repository map

- `services/app/`: producer, consumer, API, schemas, generator.
- `dashboard/`: Vite React TypeScript dashboard.
- `infrastructure/postgres/`: database schema.
- `docs/learning/`: beginner-friendly technology notes.
- `pipelines/spark/`, `dags/`, `data/{bronze,silver,gold}/`, `datasets/`: implemented batch lake and orchestration assets.

## Compatibility and resource notes

The project uses Python 3.12, PostgreSQL 16, Kafka 3.9 in KRaft mode, Node 22, Spark 3.5.4, Airflow 2.10.5, and Docker Compose. Running streaming plus a local Spark/Airflow run comfortably needs roughly 4 GB RAM. No cloud account or paid resource is required.

## Staged delivery

1. **Done:** containerized stream, API, live dashboard, idempotency, schema checks, and a unit test.
2. **Done:** historical CSV input, real Spark transformations, Parquet Bronze/Silver/Gold layers, idempotent batch overwrite, and quality gates.
3. **Done:** an Airflow DAG schedules the local Spark job and Gold quality verification with retries; the local DAG path was executed successfully.
4. **Done:** dashboard filters/pages and GitHub Actions configuration. Next: screenshots, dead-letter queue, test expansion, monitoring, and exposing Gold aggregates through the API.
5. **Optional:** S3 and Athena after explicit cloud approval.
