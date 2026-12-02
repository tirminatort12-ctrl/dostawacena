# Передача проекта DostawaCena программисту

Техническое описание кода (на английском) — в `README.md`. Здесь — что нужно сделать, чтобы сайт работал без Emergent.

## 1. Что в проекте
- `frontend/` — сайт (React). Запуск: `yarn install && yarn start`
- `backend/` — сервер (Python FastAPI). Запуск: `pip install -r requirements.txt && uvicorn server:app --host 0.0.0.0 --port 8001`
- База данных — MongoDB (локально или MongoDB Atlas).

## 2. Настройки (файлы .env)
Файлы `.env` с ключами на GitHub не попадают. Скопируйте образцы и заполните:
- `backend/.env.example` → `backend/.env`
- `frontend/.env.example` → `frontend/.env`

## 3. Что заменить (зависит от Emergent)

| Что | Сейчас | Что сделать |
|---|---|---|
| ИИ-распознавание (Gemini) | ключ Emergent `EMERGENT_LLM_KEY` | Взять свой ключ в aistudio.google.com, заменить функцию `_call_model()` в `backend/services/ai_extractor.py` (пример в README.md), убрать `emergentintegrations` из requirements.txt |
| Хранение фото/PDF | хранилище Emergent | `STORAGE_BACKEND=local` (файлы на сервере) или подключить S3 в `backend/services/storage.py` |
| Вход по email | Clerk, управляемый Emergent | Создать свой аккаунт на clerk.com (бесплатный тариф), вставить свои `CLERK_PUBLISHABLE_KEY` и `CLERK_SECRET_KEY`. Пользователей из старого Clerk нужно будет пригласить заново |
| Оплата (карта/BLIK) | ТЕСТОВЫЙ режим (`PAYMENT_PROVIDER=mock`) | Написать класс для Przelewy24 / PayU / Tpay по образцу `backend/services/payments/mock.py`, зарегистрировать в `payments/__init__.py` |
| Данные продавца на фактуре | заглушки | Заполнить `SELLER_NAME`, `SELLER_NIP`, `SELLER_ADDRESS`, `SELLER_BANK` |

## 4. Перед запуском для клиентов
1. Подключить реальную оплату и проверить вебхук `/api/billing/webhook/{provider}`.
2. Подключить отправку фактур в KSeF (например через Fakturownia / inFakt) в `backend/services/invoices.py`.
3. Настроить ежедневный запуск автопродления (`billing.renew`) через cron.
4. Включить HTTPS и указать свой домен в `CORS_ORIGINS` и `REACT_APP_BACKEND_URL`.

## 5. Данные
База данных на GitHub не попадает. Тестовые поставки и аккаунты из превью переносить не нужно — на новом сервере начнётся с чистой базы.
