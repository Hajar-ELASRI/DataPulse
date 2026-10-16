# Architecture

DataPulse separates event creation, transport, persistence, API access, and presentation. This reduces coupling: the producer does not need to know the dashboard exists. In Iteration 1, `services/app/{producer,consumer,main}.py` implement those boundaries. Test the full path with Docker Compose and the dashboard. Know: producer/consumer decoupling, data contracts, idempotency, event time, and query layers. Interview prompt: Why put Kafka between an application and analytics store?
