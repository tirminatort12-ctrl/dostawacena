"""Price memory: one record per item per delivery, used for "było / stało" comparison."""
import re

from core.db import db
from models import Delivery, now_iso
from services.pricing import name_key, norm_unit


async def sync(delivery: Delivery) -> None:
    """Rebuild price records for a delivery after any change."""
    await db.price_history.delete_many({"delivery_id": delivery.id})
    if delivery.status == "processing":
        return
    supplier_key = name_key(delivery.supplier)
    records = [
        {
            "delivery_id": delivery.id,
            "item_id": it.id,
            "name": it.name,
            "name_key": name_key(it.name),
            "supplier": delivery.supplier,
            "supplier_key": supplier_key,
            "unit": norm_unit(it.unit),
            "pack_size": it.pack_size,
            "pack_unit": norm_unit(it.pack_unit),
            "price_net": it.unit_price_net,
            "price_gross": it.unit_price_gross,
            "vat_rate": it.vat_rate,
            "is_demo": delivery.is_demo,
            "owner_id": delivery.owner_id,
            "sort_date": delivery.sort_date,
            "created_at": delivery.created_at,
            "synced_at": now_iso(),
        }
        for it in delivery.items
        if name_key(it.name) and (it.unit_price_net is not None or it.unit_price_gross is not None)
    ]
    if records:
        await db.price_history.insert_many(records)


def _scope(delivery: Delivery) -> dict:
    """Demo data and each user's data never mix."""
    return {"is_demo": True} if delivery.is_demo else {"owner_id": delivery.owner_id, "is_demo": {"$ne": True}}


async def history_before(delivery: Delivery) -> list[dict]:
    """Price records to compare with, newest first: the attached previous deliveries, or all earlier ones."""
    order = [("sort_date", -1), ("created_at", -1)]
    if delivery.baseline_ids:
        return await db.price_history.find({"delivery_id": {"$in": delivery.baseline_ids}}, {"_id": 0}).sort(order).to_list(10000)
    docs = await db.price_history.find(
        {"delivery_id": {"$ne": delivery.id}, "sort_date": {"$lte": delivery.sort_date}, **_scope(delivery)}, {"_id": 0}
    ).sort(order).to_list(10000)
    return [d for d in docs if d["sort_date"] < delivery.sort_date or d["created_at"] < delivery.created_at]


async def baselines_info(delivery: Delivery) -> list[dict]:
    docs = await db.deliveries.find({"id": {"$in": delivery.baseline_ids}, "is_deleted": {"$ne": True}}, {"_id": 0}).to_list(10)
    out = [{"id": d["id"], "supplier": d.get("supplier", ""), "doc_number": d.get("doc_number", ""),
            "date": d.get("doc_date") or d["created_at"][:10], "status": d["status"]} for d in docs]
    return sorted(out, key=lambda x: x["date"])


async def list_prices(owner_id: str, q: str = "", limit: int = 300) -> list[dict]:
    query = {"owner_id": owner_id, "is_demo": {"$ne": True}}
    if q.strip():
        query["name_key"] = {"$regex": re.escape(name_key(q))}
    docs = await db.price_history.find(query, {"_id": 0}).sort([("sort_date", -1), ("created_at", -1)]).to_list(10000)
    groups: dict[tuple, dict] = {}
    for d in docs:
        key = (d["name_key"], d["supplier_key"])
        g = groups.get(key)
        if g is None:
            groups[key] = {
                "name": d["name"], "supplier": d["supplier"], "unit": d["unit"],
                "pack_size": d["pack_size"], "pack_unit": d["pack_unit"],
                "last_net": d["price_net"], "last_gross": d["price_gross"], "last_date": d["sort_date"],
                "prev_net": None, "prev_gross": None, "prev_date": None, "count": 1,
            }
        else:
            if g["count"] == 1:
                g.update(prev_net=d["price_net"], prev_gross=d["price_gross"], prev_date=d["sort_date"])
            g["count"] += 1
    return sorted(groups.values(), key=lambda g: g["name"].lower())[:limit]
