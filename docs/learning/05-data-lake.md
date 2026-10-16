# Data lake

A Bronze/Silver/Gold lake keeps raw, cleaned, and business-ready data separately. DataPulse writes the layers under `data/`: Bronze preserves raw input, Silver types and deduplicates it, and Gold holds dashboard-ready aggregates. The current live dashboard still queries PostgreSQL. Know: Parquet, schema evolution, partitioning, lineage, and idempotent writes. Interview prompt: Why not let dashboards query raw Bronze data?
