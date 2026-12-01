"""Read the official BOE daily summary, not inferred legal changes."""
from datetime import timedelta
from urllib.error import HTTPError

BASE = "https://www.boe.es/datosabiertos/api/boe/sumario/"

def walk(value):
    if isinstance(value, dict):
        if "identificador" in value and "titulo" in value:
            yield value
        for child in value.values():
            yield from walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk(child)

def collect(get_json, start, end):
    rows = []
    day = start
    while day <= end:
        try:
            data = get_json(BASE + day.strftime("%Y%m%d"))
        except HTTPError as exc:
            # Official API documents 404 as no information for the date.
            if exc.code != 404:
                raise
            day += timedelta(days=1)
            continue
        else:
            summary = data["data"]["sumario"]
            if not isinstance(summary, dict) or "diario" not in summary:
                raise ValueError("Unexpected BOE summary")
            for item in walk(summary):
                ident, title = item["identificador"], item["titulo"]
                if not isinstance(ident,str) or not ident.startswith("BOE-") or not isinstance(title,str):
                    continue
                rows.append(dict(source="BOE", official_id=ident, title=title,
                    source_url="https://www.boe.es/buscar/doc.php?id="+ident,
                    publication_date=day.isoformat(), issuer=None))
        day += timedelta(days=1)
    return rows, True
