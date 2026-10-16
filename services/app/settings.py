import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://datapulse:datapulse@localhost:5432/datapulse")
KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
KAFKA_TOPIC = os.getenv("KAFKA_TOPIC", "ecommerce-events")
