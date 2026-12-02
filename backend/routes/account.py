from fastapi import APIRouter, Depends, HTTPException, Request, Response

from core.auth import user_id
from core.db import db
from models import CheckoutIn, Company, Invoice, Payment
from services import billing, invoices
from services.payments import get_provider

router = APIRouter(tags=["account"])


@router.get("/account")
async def get_account(uid: str = Depends(user_id)):
    return billing.account_view(await billing.get_account(uid))


@router.put("/account/company")
async def update_company(body: Company, uid: str = Depends(user_id)):
    await billing.get_account(uid)
    await db.accounts.update_one({"user_id": uid}, {"$set": {"company": body.model_dump()}})
    return billing.account_view(await billing.get_account(uid))


@router.post("/billing/checkout")
async def checkout(body: CheckoutIn, uid: str = Depends(user_id)):
    result = await billing.checkout(uid, body)
    result["account"] = billing.account_view(await billing.get_account(uid))
    return result


@router.post("/billing/cancel")
async def cancel(uid: str = Depends(user_id)):
    return billing.account_view(await billing.cancel_auto_renew(uid))


@router.get("/billing/payments")
async def payments(uid: str = Depends(user_id)):
    docs = await db.payments.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(200)
    numbers = {i["id"]: i["number"] for i in await db.invoices.find({"user_id": uid}, {"_id": 0, "id": 1, "number": 1}).to_list(500)}
    return [{**Payment.from_mongo(d).model_dump(), "invoice_number": numbers.get(d.get("invoice_id"))} for d in docs]


@router.get("/billing/invoices/{invoice_id}/pdf")
async def invoice_pdf(invoice_id: str, uid: str = Depends(user_id)):
    inv = Invoice.from_mongo(await db.invoices.find_one({"id": invoice_id, "user_id": uid}, {"_id": 0}))
    if not inv:
        raise HTTPException(404, "invoice_not_found")
    name = inv.number.replace("/", "-")
    return Response(invoices.render_pdf(inv), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{name}.pdf"'})


@router.post("/billing/webhook/{provider}")
async def webhook(provider: str, request: Request):
    """Real gateways (Przelewy24, PayU, Tpay) notify here after a redirect payment."""
    gateway = get_provider()
    if provider != gateway.name:
        raise HTTPException(404, "unknown_provider")
    event = await gateway.parse_webhook(request)
    if event:
        await billing.confirm_from_webhook(event.payment_id, event.status, event.provider_ref)
    return {"ok": True}
