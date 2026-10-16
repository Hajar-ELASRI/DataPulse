# Demo guide

1. Run `docker compose up --build` and open the dashboard at `http://localhost:5174`.
2. Explain that each new event flows from the deterministic generator through Kafka, validation, PostgreSQL, FastAPI, then the browser.
3. Show **Streaming activity** to prove events are live.
4. Use the category and date controls in **Overview** or **Sales analytics**; explain filtering occurs in FastAPI/SQL, not in the browser.
5. Run `docker compose --profile batch run --rm spark`, then inspect `data/gold/run_metrics.json` to demonstrate historical processing, data rejection, and Gold outputs.
6. Open **Pipeline monitoring** and clearly describe which states are observed from the API versus which are configured but not yet live-observable.

## Screenshots

No repository screenshots are included yet. Capture them only after reopening the verified local UI; do not use mock data or edited metrics in portfolio screenshots.
