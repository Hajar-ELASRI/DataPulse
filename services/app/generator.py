"""Deterministic synthetic e-commerce event generator."""
from datetime import datetime, timezone
from decimal import Decimal
from random import Random
from uuid import UUID, uuid5
from .schemas import EcommerceEvent

PRODUCTS = [
    ("P-101", "Atlas Runner", "Footwear", Decimal("89.00")),
    ("P-102", "Casablanca Tote", "Accessories", Decimal("42.00")),
    ("P-103", "Rif Hoodie", "Apparel", Decimal("65.00")),
    ("P-104", "Sahara Bottle", "Home", Decimal("28.00")),
]
REGIONS = ["Casablanca-Settat", "Rabat-Salé-Kénitra", "Marrakesh-Safi", "Tanger-Tétouan"]
NAMESPACE = UUID("5c88e2dc-3a36-48ce-babf-b5b2c9414e1d")

def generate_event(sequence: int, seed: int = 42, run_id: str = "default") -> EcommerceEvent:
    rng = Random(seed + sequence)
    product_id, product_name, category, price = PRODUCTS[rng.randrange(len(PRODUCTS))]
    event_type = rng.choices(["product_view", "purchase", "payment", "inventory_update"], [55, 25, 15, 5])[0]
    quantity = rng.randint(1, 3) if event_type in {"purchase", "payment"} else 1
    amount = price * quantity if event_type == "purchase" else Decimal("0")
    return EcommerceEvent(event_id=uuid5(NAMESPACE, f"{run_id}:{seed}:{sequence}"), event_type=event_type,
      event_ts=datetime.now(timezone.utc), customer_id=f"C-{rng.randint(1, 250):04d}", product_id=product_id,
      product_name=product_name, category=category, region=rng.choice(REGIONS), quantity=quantity,
      unit_price=price, amount=amount)
