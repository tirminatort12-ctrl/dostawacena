"""MOCK payment gateway for the test version: no money moves.
Card: any Luhn-valid number succeeds, numbers ending in 0002 are declined (e.g. 4242 4242 4242 4242 works).
BLIK: any 6-digit code succeeds, 000000 is declined."""
import re
import uuid
from typing import Optional

from fastapi import Request

from models import Account, CheckoutIn, Payment
from services.payments.base import ChargeResult, PaymentProvider, WebhookEvent


def _luhn_ok(number: str) -> bool:
    digits = [int(c) for c in number][::-1]
    total = sum(d if i % 2 == 0 else (d * 2 - 9 if d * 2 > 9 else d * 2) for i, d in enumerate(digits))
    return total % 10 == 0


class MockProvider(PaymentProvider):
    name = "mock"

    async def charge(self, payment: Payment, data: CheckoutIn, account: Account) -> ChargeResult:
        ref = f"mock_{uuid.uuid4().hex[:12]}"
        if data.method == "blik":
            code = re.sub(r"\D", "", data.blik_code or "")
            if len(code) != 6:
                return ChargeResult("failed", ref, "blik_invalid")
            return ChargeResult("failed", ref, "blik_declined") if code == "000000" else ChargeResult("paid", ref)
        number = re.sub(r"\D", "", data.card_number or "")
        if not 13 <= len(number) <= 19 or not _luhn_ok(number):
            return ChargeResult("failed", ref, "card_invalid")
        return ChargeResult("failed", ref, "card_declined") if number.endswith("0002") else ChargeResult("paid", ref)

    async def charge_renewal(self, payment: Payment, account: Account) -> ChargeResult:
        return ChargeResult("paid", f"mock_{uuid.uuid4().hex[:12]}")

    async def parse_webhook(self, request: Request) -> Optional[WebhookEvent]:
        return None
