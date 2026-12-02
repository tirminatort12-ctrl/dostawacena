import logging

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

from core.config import DB_NAME, MONGO_URL

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

INDEXES: dict[str, list[IndexModel]] = {
    "deliveries": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
        IndexModel([("is_demo", ASCENDING)], name="is_demo"),
        IndexModel([("owner_id", ASCENDING), ("created_at", DESCENDING)], name="owner_created"),
    ],
    "price_history": [
        IndexModel([("delivery_id", ASCENDING)], name="delivery_id"),
        IndexModel([("name_key", ASCENDING)], name="name_key"),
        IndexModel([("sort_date", DESCENDING), ("created_at", DESCENDING)], name="sort_desc"),
        IndexModel([("owner_id", ASCENDING)], name="owner"),
    ],
    "accounts": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True)],
    "payments": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "invoices": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("user_id", ASCENDING)], name="user")],
    "counters": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
