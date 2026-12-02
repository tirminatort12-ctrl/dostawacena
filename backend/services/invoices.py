"""Subscription invoices: numbering, storage and PDF rendering (reportlab, bundled font for Polish characters)."""
import io
from datetime import datetime, timezone
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from core.config import PLAN_DAYS, PLAN_VAT_RATE, SELLER
from core.db import db
from models import Account, Invoice, InvoiceLine, Payment
from services.payments import is_test_mode

FONT_DIR = Path(__file__).resolve().parent.parent / "assets" / "fonts"
pdfmetrics.registerFont(TTFont("Sans", str(FONT_DIR / "FreeSans.ttf")))
pdfmetrics.registerFont(TTFont("SansBold", str(FONT_DIR / "FreeSansBold.ttf")))

PRODUCT_NAME = "Abonament DostawaCena — kontrola cen dostaw ({days} dni)"
METHOD_LABEL = {"card": "karta płatnicza", "blik": "BLIK"}


async def _next_number(today: datetime) -> str:
    doc = await db.counters.find_one_and_update(
        {"key": f"invoice-{today:%Y-%m}"}, {"$inc": {"seq": 1}}, upsert=True, return_document=True)
    return f"FV/{doc['seq']}/{today:%m}/{today:%Y}"


async def create(acc: Account, payment: Payment) -> Invoice:
    today = datetime.now(timezone.utc)
    gross = round(payment.amount_gross, 2)
    net = round(gross / (1 + PLAN_VAT_RATE / 100), 2)
    line = InvoiceLine(name=PRODUCT_NAME.format(days=PLAN_DAYS), price_net=net, vat_rate=PLAN_VAT_RATE,
                       total_net=net, total_vat=round(gross - net, 2), total_gross=gross)
    inv = Invoice(number=await _next_number(today), user_id=acc.user_id, payment_id=payment.id,
                  issue_date=today.date().isoformat(), sale_date=today.date().isoformat(), seller=SELLER,
                  buyer=acc.company, lines=[line], total_net=line.total_net, total_vat=line.total_vat,
                  total_gross=line.total_gross, pay_method=payment.method, test_mode=is_test_mode())
    await db.invoices.insert_one(inv.to_mongo())
    return inv


def _zl(v: float) -> str:
    return f"{v:,.2f}".replace(",", " ").replace(".", ",") + " zł"


def render_pdf(inv: Invoice) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    x0, y = 20 * mm, h - 25 * mm

    if inv.test_mode:
        c.setFillColor(colors.HexColor("#b45309"))
        c.setFont("SansBold", 9)
        c.drawString(x0, h - 12 * mm, "DOKUMENT TESTOWY — płatność symulowana, nie stanowi faktury VAT")
    c.setFillColor(colors.black)
    c.setFont("SansBold", 18)
    c.drawString(x0, y, f"Faktura VAT nr {inv.number}")
    c.setFont("Sans", 10)
    c.drawRightString(w - x0, y + 2, f"Data wystawienia: {inv.issue_date}")
    c.drawRightString(w - x0, y - 12, f"Data sprzedaży: {inv.sale_date}")

    y -= 22 * mm
    for col, title, party in ((x0, "Sprzedawca", inv.seller), (w / 2 + 5 * mm, "Nabywca", inv.buyer.model_dump())):
        yy = y
        c.setFont("SansBold", 10)
        c.drawString(col, yy, title)
        c.setFont("Sans", 10)
        for text in (party.get("name") or "—", party.get("address") or "",
                     f"NIP: {party['nip']}" if party.get("nip") else "", party.get("email") or ""):
            if text:
                yy -= 14
                c.drawString(col, yy, text)

    y -= 30 * mm
    cols = [x0, x0 + 85 * mm, x0 + 100 * mm, x0 + 122 * mm, x0 + 137 * mm, x0 + 155 * mm]
    heads = ["Nazwa", "Ilość", "Cena netto", "VAT", "Kwota VAT", "Brutto"]
    c.setFillColor(colors.HexColor("#f1f5f9"))
    c.rect(x0 - 2, y - 4, w - 2 * x0 + 4, 16, stroke=0, fill=1)
    c.setFillColor(colors.black)
    c.setFont("SansBold", 9)
    for cx, head in zip(cols, heads):
        c.drawString(cx, y, head)
    c.setFont("Sans", 9)
    for ln in inv.lines:
        y -= 18
        c.drawString(cols[0], y, ln.name[:52])
        for cx, val in zip(cols[1:], [f"{ln.quantity:g} {ln.unit}", _zl(ln.price_net), f"{ln.vat_rate:g}%",
                                      _zl(ln.total_vat), _zl(ln.total_gross)]):
            c.drawString(cx, y, val)

    y -= 30
    c.setFont("Sans", 10)
    for label, val in (("Razem netto", inv.total_net), ("VAT", inv.total_vat)):
        c.drawRightString(w - x0 - 35 * mm, y, label)
        c.drawRightString(w - x0, y, _zl(val))
        y -= 15
    c.setFont("SansBold", 12)
    c.drawRightString(w - x0 - 35 * mm, y - 2, "Do zapłaty")
    c.drawRightString(w - x0, y - 2, _zl(inv.total_gross))

    y -= 30
    c.setFont("Sans", 10)
    c.drawString(x0, y, f"Sposób płatności: {METHOD_LABEL[inv.pay_method]} — zapłacono")
    if inv.seller.get("bank"):
        c.drawString(x0, y - 14, f"Rachunek: {inv.seller['bank']}")
    c.showPage()
    c.save()
    return buf.getvalue()
