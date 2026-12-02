"""Data models (Pydantic). Mongo documents use a string `id`, never `_id`."""
import uuid
from datetime import datetime, timezone
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

TaxMode = Literal["net", "gross"]
CompareMode = Literal["same", "any"]
Status = Literal["processing", "review", "checked", "error"]


def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class BaseDocument(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)

    @classmethod
    def from_mongo(cls, doc: Optional[dict]):
        if doc is None:
            return None
        data = dict(doc)
        data.pop("_id", None)
        return cls(**data)

    def to_mongo(self) -> dict:
        return self.model_dump()


class FileRef(BaseModel):
    storage_path: str
    filename: str
    content_type: str
    size: int


class Item(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    name: str = ""
    quantity: Optional[float] = None
    unit: str = "szt"
    pack_size: Optional[float] = None
    pack_unit: Optional[str] = None
    unit_price_net: Optional[float] = None
    unit_price_gross: Optional[float] = None
    vat_rate: Optional[float] = None
    total_net: Optional[float] = None
    uncertain: bool = False
    manual_prev_net: Optional[float] = None
    manual_prev_gross: Optional[float] = None


class Delivery(BaseDocument):
    supplier: str = ""
    supplier_nip: str = ""
    doc_number: str = ""
    doc_date: Optional[str] = None
    status: Status = "processing"
    error: Optional[str] = None
    owner_id: Optional[str] = None
    files: List[FileRef] = Field(default_factory=list)
    baseline_ids: List[str] = Field(default_factory=list)
    used_free_check: bool = False
    items: List[Item] = Field(default_factory=list)
    is_demo: bool = False
    created_at: str = Field(default_factory=now_iso)

    @property
    def sort_date(self) -> str:
        return self.doc_date or self.created_at[:10]


class DeliveryUpdate(BaseModel):
    supplier: Optional[str] = None
    supplier_nip: Optional[str] = None
    doc_number: Optional[str] = None
    doc_date: Optional[str] = None
    status: Optional[Literal["review", "checked"]] = None


class ItemUpdate(BaseModel):
    name: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    pack_size: Optional[float] = None
    pack_unit: Optional[str] = None
    vat_rate: Optional[float] = None
    price: Optional[float] = None
    prev_price: Optional[float] = None
    tax: TaxMode = "net"


# ---------- Accounts & billing ----------

PayMethod = Literal["card", "blik"]
PaymentStatus = Literal["pending", "paid", "failed"]


class Company(BaseModel):
    name: str = ""
    nip: str = ""
    address: str = ""
    email: str = ""


class Account(BaseDocument):
    user_id: str
    email: str = ""
    free_used: int = 0
    plan_until: Optional[str] = None
    auto_renew: bool = False
    method: Optional[PayMethod] = None
    company: Company = Field(default_factory=Company)
    created_at: str = Field(default_factory=now_iso)


class Payment(BaseDocument):
    user_id: str
    method: PayMethod
    provider: str
    provider_ref: str = ""
    amount_gross: float
    currency: str = "PLN"
    status: PaymentStatus = "pending"
    error: Optional[str] = None
    renewal: bool = False
    period_from: Optional[str] = None
    period_to: Optional[str] = None
    invoice_id: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)


class InvoiceLine(BaseModel):
    name: str
    quantity: float = 1
    unit: str = "usł."
    price_net: float
    vat_rate: float
    total_net: float
    total_vat: float
    total_gross: float


class Invoice(BaseDocument):
    number: str
    user_id: str
    payment_id: str
    issue_date: str
    sale_date: str
    seller: dict
    buyer: Company
    lines: List[InvoiceLine]
    total_net: float
    total_vat: float
    total_gross: float
    pay_method: PayMethod
    test_mode: bool = True
    created_at: str = Field(default_factory=now_iso)


class CheckoutIn(BaseModel):
    method: PayMethod
    email: str = ""
    blik_code: Optional[str] = None
    card_number: Optional[str] = None
    want_invoice: bool = False
    company: Optional[Company] = None
