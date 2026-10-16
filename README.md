# DataPulse

DataPulse is a local, real-time e-commerce analytics platform built as a portfolio-ready data-engineering MVP. A reproducible Python generator emits simulated business events to Kafka; a validated consumer writes idempotently to PostgreSQL; FastAPI exposes live aggregates; and a React dashboard refreshes them every five seconds.

## Architecture

```text
Synthetic generator → Kafka topic → validated consumer → PostgreSQL → FastAPI → React dashboard
                                      │
                                      └─ event_id unique key prevents duplicates

Historical CSV → Spark batch → Bronze (raw Parquet) → Silver (clean Parquet) → Gold (aggregated Parquet)
```

The historical and synthetic paths are explicitly separated using their source fields and stores. Gold is now materialized as Parquet; connecting those aggregates to the API is a later integration task.

## Quick start

1. Copy `.env.example` to `.env` and change `POSTGRES_PASSWORD` before any shared deployment.
2. Run `docker compose up --build`.
3. Open [http://localhost:5174](http://localhost:5174). The API is at [http://localhost:8001/docs](http://localhost:8001/docs).
4. Allow 15–30 seconds for Kafka to initialize and the first events to arrive.

To reset local data deliberately, use `docker compose down -v`, then start the stack again. This deletes the Docker volume containing PostgreSQL data.

## Services

| Service | Role | Port |
|---|---|---|
| PostgreSQL | durable analytical event store | 5433 on the host (5432 inside Compose) |
| Kafka (KRaft) | real-time event transport | 9092 |
| event-producer | one reproducible synthetic event/sec | — |
| event-consumer | validation, deduplication, persistence | — |
| FastAPI | read-only analytics API | 8001 on the host |
| dashboard | live analytics UI | 5174 on the host |
| Spark batch profile | historical CSV → Parquet lake processing | on demand |
| Airflow profile | daily Spark scheduling and Gold quality verification | 8082 on the host |

## Historical batch pipeline

The fixture dataset in `datasets/historical_orders.csv` deliberately includes a duplicate event plus invalid timestamp and price rows. Run the real Spark pipeline on demand:

```powershell
docker compose --profile batch run --rm spark
```

It overwrites local outputs safely on each run:

- `data/bronze/historical_events/`: raw CSV represented as Parquet plus ingestion metadata.
- `data/silver/historical_events/`: typed, valid, deduplicated events.
- `data/gold/`: daily sales, product performance, regional sales, and run metrics.

The pipeline stops if its input or valid output is empty, and verifies that no duplicate event IDs remain in Silver.

## Orchestration

Airflow is isolated behind a separate profile because it embeds a local PySpark runtime and needs more memory than the streaming demo. Start it with:

```powershell
docker compose --profile orchestration up --build airflow
```

Its UI is available at [http://localhost:8082](http://localhost:8082). The `datapulse_historical_lake` DAG runs daily without catchup, executes the actual Spark batch program, retries failed work twice, and fails if Gold outputs or row-count metrics are incoherent. Airflow's `standalone` command creates the local administrator account and prints its generated password to that container's logs.

## Testing

For the Python unit test, create a virtual environment inside `services/`, install `requirements.txt`, then run `pytest tests -q`. The generator test verifies stable fields for a fixed event sequence. Run `docker compose config` to validate Compose interpolation and syntax.

## Data contract and reliability

Each event has a UUID `event_id`, UTC `event_ts`, explicit `source`, customer/product dimensions, and numeric quantity and revenue fields. The consumer validates messages with Pydantic before inserting them. PostgreSQL’s primary key and `ON CONFLICT DO NOTHING` make replayed Kafka messages safe from double-counting. Malformed messages are logged and discarded in this MVP; a dead-letter topic is a planned Iteration 3 improvement.

## Limitations measured honestly

- The dashboard currently uses PostgreSQL as its query layer; Gold Parquet is not yet surfaced in the UI.
- The producer timestamps events when generated; it does not simulate event-time delay.
- Consumer offset commits are automatic, so an abnormal failure after commit could lose an event. Production processing should use explicit commit coordination and a DLQ.
- Airflow is verified only for the local Compose profile; no cloud deployment or production benchmark is claimed.

## CV description

Built a containerized real-time e-commerce analytics platform using Python, Kafka, PostgreSQL, FastAPI, React, and Docker Compose. Implemented schema validation, idempotent event ingestion, and a live operational dashboard.

## LinkedIn description

DataPulse is my hands-on data engineering project for streaming e-commerce analytics. It simulates events, transports them through Kafka, validates and stores them in PostgreSQL, and serves live business metrics to a React dashboard. It also processes historical data into a Spark Bronze/Silver/Gold lake and schedules that batch flow with Airflow.

See [docs/learning](docs/learning) for implementation-oriented learning notes and [docs/implementation-plan.md](docs/implementation-plan.md) for the staged roadmap.
The verified local Spark measurement is in [docs/performance.md](docs/performance.md).
For one consolidated implementation, verification, and learning report, read [docs/project-implementation-report.md](docs/project-implementation-report.md).

## Presentation and CI

The dashboard now offers category and date filtering, dedicated sales/product/stream/pipeline views, empty-state guidance, and explicit unavailable-feature messaging. Filters are executed by the FastAPI/SQL layer. See [docs/demo-guide.md](docs/demo-guide.md) for a repeatable presentation flow and [docs/architecture.md](docs/architecture.md) for the architecture diagram. `.github/workflows/ci.yml` runs backend tests and a production dashboard build on GitHub Actions after the repository is pushed.
