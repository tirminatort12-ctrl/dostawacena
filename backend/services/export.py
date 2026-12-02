"""CSV export (semicolon separated, UTF-8 BOM -> opens correctly in Polish/Russian Excel)."""
import csv
import io

HEADERS = {
    "pl": {
        "items": ["Nazwa", "Ilość", "Jedn.", "Opakowanie", "VAT %", "Cena poprzednia", "Cena aktualna",
                  "Różnica zł", "Różnica %", "Różnica na dostawie zł", "Status", "Uwagi"],
        "list": ["Data", "Dostawca", "NIP", "Nr dokumentu", "Pozycji", "Wartość netto", "Status"],
        "status": {"up": "Podrożało", "down": "Staniało", "same": "Bez zmian", "new": "Nowa pozycja"},
        "dstatus": {"processing": "W trakcie", "review": "Do sprawdzenia", "checked": "Sprawdzone", "error": "Błąd"},
    },
    "ru": {
        "items": ["Название", "Кол-во", "Ед.", "Упаковка", "НДС %", "Прошлая цена", "Новая цена",
                  "Разница zł", "Разница %", "Разница по поставке zł", "Статус", "Замечания"],
        "list": ["Дата", "Поставщик", "NIP", "Номер документа", "Позиций", "Сумма нетто", "Статус"],
        "status": {"up": "Подорожало", "down": "Подешевело", "same": "Без изменений", "new": "Новая позиция"},
        "dstatus": {"processing": "В обработке", "review": "На проверке", "checked": "Проверено", "error": "Ошибка"},
    },
}


def _n(v, digits=2):
    return "" if v is None else f"{v:.{digits}f}".replace(".", ",")


def _write(header: list, rows: list) -> str:
    buf = io.StringIO()
    buf.write("\ufeff")
    w = csv.writer(buf, delimiter=";")
    w.writerow(header)
    w.writerows(rows)
    return buf.getvalue()


def delivery_csv(result: dict, lang: str) -> str:
    h = HEADERS.get(lang, HEADERS["pl"])
    rows = []
    for r in result["items"]:
        pack = f"{_n(r['pack_size'], 3).rstrip('0').rstrip(',')} {r['pack_unit']}" if r["pack_size"] else ""
        rows.append([
            r["name"], _n(r["quantity"], 3), r["unit"], pack, _n(r["vat_rate"], 0),
            _n(r["prev"]["price"] if r["prev"] else None), _n(r["price"]), _n(r["delta_abs"]),
            _n(r["effective_pct"]), _n(r["delta_total"]), h["status"][r["status"]], ", ".join(r["attention"]),
        ])
    return _write(h["items"], rows)


def deliveries_csv(deliveries: list[dict], lang: str) -> str:
    h = HEADERS.get(lang, HEADERS["pl"])
    rows = [[d["date"], d["supplier"], d["supplier_nip"], d["doc_number"], d["items_count"],
             _n(d["total_net"]), h["dstatus"][d["status"]]] for d in deliveries]
    return _write(h["list"], rows)
