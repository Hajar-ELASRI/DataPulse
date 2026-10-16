# Python ETL

ETL means extract, transform, load. The producer creates events, Pydantic transforms untrusted JSON into a validated model, and the consumer loads it into PostgreSQL. The historical pipeline extracts CSV, transforms it with Spark, and loads Parquet layers. See `generator.py`, `schemas.py`, `consumer.py`, and `pipelines/spark/historical_pipeline.py`. Run `pytest tests -q` for generator reproducibility. Know: type validation, Decimal for money, structured logging, exception handling, and deterministic random generation. Interview prompt: Why should financial amounts not use float?
