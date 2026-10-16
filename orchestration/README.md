# Airflow runtime

This image adds Java and PySpark to the official Airflow image so its DAG can execute DataPulse's real local Spark batch job. It is intentionally enabled only through the `orchestration` Compose profile. The Compose service runs as root only for local Windows bind-mount compatibility: Spark must be able to overwrite outputs originally written by the standalone Spark container. Use a non-root service account and managed object storage in production.
