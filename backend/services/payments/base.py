"""Payment provider interface. The app only talks to `get_provider()`; add Przelewy24 / PayU / Tpay as a new class."""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Literal, Optional

from fastapi import Request

from models import Account, CheckoutIn, Payment


@dataclass
class ChargeResult:
    status: Literal["paid", "failed", "redirect"]
    provider_ref: str = ""
    error: Optional[str] = None
    redirect_url: Optional[str] = None  # real gateways: send the user to their payment page


@dataclass
class WebhookEvent:
    payment_id: str
    status: Literal["paid", "failed"]
    provider_ref: str = ""


class PaymentProvider(ABC):
    name: str

    @abstractmethod
    async def charge(self, payment: Payment, data: CheckoutIn, account: Account) -> ChargeResult:
        """Start a payment. Card payments should also register the card for monthly auto-renewal."""

    @abstractmethod
    async def charge_renewal(self, payment: Payment, account: Account) -> ChargeResult:
        """Charge a saved card for the next period (card subscriptions only)."""

    @abstractmethod
    async def parse_webhook(self, request: Request) -> Optional[WebhookEvent]:
        """Verify the gateway's signed notification and translate it; None = ignore."""

    async def cancel_recurring(self, account: Account) -> None:
        """Stop future card charges at the gateway (no-op by default)."""
