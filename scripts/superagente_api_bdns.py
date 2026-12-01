"""Public calls only; never fetch beneficiary records."""
from datetime import date
from urllib.parse import urlencode

BASE = "https://www.infosubvenciones.es/bdnstrans/api/convocatorias/busqueda"

def collect(get_json, start, end, max_pages=30):
    rows = []
    seen_pages = set()
    seen_ids = set()
    expected_total = None
    for page in range(max_pages):
        query = urlencode(dict(vpd="GE", page=page, pageSize=50,
            fechaDesde=start.strftime("%d/%m/%Y"), fechaHasta=end.strftime("%d/%m/%Y"),
            order="numeroConvocatoria", direccion="desc"))
        data = get_json(BASE + "?" + query)
        content = data["content"]
        if not isinstance(content, list):
            raise ValueError("Unexpected BDNS response")
        total = data.get("totalElements")
        if isinstance(total,int):
            if total < 0 or (expected_total is not None and total != expected_total):
                return rows, False
            expected_total = total
        if isinstance(data.get("number"),int) and data["number"] != page:
            return rows, False
        signature = tuple(str(x.get('codigoBDNS') or x.get('numeroConvocatoria') or x.get('numero')) for x in content)
        if signature and signature in seen_pages:
            return rows, False
        seen_pages.add(signature)
        for item in content:
            ident = str(item.get("codigoBDNS") or item.get("numeroConvocatoria") or item.get("numero") or "")
            title = item.get("descripcion") or item.get("titulo")
            if not ident.isdigit() or not isinstance(title, str) or not title.strip():
                raise ValueError("Unknown BDNS record schema")
            if ident in seen_ids:
                return rows, False
            seen_ids.add(ident)
            received = item.get("fechaRecepcion") or item.get("fechaRegistro")
            if not isinstance(received,str) or not start <= date.fromisoformat(received[:10]) <= end:
                raise ValueError("Missing or out-of-window BDNS reception date")
            rows.append(dict(source="BDNS", official_id=ident, title=title,
                source_url="https://www.infosubvenciones.es/bdnstrans/GE/es/convocatoria/"+ident,
                publication_date=received,
                issuer=item.get("organo") if isinstance(item.get("organo"), str) else None))
        if not content or data.get("last") is True or (isinstance(data.get("totalPages"), int) and page+1 >= data["totalPages"]) or len(content)<50:
            return rows, expected_total is None or len(rows) == expected_total
    return rows, False
