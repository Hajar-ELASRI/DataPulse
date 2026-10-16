"""Historical CSV batch pipeline: raw Bronze → validated Silver → analytical Gold."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path

from pyspark.sql import DataFrame, SparkSession, Window
from pyspark.sql import functions as F

ROOT = Path("/opt/datapulse") if Path("/opt/datapulse").exists() else Path(__file__).resolve().parents[2]
INPUT = ROOT / "datasets" / "historical_orders.csv"
BRONZE = ROOT / "data" / "bronze" / "historical_events"
SILVER = ROOT / "data" / "silver" / "historical_events"
GOLD = ROOT / "data" / "gold"

def fresh_write(frame: DataFrame, path: Path) -> None:
    """Overwrite a deterministic batch target: safe to rerun without duplicate output."""
    frame.write.mode("overwrite").parquet(str(path))

def build_silver(bronze: DataFrame) -> DataFrame:
    typed = bronze.select(
        "event_id", "event_type", F.to_timestamp("event_ts").alias("event_ts"), "customer_id",
        "product_id", "product_name", "category", "region",
        F.col("quantity").cast("int").alias("quantity"),
        F.col("unit_price").cast("decimal(12,2)").alias("unit_price"),
        F.col("amount").cast("decimal(12,2)").alias("amount"), "source", "ingested_at",
    )
    valid = typed.where(
        F.col("event_id").rlike("^[0-9a-fA-F-]{36}$")
        & F.col("event_type").isin("product_view", "purchase", "payment", "inventory_update")
        & F.col("event_ts").isNotNull()
        & F.col("customer_id").isNotNull() & F.col("product_id").isNotNull()
        & (F.col("quantity") > 0) & F.col("unit_price").isNotNull() & (F.col("unit_price") >= 0)
        & F.col("amount").isNotNull() & (F.col("amount") >= 0)
    )
    dedupe = Window.partitionBy("event_id").orderBy(F.col("event_ts").desc())
    return valid.withColumn("row_number", F.row_number().over(dedupe)).where("row_number = 1").drop("row_number")

def write_gold(silver: DataFrame) -> None:
    purchases = silver.where("event_type = 'purchase'")
    daily = purchases.groupBy(F.to_date("event_ts").alias("sale_date")).agg(
        F.round(F.sum("amount"), 2).alias("revenue"), F.count("*").alias("orders"),
        F.round(F.avg("amount"), 2).alias("average_order_value"),
    ).orderBy("sale_date")
    products = purchases.groupBy("product_id", "product_name", "category").agg(
        F.round(F.sum("amount"), 2).alias("revenue"), F.count("*").alias("orders"), F.sum("quantity").alias("units_sold"),
    ).orderBy(F.desc("revenue"))
    regions = purchases.groupBy("region").agg(F.round(F.sum("amount"), 2).alias("revenue"), F.count("*").alias("orders")).orderBy(F.desc("revenue"))
    fresh_write(daily, GOLD / "daily_sales")
    fresh_write(products, GOLD / "product_performance")
    fresh_write(regions, GOLD / "regional_sales")

def main() -> None:
    started = time.perf_counter()
    spark = SparkSession.builder.appName("datapulse-historical-batch").getOrCreate()
    spark.sparkContext.setLogLevel("WARN")
    bronze = spark.read.option("header", True).option("mode", "PERMISSIVE").csv(str(INPUT)).withColumn("source", F.lit("historical")).withColumn("ingested_at", F.lit(datetime.now(timezone.utc)).cast("timestamp"))
    bronze_count = bronze.count()
    fresh_write(bronze, BRONZE)
    silver = build_silver(bronze).cache()
    silver_count = silver.count()
    if bronze_count == 0 or silver_count == 0:
        raise RuntimeError("quality gate failed: batch contains no usable records")
    if silver.select("event_id").distinct().count() != silver_count:
        raise RuntimeError("quality gate failed: duplicate IDs remain in Silver")
    fresh_write(silver, SILVER)
    write_gold(silver)
    duration = round(time.perf_counter() - started, 3)
    metrics = {"input_rows": bronze_count, "silver_rows": silver_count, "rejected_or_duplicate_rows": bronze_count - silver_count, "duration_seconds": duration, "run_at_utc": datetime.now(timezone.utc).isoformat()}
    (GOLD / "run_metrics.json").parent.mkdir(parents=True, exist_ok=True)
    (GOLD / "run_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics))
    spark.stop()

if __name__ == "__main__":
    main()
