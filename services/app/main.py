from contextlib import asynccontextmanager
from datetime import date
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from .settings import DATABASE_URL

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

@asynccontextmanager
async def lifespan(_: FastAPI):
    yield

app = FastAPI(title="DataPulse API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5174"], allow_methods=["GET"], allow_headers=["*"])

def rows(query: str, **params):
    with engine.connect() as connection:
        return [dict(row) for row in connection.execute(text(query), params).mappings()]

@app.get("/health")
def health():
    rows("SELECT 1")
    return {"status": "ok"}

def filters(category: str | None, start_date: date | None, end_date: date | None) -> tuple[str, dict]:
    if start_date is None and end_date is None:
        start_date = end_date = date.today()
    return """(CAST(:category AS text) IS NULL OR category = CAST(:category AS text))
      AND (CAST(:start_date AS date) IS NULL OR event_ts::date >= CAST(:start_date AS date))
      AND (CAST(:end_date AS date) IS NULL OR event_ts::date <= CAST(:end_date AS date))""", {"category": category, "start_date": start_date, "end_date": end_date}

@app.get("/api/overview")
def overview(category: str | None = None, start_date: date | None = None, end_date: date | None = None):
    clause, params = filters(category, start_date, end_date)
    return rows(f"""SELECT COALESCE(SUM(amount) FILTER (WHERE event_type='purchase'),0)::float AS revenue_today,
      COUNT(*) FILTER (WHERE event_type='purchase') AS orders_today,
      COALESCE(AVG(amount) FILTER (WHERE event_type='purchase'),0)::float AS average_order_value,
      COUNT(*) FILTER (WHERE ingested_at > now() - interval '1 minute') AS events_last_minute
      FROM events WHERE {clause}""", **params)[0]

@app.get("/api/sales-over-time")
def sales_over_time(category: str | None = None, start_date: date | None = None, end_date: date | None = None):
    clause, params = filters(category, start_date, end_date)
    return rows(f"""SELECT to_char(date_trunc('minute', event_ts), 'YYYY-MM-DD HH24:MI') AS bucket,
      COALESCE(SUM(amount),0)::float AS revenue, COUNT(*) FILTER (WHERE event_type='purchase') AS orders
      FROM events WHERE {clause} GROUP BY date_trunc('minute', event_ts) ORDER BY date_trunc('minute', event_ts)""", **params)

@app.get("/api/products")
def products(category: str | None = None, start_date: date | None = None, end_date: date | None = None):
    clause, params = filters(category, start_date, end_date)
    return rows(f"""SELECT product_name, category, COUNT(*) FILTER (WHERE event_type='purchase') AS orders,
      COALESCE(SUM(amount) FILTER (WHERE event_type='purchase'),0)::float AS revenue
      FROM events WHERE {clause} GROUP BY product_name, category ORDER BY revenue DESC LIMIT 8""", **params)

@app.get("/api/regions")
def regions(category: str | None = None, start_date: date | None = None, end_date: date | None = None):
    clause, params = filters(category, start_date, end_date)
    return rows(f"""SELECT region, COALESCE(SUM(amount) FILTER (WHERE event_type='purchase'),0)::float AS revenue
      FROM events WHERE {clause} GROUP BY region ORDER BY revenue DESC""", **params)

@app.get("/api/events")
def recent_events(limit: int = 12, category: str | None = None, start_date: date | None = None, end_date: date | None = None):
    clause, params = filters(category, start_date, end_date)
    return rows(f"""SELECT event_id::text, event_type, product_name, category, region, amount::float, event_ts
      FROM events WHERE {clause} ORDER BY event_ts DESC LIMIT :limit""", limit=min(max(limit, 1), 100), **params)

@app.get("/api/filters")
def available_filters():
    return {"categories": [row["category"] for row in rows("SELECT DISTINCT category FROM events ORDER BY category")]}
