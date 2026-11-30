"""Public calls only; never fetch beneficiary records."""
from datetime import date
from urllib.parse import urlencode

BASE = "https://www.infosubvenciones.es/bdnstrans/api/convocatorias/busqueda"

def collect(get_json, start, end, max_pages=30):
    rows = []
    seen_pages = set()
    for page in range(max_pages):
        query = urlencode(dict(vpd="GE", page=page, pageSize=50,
            fechaDesde=start.strftime("%d/%m/%Y"), fechaHasta=end.strftime("%d/%m/%Y"),
            order="numeroConvocatoria", direccion="desc"))
        data = get_json(BASE + "?" + query)
        content = data["content"]
        if not isinstance(content, list):
            raise ValueError("Unexpected BDNS response")
        signature = tuple(str(x.get('codigoBDNS') or x.get('numeroConvocatoria') or x.get('numero')) for x in content)
        if signature and signature in seen_pages:
            return rows, False
        seen_pages.add(signature)
        for item in content:
            ident = str(item.get("codigoBDNS") or item.get("numeroConvocatoria") or item.get("numero") or "")
            title = item.get("descripcion") or item.get("titulo")
            if not ident.isdigit() or not isinstance(title, str) or not title.strip():
                raise ValueError("Unknown BDNS record schema")
            rows.append(dict(source="BDNS", official_id=ident, title=title,
                source_url="https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/"+ident,
                publication_date=item.get("fechaRecepcion") or item.get("fechaRegistro"),
                issuer=item.get("organo") if isinstance(item.get("organo"), str) else None))
        if not content or data.get("last") is True or (isinstance(data.get("totalPages"), int) and page+1 >= data["totalPages"]) or len(content)<50:
            return rows, True
    return rows, False
