# DostawaCena — kontrola cen dostaw

Web service for Polish small businesses: upload a photo / PDF of a delivery invoice, AI extracts line items,
the app compares each item with its previous price ("było / stało"). UI in Polish (default) and Russian.

## Stack
- Frontend: React 19 (CRA + craco), Tailwind, lucide-react. `frontend/`
- Backend: FastAPI + Motor (MongoDB). `backend/`

## Backend layout (`backend/`)
| File | Responsibility |
|---|---|
| `server.py` | FastAPI app, CORS, routers (all routes under `/api`) |
| `core/config.py` | All configuration from `.env` |
| `core/db.py` | Mongo client + indexes |
| `models.py` | Pydantic models (Delivery, Item, update payloads) |
| `routes/deliveries.py` | Upload, list, comparison, inline edits, CSV export, original file |
| `routes/misc.py` | Health, price memory (`/api/prices`), demo data (`/api/demo`) |
| `services/ai_extractor.py` | **AI recognition** — `extract_document(bytes, mime) -> dict` |
| `services/storage.py` | **File storage** — `put(path, bytes, type)` / `get(path)` |
| `services/comparison.py` | Matching with previous price, deltas, pack-size (grammage) changes, KPIs |
| `services/price_memory.py` | Price history records + price lookup |
| `services/pricing.py` | Pure helpers: name normalisation, VAT net/gross, pack units |
| `services/export.py` | CSV export (`;` separator, UTF-8 BOM for Excel) |
| `services/demo.py` | Demo deliveries |

## Environment (`backend/.env`)
```
MONGO_URL, DB_NAME, CORS_ORIGINS
EMERGENT_LLM_KEY      # used by the current AI + storage implementation
AI_PROVIDER=gemini    # provider name passed to the AI client
AI_MODEL=gemini-3-flash-preview
STORAGE_BACKEND=emergent   # or "local"
STORAGE_PREFIX=dostawacena
LOCAL_STORAGE_DIR=/app/backend/uploads   # used when STORAGE_BACKEND=local
```
Frontend: `frontend/.env` → `REACT_APP_BACKEND_URL`.

## Detaching from Emergent
1. **AI**: replace `_call_model()` in `services/ai_extractor.py` (one function, ~10 lines).
   Example with the official Google SDK (`pip install google-genai`, own `GEMINI_API_KEY`):
   ```python
   from google import genai
   from google.genai import types
   async def _call_model(path, mime):
       client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
       data = open(path, "rb").read()
       resp = await client.aio.models.generate_content(
           model=AI_MODEL, contents=[types.Part.from_bytes(data=data, mime_type=mime), PROMPT],
           config=types.GenerateContentConfig(system_instruction=SYSTEM, response_mime_type="application/json"))
       return resp.text
   ```
   Any other model (OpenAI, Azure Document Intelligence, Tesseract+LLM) works the same way: return JSON text in the shape described in `PROMPT`.
2. **Files**: set `STORAGE_BACKEND=local` (disk) or implement `put/get` in `services/storage.py` for S3/GCS.
3. Remove `emergentintegrations` from `requirements.txt` once both are swapped.

## Business rules
- Prices compared per unit, **netto or brutto** (toggle). Missing value is derived from VAT rate.
- Previous price = latest record of the same item (normalised name, fuzzy match ≥ 0.86) from an earlier-dated delivery,
  either **same supplier** or **any supplier** (toggle).
- Pack/grammage change (e.g. 125 g → 100 g at the same price) is detected and compared per kg / l / szt.
- "Wymagają uwagi": uncertain OCR, missing price/name, qty×price ≠ line total, unit change, pack change, change ≥ 15%.
- Manual "Było" overrides history for that line only.
- Recognition errors never block the user: delivery is saved with status `error` and rows can be added manually.

## Accounts (Emergent-managed Clerk, email + password)
- `backend/clerk_auth.py` verifies the session token; `core/auth.py` exposes `user_id` / `optional_user_id` dependencies.
  To move to another auth provider, replace only these two files and `frontend/src/components/auth/`.
- Every delivery and price record has `owner_id`; demo data (`is_demo`) is public.
- Frontend: `context/AccountContext.js` passes the token to `lib/api.js` (axios interceptor) and holds the account.

## Subscription & payments (TEST MODE — MOCK gateway)
- `services/billing.py`: 3 free checks (`FREE_CHECKS`), plan 199 zł brutto (`PLAN_PRICE_GROSS`, `PLAN_VAT_RATE`, `PLAN_DAYS`).
  One upload (= one comparison, up to 5 invoices) uses one check; a failed recognition gives it back.
- `services/payments/base.py`: `PaymentProvider` interface (`charge`, `charge_renewal`, `parse_webhook`, `cancel_recurring`).
  `mock.py` simulates card/BLIK. To go live: add e.g. `przelewy24.py` implementing the interface (return `redirect`
  for the hosted payment page, confirm via `POST /api/billing/webhook/{provider}`), register it in
  `services/payments/__init__.py`, set `PAYMENT_PROVIDER`. Card details should then be entered on the gateway's page/widget,
  not in our form (`components/billing/CheckoutForm.jsx`).
- Card = monthly auto-renewal (`billing.renew`, currently triggered when the account is read; in production call it daily
  from a cron job). BLIK = 30 days, no auto-renewal.
- `services/invoices.py`: invoice numbering `FV/n/MM/YYYY` + PDF (reportlab, fonts in `backend/assets/fonts`).
  Seller data from `.env` (`SELLER_NAME`, `SELLER_NIP`, `SELLER_ADDRESS`, `SELLER_BANK`). In test mode PDFs are marked
  "DOKUMENT TESTOWY". Note: Polish B2B invoices must also be sent to KSeF — connect an invoicing service (e.g. Fakturownia/inFakt) in `invoices.create`.

## Multi-invoice comparison & chart
- `POST /api/deliveries` multipart: `files` (current, several pages) + `previous_0`…`previous_3`.
- `services/comparison.py`: `match_history` picks the newest matching price; `price_series` builds chart points (`items[].series`).
