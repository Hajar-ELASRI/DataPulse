# Local performance record

This is a transparent record of a single verification run, not a production benchmark.

| Field | Result |
|---|---|
| Run date | 2026-10-13 |
| Engine | Apache Spark 3.5.4, `local[*]` in Docker |
| Input | `datasets/historical_orders.csv` (13 CSV rows) |
| Bronze rows | 13 |
| Silver rows | 10 |
| Rejected/deduplicated | 3 |
| End-to-end duration | 31.145 seconds |

The timing includes local Spark startup, CSV parsing, Parquet writes, aggregations, and quality checks. It must not be extrapolated to production throughput. Re-run `docker compose --profile batch run --rm spark`; the generated `data/gold/run_metrics.json` records the latest local result.
