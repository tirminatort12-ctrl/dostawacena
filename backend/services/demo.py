"""Demo data: a previous and a current delivery from the same wholesaler."""
from datetime import date, timedelta

from models import Delivery, Item
from services.pricing import fill_missing_prices

SUPPLIER = "Hurtownia Spożywcza GastroPack Sp. z o.o."
NIP = "526-104-82-17"

# name, qty, unit, pack_size, pack_unit, vat, prev_price, prev_pack, cur_price, cur_pack, uncertain
ROWS = [
    ("Masło Extra 82% 200 g", 40, "szt", 6.49, 200, 7.39, 200, False),
    ("Mleko UHT 3,2% 1 l", 60, "szt", 3.19, 1, 3.29, 1, False),
    ("Kawa ziarnista Crema 1 kg", 6, "szt", 64.90, 1, 70.90, 1, False),
    ("Olej rzepakowy 5 l", 4, "szt", 38.50, 5, 36.90, 5, False),
    ("Mozzarella fior di latte", 50, "szt", 3.49, 125, 3.49, 100, False),
    ("Kubki papierowe 250 ml op.", 10, "op", 18.90, 100, 18.90, 80, False),
    ("Cukier biały 1 kg", 20, "szt", 3.89, 1, 3.89, 1, False),
    ("Mąka pszenna typ 450 1 kg", 30, "szt", 2.79, 1, 2.65, 1, False),
    ("Ser Gouda blok", 8, "kg", 27.90, None, 29.50, None, True),
    ("Pomidory krojone 400 g", 24, "szt", None, 400, 3.15, 400, False),
]
PACK_UNITS = {0: "g", 1: "l", 2: "kg", 3: "l", 4: "g", 5: "szt", 6: "kg", 7: "kg", 9: "g"}
VAT = {2: 23, 5: 23}


def _item(i: int, name: str, qty, unit, price, pack) -> Item:
    item = Item(name=name, quantity=qty, unit=unit, pack_size=pack, pack_unit=PACK_UNITS.get(i) if pack else None,
                unit_price_net=price, vat_rate=VAT.get(i, 5), total_net=round(qty * price, 2), uncertain=False)
    fill_missing_prices(item)
    return item


def build_demo() -> tuple[Delivery, Delivery]:
    today = date.today()
    prev_items, cur_items = [], []
    for i, (name, qty, unit, prev_price, prev_pack, cur_price, cur_pack, uncertain) in enumerate(ROWS):
        if prev_price is not None:
            prev_items.append(_item(i, name, qty, unit, prev_price, prev_pack))
        cur = _item(i, name, qty, unit, cur_price, cur_pack)
        cur.uncertain = uncertain
        cur_items.append(cur)
    previous = Delivery(supplier=SUPPLIER, supplier_nip=NIP, doc_number=f"FV/{today.year}/{today.month:02d}/087",
                        doc_date=(today - timedelta(days=35)).isoformat(), status="checked", items=prev_items,
                        is_demo=True)
    current = Delivery(supplier=SUPPLIER, supplier_nip=NIP, doc_number=f"FV/{today.year}/{today.month:02d}/142",
                       doc_date=today.isoformat(), status="review", items=cur_items, is_demo=True)
    return previous, current
