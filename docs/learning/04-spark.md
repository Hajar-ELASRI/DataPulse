# Spark

Spark processes data in parallel across a cluster and is useful for historical-scale transformations. `pipelines/spark/historical_pipeline.py` uses real Spark DataFrame transformations to read CSV, cast types, reject invalid rows, deduplicate IDs with a window function, and write Parquet. Run `docker compose --profile batch run --rm spark`. Know: DataFrames, lazy evaluation, shuffles, partitions, joins. Interview prompt: When would Pandas be preferable to Spark?
