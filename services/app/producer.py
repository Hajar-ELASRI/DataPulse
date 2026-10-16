import json, logging, os, time
from kafka import KafkaProducer
from uuid import uuid4
from .generator import generate_event
from .settings import KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
def main() -> None:
    producer = KafkaProducer(bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
      value_serializer=lambda event: json.dumps(event, default=str).encode("utf-8"), acks="all")
    run_id = os.getenv("EVENT_RUN_ID", str(uuid4()))
    logging.info("starting producer run_id=%s", run_id)
    sequence = 0
    while True:
        event = generate_event(sequence, run_id=run_id).model_dump(mode="json")
        producer.send(KAFKA_TOPIC, key=str(event["event_id"]).encode(), value=event)
        if sequence % 10 == 0: producer.flush()
        logging.info("produced %s %s", event["event_type"], event["event_id"])
        sequence += 1; time.sleep(1)
if __name__ == "__main__": main()
