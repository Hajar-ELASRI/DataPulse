from app.generator import generate_event

def test_generator_is_reproducible_except_timestamp():
    first = generate_event(7, run_id="test-run").model_dump(exclude={"event_ts"})
    second = generate_event(7, run_id="test-run").model_dump(exclude={"event_ts"})
    assert first == second
    assert first["amount"] >= 0

def test_generator_changes_id_between_runs():
    assert generate_event(7, run_id="run-a").event_id != generate_event(7, run_id="run-b").event_id
