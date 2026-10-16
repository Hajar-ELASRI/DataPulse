"""Scheduled orchestration for the DataPulse historical lake pipeline."""
from __future__ import annotations

import json
from datetime import datetime, timedelta
from pathlib import Path

from airflow import DAG
from airflow.operators.bash import BashOperator
from airflow.operators.python import PythonOperator

PROJECT_ROOT = Path("/opt/datapulse")
METRICS_PATH = PROJECT_ROOT / "data" / "gold" / "run_metrics.json"

DEFAULT_ARGS = {
    "owner": "datapulse",
    "retries": 2,
    "retry_delay": timedelta(minutes=2),
}

def assert_batch_quality() -> None:
    """Fail the DAG if the Spark job did not produce a coherent Gold result."""
    if not METRICS_PATH.exists():
        raise FileNotFoundError(f"Spark metrics missing: {METRICS_PATH}")
    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    if metrics["input_rows"] <= 0 or metrics["silver_rows"] <= 0:
        raise ValueError(f"empty batch output: {metrics}")
    if metrics["silver_rows"] > metrics["input_rows"]:
        raise ValueError(f"invalid row counts: {metrics}")
    required = [PROJECT_ROOT / "data" / "gold" / layer for layer in ("daily_sales", "product_performance", "regional_sales")]
    missing = [str(path) for path in required if not path.exists()]
    if missing:
        raise FileNotFoundError(f"Gold layers missing: {missing}")

with DAG(
    dag_id="datapulse_historical_lake",
    description="Run Spark Bronze/Silver/Gold processing and verify outputs.",
    default_args=DEFAULT_ARGS,
    start_date=datetime(2026, 10, 1),
    schedule="@daily",
    catchup=False,
    max_active_runs=1,
    tags=["datapulse", "spark", "quality"],
) as dag:
    run_spark_batch = BashOperator(
        task_id="run_spark_bronze_silver_gold",
        bash_command="spark-submit --master local[*] /opt/datapulse/pipelines/spark/historical_pipeline.py",
        execution_timeout=timedelta(minutes=10),
    )
    verify_gold_quality = PythonOperator(task_id="verify_gold_quality", python_callable=assert_batch_quality)
    run_spark_batch >> verify_gold_quality
