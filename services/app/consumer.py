import json, logging
from kafka import KafkaConsumer
from sqlalchemy import create_engine, text
from .schemas import EcommerceEvent
from .settings import DATABASE_URL, KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
INSERT = text("""INSERT INTO events (event_id,event_type,source,event_ts,customer_id,product_id,product_name,category,region,quantity,unit_price,amount,payload)
VALUES (:event_id,:event_type,:source,:event_ts,:customer_id,:product_id,:product_name,:category,:region,:quantity,:unit_price,:amount,CAST(:payload AS jsonb))
ON CONFLICT (event_id) DO NOTHING""")
def main() -> None:
    engine = create_engine(DATABASE_URL)
    consumer = KafkaConsumer(KAFKA_TOPIC, bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS, group_id="datapulse-writer",
      auto_offset_reset="earliest", enable_auto_commit=True, value_deserializer=lambda raw: json.loads(raw.decode("utf-8")))
    for message in consumer:
        try:
            event = EcommerceEvent.model_validate(message.value)
            values = event.model_dump(mode="json"); values["payload"] = json.dumps(message.value)
            with engine.begin() as connection: connection.execute(INSERT, values)
        except Exception:
            logging.exception("discarded malformed event at offset %s", message.offset)
if __name__ == "__main__": main()
