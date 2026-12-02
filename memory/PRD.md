# DostawaCena — PRD

## Original problem statement
Simple, modern web service in Polish (switchable to Russian) for quickly checking deliveries and prices from photos/PDFs of invoices: upload current (and optionally previous) delivery, see recognised items and "było / stało" changes (price, grammage). Upload screen with demo, review screen with KPIs/filters/inline edits, delivery history, price memory, CSV export. Real OCR/AI, graceful errors, modular code for a future developer, responsive.

## User choices
- AI: Gemini (gemini-3-flash-preview via Emergent key), must be easy to swap for the owner's programmer
- Compare netto AND brutto (toggle); same supplier AND any supplier (toggle)
- Store original files (Emergent Object Storage; `STORAGE_BACKEND=local` alternative)
- Feedback 2026-11-30: multiple photos/pages per delivery + upload previous delivery together ("before/after")

## Architecture
- Backend FastAPI: core/ (config, db), models.py, routes/ (deliveries, misc), services/ (ai_extractor, storage, comparison, price_memory, pricing, export, demo). README.md documents detaching.
- Frontend React: pages (Upload, Review, History), components (upload/, review/, history/, common/), lib (api, i18n, format), context/SettingsContext, hooks/useDelivery.

## Implemented (2026-11-30)
- Multi-file upload (up to 10 photos/PDF pages = 1 document, merged by AI), camera capture, optional previous delivery uploaded in same step → explicit baseline comparison
- Async processing + polling, 3-step progress, error states with manual rows
- Comparison: fuzzy name match, netto/brutto, same/any supplier, pack-size (shrinkflation) detection per kg/l/szt, attention reasons, KPIs, filters, search, inline editing of all fields, manual "Było"
- History (soft delete), price memory search, CSV exports (`;` + BOM), demo data isolated from real data
- PL/RU UI

## Implemented (2026-12-01)
- Email accounts (Clerk), per-user data isolation, public demo
- 3 free checks, subscription 199 zł brutto: card (auto-renew) / BLIK (30 days) — MOCK gateway behind PaymentProvider interface
- Invoice PDF with company data/NIP, payments history, cancel auto-renew, company data form (/account), pricing page
- Up to 5 invoices per comparison (current + 4 previous, multi-page), price chart per item

## Backlog
- P0 before go-live: real gateway (Przelewy24/PayU/Tpay), seller data, KSeF invoicing, daily renewal cron
- P1: keep selected files across sign-up, fuzzy-match tuning, fuzzy-match tuning (avoid "Mleko 1%" vs "2%"), concurrent edit safety (per-item $set), unit conversion when units differ
- P2: price trend chart per product, email/send CSV to accountant, supplier management
