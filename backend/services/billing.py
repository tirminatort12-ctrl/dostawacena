"""Accounts, free checks and subscription periods. Payment gateways live in services/payments/."""
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import HTTPException
from pymongo import ReturnDocument

from core.config import FREE_CHECKS, PLAN_DAYS, PLAN_PRICE_GROSS
from core.db import db
from models import Account, CheckoutIn, Payment, now_iso
from services import invoices
from services.payments import get_provider, is_test_mode


def _now() -> datetime:
    return datetime.now(timezone.utc)


def is_active(acc: Account) -> bool:
    return bool(acc.plan_until) and datetime.fromisoformat(acc.plan_until) > _now()


async def get_account(user_id: str) -> Account:
    doc = await db.accounts.find_one_and_update(
        {"user_id": user_id}, {"$setOnInsert": Account(user_id=user_id).to_mongo()},
        upsert=True, projection={"_id": 0}, return_document=ReturnDocument.AFTER)
    acc = Account.from_mongo(doc)
    if acc.auto_renew and not is_active(acc):
        # Claim this expired period once, so parallel requests never charge twice.
        claim = await db.accounts.update_one({"user_id": user_id, "renew_claim": {"$ne": acc.plan_until}},
                                             {"$set": {"renew_claim": acc.plan_until}})
        if claim.modified_count:
            acc = await renew(acc)
    return acc


def account_view(acc: Account) -> dict:
    active = is_active(acc)
    free_left = max(0, FREE_CHECKS - acc.free_used)
    return {
        "free_total": FREE_CHECKS, "free_used": min(acc.free_used, FREE_CHECKS), "free_left": free_left,
        "plan_active": active, "plan_until": acc.plan_until, "auto_renew": acc.auto_renew, "method": acc.method,
        "can_scan": active or free_left > 0, "price_gross": PLAN_PRICE_GROSS, "plan_days": PLAN_DAYS,
        "company": acc.company.model_dump(), "email": acc.email, "test_mode": is_test_mode(),
    }


async def consume_check(user_id: str) -> bool:
    """Allow one comparison. Returns True when a free check was used; raises 402 when nothing is left."""
    acc = await get_account(user_id)
    if is_active(acc):
        return False
    res = await db.accounts.update_one({"user_id": user_id, "free_used": {"$lt": FREE_CHECKS}}, {"$inc": {"free_used": 1}})
    if not res.modified_count:
        raise HTTPException(402, "payment_required")
    return True


async def refund_check(user_id: str) -> None:
    """Give a free check back when recognition failed completely."""
    await db.accounts.update_one({"user_id": user_id, "free_used": {"$gt": 0}}, {"$inc": {"free_used": -1}})


async def _extend(acc: Account, payment: Payment) -> Account:
    fresh = await db.accounts.find_one({"user_id": acc.user_id}, {"_id": 0, "plan_until": 1})
    acc.plan_until = fresh.get("plan_until")
    start = max(_now(), datetime.fromisoformat(acc.plan_until)) if acc.plan_until else _now()
    end = start + timedelta(days=PLAN_DAYS)
    payment.period_from, payment.period_to = start.isoformat(), end.isoformat()
    acc.plan_until, acc.method = end.isoformat(), payment.method
    acc.auto_renew = payment.method == "card"
    await db.accounts.update_one({"user_id": acc.user_id}, {"$set": {
        "plan_until": acc.plan_until, "method": acc.method, "auto_renew": acc.auto_renew}})
    return acc


async def _settle(acc: Account, payment: Payment, status: str, ref: str, error: Optional[str]) -> Payment:
    payment.status, payment.provider_ref, payment.error = status, ref, error
    if status == "paid":
        acc = await _extend(acc, payment)
        await db.accounts.update_one({"user_id": acc.user_id}, {"$set": {"company": acc.company.model_dump(), "email": acc.email}})
        payment.invoice_id = (await invoices.create(acc, payment)).id
    await db.payments.replace_one({"id": payment.id}, payment.to_mongo(), upsert=True)
    return payment


async def checkout(user_id: str, data: CheckoutIn) -> dict:
    acc = await get_account(user_id)
    company = data.company if data.want_invoice and data.company else acc.company
    company.email = company.email or data.email
    acc.company, acc.email = company, data.email or acc.email  # saved only once the payment succeeds

    provider = get_provider()
    payment = Payment(user_id=user_id, method=data.method, provider=provider.name, amount_gross=PLAN_PRICE_GROSS)
    result = await provider.charge(payment, data, acc)
    if result.status == "redirect":
        await db.payments.insert_one(payment.to_mongo())
        return {"payment": payment.model_dump(), "redirect_url": result.redirect_url}
    payment = await _settle(acc, payment, result.status, result.provider_ref, result.error)
    return {"payment": payment.model_dump(), "redirect_url": None}


async def confirm_from_webhook(payment_id: str, status: str, ref: str) -> None:
    """Called by /api/billing/webhook/{provider} once a real gateway confirms a redirect payment."""
    payment = Payment.from_mongo(await db.payments.find_one({"id": payment_id, "status": "pending"}))
    if payment:
        await _settle(await get_account(payment.user_id), payment, status, ref, None if status == "paid" else "declined")


async def renew(acc: Account) -> Account:
    """Charge the saved card for the next period. In production run this daily from a cron job."""
    payment = Payment(user_id=acc.user_id, method="card", provider=get_provider().name,
                      amount_gross=PLAN_PRICE_GROSS, renewal=True)
    result = await get_provider().charge_renewal(payment, acc)
    await _settle(acc, payment, result.status, result.provider_ref, result.error)
    if result.status != "paid":
        await db.accounts.update_one({"user_id": acc.user_id}, {"$set": {"auto_renew": False}})
        acc.auto_renew = False
    return Account.from_mongo(await db.accounts.find_one({"user_id": acc.user_id}, {"_id": 0}))


async def cancel_auto_renew(user_id: str) -> Account:
    acc = await get_account(user_id)
    await get_provider().cancel_recurring(acc)
    await db.accounts.update_one({"user_id": user_id}, {"$set": {"auto_renew": False, "updated_at": now_iso()}})
    return await get_account(user_id)
