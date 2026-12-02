"""AI document recognition (photo / scan / PDF -> invoice line items).

The only public function is `extract_document([(bytes, mime), ...]) -> dict`.
To switch to another AI vendor (e.g. google-genai SDK with your own key, OpenAI, Azure OCR),
replace `_call_model` below; the rest of the app does not change.
"""
import io
import json
import logging
import os
import re
import tempfile
import uuid

from PIL import Image, ImageOps

from core.config import AI_MODEL, AI_PROVIDER
from models import Item
from services.pricing import fill_missing_prices, norm_unit

logger = logging.getLogger(__name__)


class ExtractionError(Exception):
    """Error codes: unreadable_file, ai_failed, bad_ai_response."""


SYSTEM = "You are a precise accounting assistant that reads Polish delivery documents and returns strict JSON."

PROMPT = """Read this delivery document (Polish faktura VAT, WZ, dowód dostawy, paragon or similar; may be photo with glare).
The attached files are pages or photos of ONE document: merge all pages into one list and do not duplicate
lines that appear twice on overlapping photos.
Return ONLY valid JSON (no markdown) with this shape:
{"supplier": string|null, "supplier_nip": string|null, "doc_number": string|null, "doc_date": "YYYY-MM-DD"|null,
 "items": [{"name": string, "quantity": number|null, "unit": "szt"|"kg"|"l"|"op"|"g"|"ml"|string,
            "pack_size": number|null, "pack_unit": "g"|"kg"|"ml"|"l"|"szt"|null,
            "unit_price_net": number|null, "unit_price_gross": number|null, "vat_rate": number|null,
            "total_net": number|null, "uncertain": boolean}]}
Rules:
- supplier = the seller (Sprzedawca / Dostawca), not the buyer.
- One entry per product line. Skip totals, VAT summaries, payment and transport summary lines.
- Numbers: plain JSON numbers with dot decimals (12.5, not "12,50 zł").
- unit_price_net = "Cena jedn. netto"; unit_price_gross = "Cena jedn. brutto" (null if not printed).
- vat_rate as percent number (23, 8, 5, 0). total_net = "Wartość netto" of the line.
- pack_size/pack_unit = content of ONE unit taken from the product name, e.g. "Masło 200g" -> 200,"g";
  "Olej 5L" -> 5,"l"; "Kubki op. 100 szt" -> 100,"szt". null if not stated.
- Keep the product name as printed (without the price), fix only obvious OCR typos.
- uncertain = true if any value of that line is hard to read or guessed.
- If the document is unreadable or not a delivery document, return {"items": []} with other fields null."""


def _num(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = re.sub(r"[^\d,.\-]", "", str(v).replace("\xa0", "").replace(" ", ""))
    if s.count(",") and s.count("."):
        s = s.replace(".", "").replace(",", ".") if s.rfind(",") > s.rfind(".") else s.replace(",", "")
    else:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def _prepare(data: bytes, mime: str) -> tuple[bytes, str, str]:
    if mime == "application/pdf":
        return data, mime, ".pdf"
    if mime in ("image/heic", "image/heif"):
        return data, mime, ".heic"
    try:
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    except Exception as exc:
        raise ExtractionError("unreadable_file") from exc
    img.thumbnail((2400, 2400))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=90)
    return buf.getvalue(), "image/jpeg", ".jpg"


async def _call_model(files: list[tuple[str, str]]) -> str:
    from emergentintegrations.llm.chat import FileContentWithMimeType, LlmChat, UserMessage

    chat = LlmChat(
        api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"extract-{uuid.uuid4()}", system_message=SYSTEM
    ).with_model(AI_PROVIDER, AI_MODEL)
    return await chat.send_message(
        UserMessage(text=PROMPT, file_contents=[FileContentWithMimeType(file_path=p, mime_type=m) for p, m in files])
    )


def _parse_json(text: str) -> dict:
    text = str(text or "")
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ExtractionError("bad_ai_response")
    try:
        return json.loads(text[start:end + 1])
    except json.JSONDecodeError as exc:
        raise ExtractionError("bad_ai_response") from exc


def _to_items(raw_items) -> list[Item]:
    items = []
    for r in raw_items or []:
        if not isinstance(r, dict) or not str(r.get("name") or "").strip():
            continue
        item = Item(
            name=str(r["name"]).strip(),
            quantity=_num(r.get("quantity")),
            unit=norm_unit(r.get("unit")) or "szt",
            pack_size=_num(r.get("pack_size")),
            pack_unit=norm_unit(r.get("pack_unit")),
            unit_price_net=_num(r.get("unit_price_net")),
            unit_price_gross=_num(r.get("unit_price_gross")),
            vat_rate=_num(r.get("vat_rate")),
            total_net=_num(r.get("total_net")),
            uncertain=bool(r.get("uncertain")),
        )
        fill_missing_prices(item)
        items.append(item)
    return items


async def extract_document(files: list[tuple[bytes, str]]) -> dict:
    """files = [(bytes, mime), ...] — all pages/photos of one document."""
    prepared = [_prepare(data, mime) for data, mime in files]
    with tempfile.TemporaryDirectory() as tmpdir:
        paths = []
        for i, (payload, send_mime, suffix) in enumerate(prepared):
            path = os.path.join(tmpdir, f"page{i}{suffix}")
            with open(path, "wb") as fh:
                fh.write(payload)
            paths.append((path, send_mime))
        try:
            text = await _call_model(paths)
        except Exception as exc:
            logger.exception("AI call failed")
            raise ExtractionError("ai_failed") from exc
    parsed = _parse_json(text)
    date = parsed.get("doc_date")
    return {
        "supplier": str(parsed.get("supplier") or "").strip(),
        "supplier_nip": str(parsed.get("supplier_nip") or "").strip(),
        "doc_number": str(parsed.get("doc_number") or "").strip(),
        "doc_date": date if isinstance(date, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) else None,
        "items": _to_items(parsed.get("items")),
    }
