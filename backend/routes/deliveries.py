import asyncio
import logging
import mimetypes
import uuid
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, UploadFile

from core.auth import optional_user_id, user_id
from core.db import db
from models import CompareMode, Delivery, DeliveryUpdate, FileRef, Item, ItemUpdate, TaxMode
from services import billing, comparison, export, price_memory, storage
from services.ai_extractor import ExtractionError, extract_document
from services.pricing import norm_unit, set_prev_price, set_price

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/deliveries", tags=["deliveries"])

ALLOWED = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
           "image/heic": "heic", "image/heif": "heif"}
MAX_BYTES = 20 * 1024 * 1024
MAX_FILES = 10
MAX_PREVIOUS = 4  # up to 5 invoices in one comparison (current + 4 previous)
_tasks: set = set()


async def load(delivery_id: str, uid: Optional[str]) -> Delivery:
    """Demo deliveries are public; everything else only for its owner (else 404)."""
    d = Delivery.from_mongo(await db.deliveries.find_one({"id": delivery_id, "is_deleted": {"$ne": True}}))
    if not d or not (d.is_demo or (uid and d.owner_id == uid)):
        raise HTTPException(404, "delivery_not_found")
    return d


def _owned(uid: str) -> dict:
    return {"owner_id": uid, "is_deleted": {"$ne": True}}


async def save(d: Delivery) -> bool:
    """Saves an existing delivery; never resurrects a soft-deleted one."""
    res = await db.deliveries.replace_one({"id": d.id, "is_deleted": {"$ne": True}}, d.to_mongo())
    if res.matched_count:
        await price_memory.sync(d)
    return bool(res.matched_count)


def _summary(d: Delivery) -> dict:
    return {
        "id": d.id, "supplier": d.supplier, "supplier_nip": d.supplier_nip, "doc_number": d.doc_number,
        "date": d.sort_date, "status": d.status, "error": d.error, "items_count": len(d.items),
        "total_net": round(sum(i.total_net or 0 for i in d.items), 2), "files_count": len(d.files),
        "is_demo": d.is_demo, "created_at": d.created_at, "baseline_ids": d.baseline_ids,
    }


def _detect_mime(file: UploadFile) -> str:
    ct = (file.content_type or "").lower()
    if ct in ALLOWED:
        return ct
    guessed = mimetypes.guess_type(file.filename or "")[0] or ""
    if (file.filename or "").lower().endswith((".heic", ".heif")):
        guessed = "image/heic"
    if guessed in ALLOWED:
        return guessed
    raise HTTPException(415, "unsupported_file_type")


async def _read(files: list) -> list[tuple[bytes, str, str]]:
    files = [f for f in files if not isinstance(f, str)]
    if len(files) > MAX_FILES:
        raise HTTPException(413, "too_many_files")
    out = []
    for f in files:
        mime = _detect_mime(f)
        data = await f.read()
        if not data:
            raise HTTPException(400, "empty_file")
        if len(data) > MAX_BYTES:
            raise HTTPException(413, "file_too_large")
        out.append((data, mime, f.filename or "dokument"))
    return out


async def _store(files: list[tuple[bytes, str, str]]) -> list[FileRef]:
    refs = []
    for data, mime, name in files:
        try:
            path = await storage.put(storage.make_path(f"{uuid.uuid4()}.{ALLOWED[mime]}"), data, mime)
            refs.append(FileRef(storage_path=path, filename=name, content_type=mime, size=len(data)))
        except Exception:
            logger.exception("Storage upload failed for %s", name)
    return refs


async def _extract(d: Delivery, files: list[tuple[bytes, str, str]]) -> Delivery:
    try:
        result = await extract_document([(data, mime) for data, mime, _ in files])
    except ExtractionError as exc:
        d.status, d.error = "error", str(exc)
    except Exception:
        logger.exception("Processing failed for %s", d.id)
        d.status, d.error = "error", "ai_failed"
    else:
        d.supplier, d.supplier_nip = result["supplier"], result["supplier_nip"]
        d.doc_number, d.doc_date, d.items = result["doc_number"], result["doc_date"], result["items"]
        d.status, d.error = ("review", None) if d.items else ("error", "no_items")
    return d


async def _process(current: Delivery, cur_files, previous: list[tuple[Delivery, list]]) -> None:
    """Extract all documents in parallel; save the previous ones first so the current one compares against them."""
    done = await asyncio.gather(_extract(current, cur_files), *[_extract(d, f) for d, f in previous])
    for d in done[1:]:
        await save(d)
    await save(done[0])
    if done[0].status == "error" and done[0].used_free_check:
        await billing.refund_check(done[0].owner_id)


@router.get("")
async def list_deliveries(limit: int = Query(100, ge=1, le=500), uid: str = Depends(user_id)):
    docs = await db.deliveries.find(_owned(uid), {"_id": 0}).sort("created_at", -1).to_list(limit)
    return [_summary(Delivery.from_mongo(doc)) for doc in docs]


@router.get("/export.csv")
async def export_list(lang: str = "pl", uid: str = Depends(user_id)):
    docs = await db.deliveries.find(_owned(uid), {"_id": 0}).sort("created_at", -1).to_list(1000)
    csv_text = export.deliveries_csv([_summary(Delivery.from_mongo(doc)) for doc in docs], lang)
    return Response(csv_text, media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="dostawy.csv"'})


@router.post("")
async def upload_delivery(request: Request, uid: str = Depends(user_id)):
    """Multipart: `files` = pages/photos of the current delivery; `previous_0` … `previous_3` = earlier
    deliveries (each may have several pages) to compare against. One upload = one check from the quota."""
    form = await request.form()
    cur_files = await _read(form.getlist("files"))
    if not cur_files:
        raise HTTPException(400, "empty_file")
    groups = [g for g in [await _read(form.getlist(f"previous_{i}")) for i in range(MAX_PREVIOUS)] if g]
    used_free = await billing.consume_check(uid)

    previous = []
    for files in groups:
        d = Delivery(status="processing", owner_id=uid, files=await _store(files))
        await db.deliveries.insert_one(d.to_mongo())
        previous.append((d, files))
    current = Delivery(status="processing", owner_id=uid, files=await _store(cur_files),
                       baseline_ids=[d.id for d, _ in previous], used_free_check=used_free)
    await db.deliveries.insert_one(current.to_mongo())
    task = asyncio.create_task(_process(current, cur_files, previous))
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)
    return _summary(current)


@router.get("/{delivery_id}")
async def get_delivery(delivery_id: str, tax: TaxMode = "net", mode: CompareMode = "same", uid: Optional[str] = Depends(optional_user_id)):
    return await comparison.build(await load(delivery_id, uid), tax, mode)


@router.patch("/{delivery_id}")
async def update_delivery(delivery_id: str, body: DeliveryUpdate, tax: TaxMode = "net", mode: CompareMode = "same", uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(d, k, (v or None) if k == "doc_date" else (v or ""))
    await save(d)
    return await comparison.build(d, tax, mode)


@router.delete("/{delivery_id}")
async def delete_delivery(delivery_id: str, uid: Optional[str] = Depends(optional_user_id)):
    await load(delivery_id, uid)
    await db.deliveries.update_one({"id": delivery_id}, {"$set": {"is_deleted": True}})
    await db.price_history.delete_many({"delivery_id": delivery_id})
    return {"ok": True}


@router.get("/{delivery_id}/files/{index}")
async def get_file(delivery_id: str, index: int, uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    if not 0 <= index < len(d.files):
        raise HTTPException(404, "file_not_found")
    ref = d.files[index]
    data = await storage.get(ref.storage_path)
    return Response(data, media_type=ref.content_type,
                    headers={"Content-Disposition": f'inline; filename="{quote(ref.filename)}"'})


@router.get("/{delivery_id}/export.csv")
async def export_delivery(delivery_id: str, tax: TaxMode = "net", mode: CompareMode = "same", lang: str = "pl", uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    csv_text = export.delivery_csv(await comparison.build(d, tax, mode), lang)
    name = (d.doc_number or d.id[:8]).replace("/", "-")
    return Response(csv_text, media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="porownanie-{name}.csv"'})


@router.post("/{delivery_id}/items")
async def add_item(delivery_id: str, tax: TaxMode = "net", mode: CompareMode = "same", uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    d.items.append(Item(quantity=1))
    if d.status == "error":
        d.status = "review"
    await save(d)
    return await comparison.build(d, tax, mode)


@router.patch("/{delivery_id}/items/{item_id}")
async def update_item(delivery_id: str, item_id: str, body: ItemUpdate, mode: CompareMode = "same", uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    item = next((i for i in d.items if i.id == item_id), None)
    if not item:
        raise HTTPException(404, "item_not_found")
    changes = body.model_dump(exclude_unset=True, exclude={"tax"})
    for k in ("name", "quantity", "unit", "pack_size", "pack_unit", "vat_rate"):
        if k in changes:
            v = changes[k]
            setattr(item, k, norm_unit(v) if k in ("unit", "pack_unit") else (v.strip() if k == "name" else v))
    if "vat_rate" in changes:
        if item.unit_price_net is not None:
            set_price(item, item.unit_price_net, "net")
        else:
            set_price(item, item.unit_price_gross, "gross")
        if item.manual_prev_net is not None:
            set_prev_price(item, item.manual_prev_net, "net")
    if "price" in changes:
        set_price(item, changes["price"], body.tax)
    elif "quantity" in changes and item.unit_price_net is not None:
        set_price(item, item.unit_price_net, "net")
    if "prev_price" in changes:
        set_prev_price(item, changes["prev_price"], body.tax)
    item.uncertain = False
    await save(d)
    return await comparison.build(d, body.tax, mode)


@router.delete("/{delivery_id}/items/{item_id}")
async def delete_item(delivery_id: str, item_id: str, tax: TaxMode = "net", mode: CompareMode = "same", uid: Optional[str] = Depends(optional_user_id)):
    d = await load(delivery_id, uid)
    d.items = [i for i in d.items if i.id != item_id]
    await save(d)
    return await comparison.build(d, tax, mode)
