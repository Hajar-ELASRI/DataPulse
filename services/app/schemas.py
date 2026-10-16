from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field

class EcommerceEvent(BaseModel):
    event_id: UUID
    event_type: Literal["product_view", "purchase", "payment", "inventory_update"]
    source: Literal["synthetic", "historical"] = "synthetic"
    event_ts: datetime
    customer_id: str = Field(min_length=1)
    product_id: str = Field(min_length=1)
    product_name: str = Field(min_length=1)
    category: str = Field(min_length=1)
    region: str = Field(min_length=1)
    quantity: int = Field(default=1, gt=0)
    unit_price: Decimal = Field(default=Decimal("0"), ge=0)
    amount: Decimal = Field(default=Decimal("0"), ge=0)
