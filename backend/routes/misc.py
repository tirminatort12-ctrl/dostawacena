from fastapi import APIRouter, Depends, Query

from core.auth import user_id
from core.db import db
from services import price_memory
from services.demo import build_demo

router = APIRouter(tags=["misc"])


@router.get("/")
async def health():
    return {"status": "ok"}


@router.get("/prices")
async def prices(q: str = "", limit: int = Query(300, ge=1, le=1000), uid: str = Depends(user_id)):
    return await price_memory.list_prices(uid, q, limit)


@router.post("/demo")
async def load_demo():
    """Public demo (no account needed): replaces previous demo data with a fresh pair."""
    old_ids = [d["id"] for d in await db.deliveries.find({"is_demo": True}, {"id": 1, "_id": 0}).to_list(1000)]
    await db.deliveries.delete_many({"is_demo": True})
    await db.price_history.delete_many({"delivery_id": {"$in": old_ids}})
    previous, current = build_demo()
    for d in (previous, current):
        await db.deliveries.insert_one(d.to_mongo())
        await price_memory.sync(d)
    return {"id": current.id}
