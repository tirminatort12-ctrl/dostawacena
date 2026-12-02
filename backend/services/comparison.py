"""Comparison engine: matches each item with its previous price and computes deltas."""
from difflib import SequenceMatcher
from typing import Optional

from models import Delivery, Item
from services import price_memory
from services.pricing import name_key, norm_unit, pack_base, price_of

FUZZY_THRESHOLD = 0.86
BIG_CHANGE_PCT = 15.0
EPS = 0.005
SERIES_MAX = 12


def match_history(item: Item, history: list[dict], supplier_key: str, mode: str) -> tuple[Optional[dict], list[dict]]:
    """Returns (previous record, all matching records newest first). History is sorted newest first,
    so the previous price is always the latest matching invoice (also when only the grammage in the name changed)."""
    key = name_key(item.name)
    if not key:
        return None, []
    pool = [h for h in history if mode == "any" or not supplier_key or h["supplier_key"] == supplier_key]
    matches = [h for h in pool if h["name_key"] == key or SequenceMatcher(None, key, h["name_key"]).ratio() >= FUZZY_THRESHOLD]
    return (matches[0] if matches else None), matches


def price_series(item: Item, cur: Optional[float], delivery: Delivery, matches: list[dict], tax: str) -> list[dict]:
    """Price points for the chart, oldest first, one per delivery, ending with the current delivery."""
    seen, points = set(), []
    for h in matches:
        if h["delivery_id"] in seen or h[f"price_{tax}"] is None:
            continue
        seen.add(h["delivery_id"])
        points.append({"date": h["sort_date"], "price": h[f"price_{tax}"], "delivery_id": h["delivery_id"],
                       "supplier": h["supplier"], "pack_size": h["pack_size"], "pack_unit": h["pack_unit"]})
    points = points[:SERIES_MAX - 1][::-1]
    if cur is not None:
        points.append({"date": delivery.sort_date, "price": cur, "delivery_id": delivery.id, "current": True,
                       "supplier": delivery.supplier, "pack_size": item.pack_size, "pack_unit": item.pack_unit})
    return points


def _attention(item: Item) -> list[str]:
    reasons = []
    if item.uncertain:
        reasons.append("uncertain")
    if not item.name.strip():
        reasons.append("missing_name")
    if item.unit_price_net is None and item.unit_price_gross is None:
        reasons.append("missing_price")
    if item.quantity and item.unit_price_net and item.total_net:
        if abs(item.quantity * item.unit_price_net - item.total_net) > max(0.05, 0.02 * item.total_net):
            reasons.append("sum_mismatch")
    return reasons


def compare_item(item: Item, prev: Optional[dict], tax: str) -> dict:
    cur = price_of(item, tax)
    manual = item.manual_prev_net if tax == "net" else item.manual_prev_gross
    prev_price = manual if manual is not None else (prev[f"price_{tax}"] if prev else None)
    reasons = _attention(item)
    pack_info = None

    if prev and manual is None:
        if norm_unit(prev["unit"]) and norm_unit(item.unit) and norm_unit(prev["unit"]) != norm_unit(item.unit):
            reasons.append("unit_changed")
        cur_pb = pack_base(item.pack_size, item.pack_unit)
        prev_pb = pack_base(prev["pack_size"], prev["pack_unit"])
        if cur_pb and prev_pb and cur_pb[0] == prev_pb[0] and abs(cur_pb[1] - prev_pb[1]) > 1e-9:
            reasons.append("pack_changed")
            if cur and prev_price:
                per_cur, per_prev = cur / cur_pb[1], prev_price / prev_pb[1]
                pack_info = {
                    "base_unit": cur_pb[0],
                    "per_base_prev": round(per_prev, 4),
                    "per_base_cur": round(per_cur, 4),
                    "pct": round((per_cur - per_prev) / per_prev * 100, 2),
                    "extra_cost": round((per_cur - per_prev) * cur_pb[1] * (item.quantity or 0), 2),
                }

    delta_abs = round(cur - prev_price, 4) if cur is not None and prev_price is not None else None
    delta_pct = round(delta_abs / prev_price * 100, 2) if delta_abs is not None and prev_price else None
    effective_pct = pack_info["pct"] if pack_info else delta_pct

    if prev_price is None or cur is None:
        status = "new"
    elif pack_info:
        status = "up" if pack_info["pct"] > 0.05 else "down" if pack_info["pct"] < -0.05 else "same"
    else:
        status = "up" if delta_abs > EPS else "down" if delta_abs < -EPS else "same"

    if effective_pct is not None and abs(effective_pct) >= BIG_CHANGE_PCT:
        reasons.append("big_change")

    if pack_info:
        delta_total = pack_info["extra_cost"]
    elif delta_abs is not None and item.quantity:
        delta_total = round(delta_abs * item.quantity, 2)
    else:
        delta_total = None

    return {
        **item.model_dump(),
        "price": cur,
        "line_total": round(cur * item.quantity, 2) if cur is not None and item.quantity else None,
        "prev": None if prev_price is None else {
            "price": prev_price,
            "source": "manual" if manual is not None else "history",
            "date": prev["sort_date"] if prev and manual is None else None,
            "supplier": prev["supplier"] if prev and manual is None else None,
            "name": prev["name"] if prev and manual is None else None,
            "unit": prev["unit"] if prev and manual is None else None,
            "pack_size": prev["pack_size"] if prev and manual is None else None,
            "pack_unit": prev["pack_unit"] if prev and manual is None else None,
        },
        "delta_abs": delta_abs,
        "delta_pct": delta_pct,
        "effective_pct": effective_pct,
        "delta_total": delta_total,
        "pack_info": pack_info,
        "status": status,
        "attention": reasons,
    }


def summarize(rows: list[dict]) -> dict:
    return {
        "total": len(rows),
        "up": sum(r["status"] == "up" for r in rows),
        "down": sum(r["status"] == "down" for r in rows),
        "same": sum(r["status"] == "same" for r in rows),
        "new": sum(r["status"] == "new" for r in rows),
        "attention": sum(bool(r["attention"]) for r in rows),
        "total_delta": round(sum(r["delta_total"] or 0 for r in rows), 2),
        "total_current": round(sum(r["line_total"] or 0 for r in rows), 2),
    }


async def build(delivery: Delivery, tax: str, mode: str) -> dict:
    history = await price_memory.history_before(delivery)
    supplier_key = name_key(delivery.supplier)
    match_mode = "any" if delivery.baseline_ids else mode
    rows = []
    for it in delivery.items:
        prev, matches = match_history(it, history, supplier_key, match_mode)
        row = compare_item(it, prev, tax)
        row["series"] = price_series(it, row["price"], delivery, matches, tax)
        rows.append(row)
    data = delivery.model_dump(exclude={"items", "owner_id"})
    data["baselines"] = await price_memory.baselines_info(delivery) if delivery.baseline_ids else []
    return {"delivery": data, "items": rows, "summary": summarize(rows), "tax": tax, "mode": mode}
