from core.config import PAYMENT_PROVIDER
from services.payments.base import ChargeResult, PaymentProvider, WebhookEvent
from services.payments.mock import MockProvider

_PROVIDERS: dict[str, type[PaymentProvider]] = {"mock": MockProvider}


def get_provider() -> PaymentProvider:
    return _PROVIDERS[PAYMENT_PROVIDER]()


def is_test_mode() -> bool:
    return PAYMENT_PROVIDER == "mock"


__all__ = ["ChargeResult", "PaymentProvider", "WebhookEvent", "get_provider", "is_test_mode"]
