"""Pure helpers: name normalisation, VAT and pack-size math."""
import re
import unicodedata
from typing import Optional

from models import Item

PACK_BASE = {"g": ("kg", 0.001), "kg": ("kg", 1.0), "ml": ("l", 0.001), "l": ("l", 1.0), "szt": ("szt", 1.0)}
UNIT_ALIASES = {"szt.": "szt", "sztuka": "szt", "pcs": "szt", "шт": "szt", "шт.": "szt", "op": "op", "op.": "op",
                "opak": "op", "opak.": "op", "упак": "op", "упак.": "op", "kg.": "kg", "кг": "kg", "l.": "l",
                "litr": "l", "л": "l", "g.": "g", "г": "g", "ml.": "ml", "мл": "ml"}


def name_key(text: str) -> str:
    s = (text or "").lower().replace("ł", "l")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9а-яё%]+", " ", s)
    return " ".join(s.split())


def norm_unit(unit: Optional[str]) -> Optional[str]:
    if not unit:
        return None
    u = unit.strip().lower()
    return UNIT_ALIASES.get(u, u)


def gross_from_net(net: Optional[float], vat: Optional[float]) -> Optional[float]:
    if net is None or vat is None:
        return None
    return round(net * (1 + vat / 100), 4)


def net_from_gross(gross: Optional[float], vat: Optional[float]) -> Optional[float]:
    if gross is None or vat is None:
        return None
    return round(gross / (1 + vat / 100), 4)


def pack_base(size: Optional[float], unit: Optional[str]):
    unit = norm_unit(unit)
    if not size or unit not in PACK_BASE:
        return None
    base, factor = PACK_BASE[unit]
    return base, size * factor


def price_of(item: Item, tax: str) -> Optional[float]:
    return item.unit_price_net if tax == "net" else item.unit_price_gross


def set_price(item: Item, value: Optional[float], tax: str) -> None:
    if tax == "net":
        item.unit_price_net = value
        item.unit_price_gross = gross_from_net(value, item.vat_rate)
    else:
        item.unit_price_gross = value
        item.unit_price_net = net_from_gross(value, item.vat_rate)
    if item.quantity and item.unit_price_net is not None:
        item.total_net = round(item.quantity * item.unit_price_net, 2)


def set_prev_price(item: Item, value: Optional[float], tax: str) -> None:
    if tax == "net":
        item.manual_prev_net = value
        item.manual_prev_gross = gross_from_net(value, item.vat_rate)
    else:
        item.manual_prev_gross = value
        item.manual_prev_net = net_from_gross(value, item.vat_rate)


def fill_missing_prices(item: Item) -> None:
    if item.unit_price_net is None and item.total_net and item.quantity:
        item.unit_price_net = round(item.total_net / item.quantity, 4)
    if item.unit_price_net is None:
        item.unit_price_net = net_from_gross(item.unit_price_gross, item.vat_rate)
    if item.unit_price_gross is None:
        item.unit_price_gross = gross_from_net(item.unit_price_net, item.vat_rate)
