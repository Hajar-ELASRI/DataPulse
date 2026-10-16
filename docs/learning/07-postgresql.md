# PostgreSQL

PostgreSQL stores the curated event records in this MVP. `infrastructure/postgres/init.sql` defines the schema; `consumer.py` inserts; `main.py` aggregates. Test through `/docs` or the dashboard. Know: primary keys, indexes, transactions, constraints, and query plans. Interview prompt: How does a primary key prevent duplicate events here?
