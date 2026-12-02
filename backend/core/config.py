"""Central configuration. All values come from backend/.env."""
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")

# AI recognition (see services/ai_extractor.py)
AI_PROVIDER = os.environ["AI_PROVIDER"]
AI_MODEL = os.environ["AI_MODEL"]

# File storage (see services/storage.py): "emergent" or "local"
STORAGE_BACKEND = os.environ["STORAGE_BACKEND"]
STORAGE_PREFIX = os.environ["STORAGE_PREFIX"]

# Billing (see services/billing.py, services/payments/)
PAYMENT_PROVIDER = os.environ["PAYMENT_PROVIDER"]  # "mock" until a real provider is plugged in
PLAN_PRICE_GROSS = float(os.environ["PLAN_PRICE_GROSS"])
PLAN_VAT_RATE = float(os.environ["PLAN_VAT_RATE"])
PLAN_DAYS = int(os.environ["PLAN_DAYS"])
FREE_CHECKS = int(os.environ["FREE_CHECKS"])

# Seller data printed on invoices
SELLER = {
    "name": os.environ["SELLER_NAME"],
    "nip": os.environ["SELLER_NIP"],
    "address": os.environ["SELLER_ADDRESS"],
    "bank": os.environ["SELLER_BANK"],
}
