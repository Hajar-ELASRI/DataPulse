# DataPulse — implementation report

This document is the single source of truth for work completed so far. It separates verified behavior from configured-but-unverified components.

## Project objective

DataPulse is a local e-commerce data engineering platform that combines simulated streaming events with historical batch processing. Its current purpose is a portfolio demonstration of Kafka ingestion, validated persistence, Spark lake processing, FastAPI analytics, and a React dashboard.

## Current architecture

```text
Synthetic event generator → Kafka → validated consumer → PostgreSQL → FastAPI → React dashboard

Historical CSV → Spark → Bronze Parquet → Silver Parquet → Gold Parquet
                                  ↑
                         Airflow DAG (verified locally)
```

Streaming and historical data are deliberately distinct: every streaming event has `source=synthetic`; historical batch data is assigned `source=historical`.

## Iteration 1 — streaming MVP

### Implemented

- Docker Compose services for PostgreSQL, Kafka in KRaft mode, producer, consumer, API, and dashboard.
- Deterministic Python event generator creating views, purchases, payments, and inventory updates.
- Kafka producer and Pydantic-validating consumer.
- PostgreSQL event table with UUID primary key and `ON CONFLICT DO NOTHING` idempotency.
- FastAPI analytics endpoints for KPIs, sales, products, regions, and incoming events.
- React/TypeScript dark operational dashboard with live refresh.
- A unit test for generator reproducibility.

### Verified

- All six MVP containers ran successfully.
- Kafka events reached PostgreSQL through the consumer.
- API health and analytics endpoints returned persisted live data.
- Dashboard returned HTTP 200.
- Packaged Python test passed: `1 passed`.

### Main files

- `services/app/generator.py`
- `services/app/producer.py`
- `services/app/consumer.py`
- `services/app/main.py`
- `infrastructure/postgres/init.sql`
- `dashboard/src/main.tsx`
- `docker-compose.yml`

## Iteration 2 — Spark lake pipeline

### Implemented

- Historical CSV fixture under `datasets/historical_orders.csv`.
- Real Apache Spark 3.5.4 batch job under `pipelines/spark/historical_pipeline.py`.
- Bronze: raw CSV rows plus source and ingestion timestamp, written as Parquet.
- Silver: timestamp/numeric conversion, validity filtering, and event ID deduplication using a Spark window.
- Gold: daily sales, product performance, and regional-sales Parquet aggregates.
- Data-quality gates for empty input/output and duplicates remaining in Silver.
- Idempotent batch outputs through deterministic overwrite writes.

### Verified

The pipeline was run inside Docker Spark:

| Metric | Verified value |
|---|---:|
| Input CSV rows | 13 |
| Valid Silver rows | 10 |
| Rejected or deduplicated rows | 3 |
| First local end-to-end time | 31.145 seconds |

The timing includes Spark startup and is not a production performance claim. Full details are in `docs/performance.md`.

### Run command

```powershell
docker compose --profile batch run --rm spark
```

## Iteration 3 — orchestration and reliability

### Implemented

- Dedicated Airflow/PySpark Dockerfile in `orchestration/Dockerfile`.
- `datapulse_historical_lake` DAG in `dags/historical_lake_pipeline.py`.
- Daily schedule, no catchup, maximum one active run, two retries, and a two-minute retry delay.
- Spark task followed by a Gold-output and row-count quality task.

### Verified

- Airflow 2.10.5 starts locally and discovers `datapulse_historical_lake`.
- A real `airflow dags test datapulse_historical_lake 2026-10-16` completed the Spark and Gold-quality path.
- The resulting Gold metrics record 13 input rows, 10 Silver rows, 3 rejected/deduplicated rows, and a 39.001-second local run.
- The local Windows bind mount requires Airflow to run as root so Spark can overwrite output produced by the standalone Spark container. This is documented as a local-only compatibility setting.

### Intended command

```powershell
docker compose --profile orchestration up --build airflow
```

The intended UI address is `http://localhost:8082`.

## Iteration 4 — presentation and repository readiness

### Implemented

- Navigable dashboard views: overview, sales, product performance, streaming activity, pipeline monitoring, and an explicit customer-analytics unavailable state.
- Category/date controls sent to FastAPI and applied in parameterized SQL queries.
- Streaming event table and live event-rate status.
- Pipeline panel distinguishes observed stream state from configured-but-not-live-observable stages.
- Mermaid architecture diagram and demo guide.
- GitHub Actions workflow for backend tests and dashboard build.
- Frontend lockfile for reproducible installs.

### Reference-driven dashboard redesign

- Rebuilt the React dashboard around the user's dark purple reference: framed workspace, black navigation rail, live activity feed, four product tiles, and a full-width revenue chart.
- Kept all displayed metrics connected to the existing API. The quick date controls, category/date filters, navigation, and detail pages remain interactive.
- Updated the sales timeline to return full date-and-time buckets so multi-day selections retain chronological order.
- Verified the production frontend build and the redesigned page in the local browser with live data.
- Removed the outer frame margins so the dashboard occupies the full browser viewport; internal card spacing and responsive layouts remain.
- Prepared three editable SVG logo directions (Orbit Pulse, Flow Nodes, and Monogram D) with a comparison page at `/logo-options.html`; no option has been applied to the dashboard pending the user's choice.
- After user feedback that the signal-shaped logos were unappealing, replaced the comparison page with three shape-distinct concepts: a typographic wordmark, layered data symbol, and angular forward mark. The earlier SVG explorations remain in the repository for reference.
- The user selected the first generated abstract mark paired with the modern DataPulse wordmark. Saved the approved image concept as `dashboard/public/datapulse-logo-approved-concept.png` and integrated a clean scalable interpretation of its three-part mark as `dashboard/public/datapulse-mark.svg` beside live DataPulse text in the sidebar. The generated transparent extractions had edge artifacts, so they were not used in the interface.
- Added two further live-data visualizations to both Dashboard and Sales analytics: an hourly/daily orders bar chart derived from `/api/sales-over-time`, and a category-revenue donut derived from `/api/products`. The existing revenue area chart and regional comparison bars remain. Empty states explicitly say when the selected period has no data; category percentages are labeled as shares of top-product revenue because `/api/products` returns the top eight products.
- The new frontend production build succeeds both locally and inside Docker. The populated Orders and Category charts were visually verified on both Dashboard and Sales analytics through a temporary local Vite preview fed by snapshots of real Docker API responses (2,115 orders and four product categories); the temporary fixtures were removed afterward. Windows host connections to Docker-published ports 5174 and 8001 initially reset despite healthy containers, with WSL reporting `WSAENOBUFS`. After restarting Docker Desktop and WSL, the project services were restarted and both `http://localhost:5174/` and `http://localhost:8001/api/overview` returned HTTP 200; all six dashboard API endpoints responded successfully from Windows.

### Verified

- Updated FastAPI source compiles.
- Docker Compose configuration validates.
- Dashboard production TypeScript/Vite build succeeds locally.
- The rebuilt dashboard responds with HTTP 200.
- API filtering was exercised against live PostgreSQL data; for example, a `Footwear` filter returned the matching `Atlas Runner` product aggregate.
- The generator now assigns an invocation-specific run ID to event UUID generation, preventing a producer restart from replaying an identical event-ID sequence.
- The project was published to the private GitHub repository [Hajar-ELASRI/DataPulse](https://github.com/Hajar-ELASRI/DataPulse) on the `main` branch. The first GitHub Actions run exposed a Python import-path issue in the test command; changing it to `python -m pytest tests -q` produced a successful second run for both backend and dashboard jobs.

### Not yet verified

- No screenshots have been created.

## How to run

### Streaming MVP

```powershell
docker compose up --build
```

Local ports intentionally avoid existing services on the development machine:

- Dashboard: `http://localhost:5174`
- API documentation: `http://localhost:8001/docs`
- PostgreSQL: host port `5433`

### Test

```powershell
docker compose run --rm --no-deps api pytest tests -q
```

### Stop

```powershell
docker compose down
```

Use `docker compose down -v` only when intentionally deleting the local PostgreSQL volume.

## Known limitations

- Gold Parquet aggregates are not yet exposed through FastAPI or the dashboard.
- Consumer auto-commit could lose an event after an abnormal failure; a dead-letter topic and explicit offset coordination are future reliability work.
- The generator uses generation time and does not simulate event-time delay.
- Customer profiles, retention, and cohort analytics are not implemented.
- AWS/S3/Athena are not implemented and no cloud deployment is claimed.

## Technical concepts to study

1. Kafka topics, offsets, consumer groups, and at-least-once delivery.
2. Idempotent writes and primary-key-based deduplication.
3. Event time versus ingestion time.
4. Bronze/Silver/Gold lake design and Parquet storage.
5. Spark lazy execution, shuffles, and window functions.
6. Airflow DAGs, retries, schedules, and backfills.
7. API query layers and parameterized SQL.
8. Docker Compose networks, volumes, profiles, and health checks.

## Interview questions

1. How does DataPulse prevent duplicate revenue when Kafka replays an event?
2. Why use Kafka between the producer and PostgreSQL?
3. Why preserve raw records in Bronze before cleaning them?
4. How does the Spark job decide whether a row reaches Silver?
5. Why use Parquet for Gold analytical datasets?
6. Why orchestrate Spark with Airflow rather than process each Kafka event with Airflow?
7. How would you add a dead-letter queue for malformed events?
8. How would you expose Gold aggregates safely to the dashboard?
9. Why must a dashboard distinguish unimplemented analytics from zero-valued results?
10. What would you change before deploying this platform to AWS?

An expanded French interview-preparation page is available in Notion under **Préparation — entretiens de stage et soutenance**: [DataPulse — préparation complète aux entretiens](https://app.notion.com/p/3fb6eb5b679581b78f25c47827255196). It documents the implemented architecture, local evidence and limitations, plus 60 short question-and-answer pairs for rehearsal.

## Recommended next actions

1. Capture genuine screenshots of the verified UI and pipeline run.
2. Connect Gold data to a query/API layer.
3. Add a Kafka dead-letter topic and explicit consumer commit behavior.
4. Push only after reviewing the repository and running CI.
