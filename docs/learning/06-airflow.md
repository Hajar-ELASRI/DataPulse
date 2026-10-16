# Airflow

Airflow schedules and observes batch workflows as DAGs. `dags/historical_lake_pipeline.py` defines `datapulse_historical_lake`, a daily DAG that runs the real Spark transformation and then validates its Gold outputs. It retries failed tasks twice and prohibits overlapping runs. Start it with `docker compose --profile orchestration up --build airflow`, then open port 8082. Know: DAGs, tasks, schedules, retries, backfills, and idempotency. Interview prompt: Why is Airflow usually not used to process each Kafka event?
