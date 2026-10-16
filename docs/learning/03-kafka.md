# Kafka

Kafka is a durable append-only event log. Producers write to a topic; consumer groups read it independently. DataPulse uses the `ecommerce-events` topic in `producer.py` and `consumer.py`. Start the stack and inspect consumer logs to test it. Know: topics, partitions, offsets, consumer groups, and delivery semantics. Interview prompt: What can cause duplicate delivery and how do you design for it?
