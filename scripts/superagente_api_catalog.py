"""Compile only explicitly reviewed public aid records; no automatic legal inference."""
import argparse
from datetime import date
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

REGION_HUBS = {
    "Andalucía":"andalucia","Aragón":"aragon","Asturias":"asturias",
    "Islas Baleares":"islas-baleares","Canarias":"canarias","Cantabria":"cantabria",
    "Castilla-La Mancha":"castilla-la-mancha","Castilla y León":"castilla-y-leon",
    "Cataluña":"cataluna","Comunidad Valenciana":"comunidad-valenciana",
    "Extremadura":"extremadura","Galicia":"galicia","Comunidad de Madrid":"comunidad-de-madrid",
    "Región de Murcia":"region-de-murcia","Navarra":"navarra","País Vasco":"pais-vasco",
    "La Rioja":"la-rioja","Ceuta":"ceuta","Melilla":"melilla",
}
REGIONS = set(REGION_HUBS)
# Exact administrative hosts already referenced by territorial guides.
# A host match is an origin check, NOT evidence of a legal fact.
OFFICIAL_HOSTS = {
    "boe.es","www.infosubvenciones.es","sede.comunidad.madrid","www.comunidad.madrid",
    "www.bocm.es","w3.bocm.es","www.madrid.es",
    "www.juntadeandalucia.es","www.aragon.es","miprincipado.asturias.es","www.asturias.es",
    "socialasturias.asturias.es","juventud.asturias.es","www.atib.es","www.caib.es",
    "www.gobiernodecanarias.org","www3.gobiernodecanarias.org","sede.cantabria.es",
    "www.natalidad.cantabria.es","www.castillalamancha.es","bocyl.jcyl.es",
    "www.tramitacastillayleon.jcyl.es","familia.jcyl.es","tramits.gencat.cat",
    "atc.gencat.cat","educacio.gencat.cat","web.gencat.cat","seuelectronica.ajuntament.barcelona.cat",
    "sede.gva.es","serviciossociales.gva.es","sede.valencia.es",
    "www.juntaex.es","portaltributario.juntaex.es","sede.xunta.gal","www.carm.es",
    "www.navarra.es","gobiernoabierto.navarra.es","www.euskadi.eus","www.larioja.org",
    "www.ceuta.es","sede.melilla.es",
}
def official_url(value):
    if not isinstance(value,str):
        return False
    try:
        p=urlsplit(value)
        return (p.scheme=="https" and not p.username and not p.password
                and p.port in (None,443) and bool(p.hostname)
                and (p.hostname.endswith(".gob.es") or p.hostname.endswith(".boe.es")
                     or p.hostname in OFFICIAL_HOSTS))
    except ValueError:
        return False
def validate_evidence(record):
    """Check a reviewed documentary bundle, not infer legal meaning.
    Each exact excerpt must be explicitly mapped to a reviewed value.
    A new or changed document requires review; never renew approval by hash alone.
    """
    evidence=record.get("evidence")
    if not isinstance(evidence,dict) or evidence.get("reviewed_on")!=record["reviewed_on"]:
        raise ValueError("Missing dated documentary review")
    docs=evidence.get("documents")
    if not isinstance(docs,list) or not 1<=len(docs)<=8:
        raise ValueError("Missing official documents")
    by_role={}
    for doc in docs:
        role=doc.get("role")
        text=doc.get("text")
        if role not in {"bases","convocatoria","extracto"} or role in by_role:
            raise ValueError("Invalid documentary role")
        if not official_url(doc.get("url")) or not isinstance(text,str) or not 30<=len(text)<=500_000:
            raise ValueError("Invalid official documentary excerpt")
        if sha256(text.encode("utf-8")).hexdigest()!=doc.get("sha256"):
            raise ValueError("Documentary evidence integrity mismatch")
        if doc.get("captured_on")!=record["reviewed_on"]:
            raise ValueError("Documentary review date mismatch")
        by_role[role]=doc
    if not {"bases","convocatoria"}<=by_role.keys():
        raise ValueError("Missing bases or call")
    if evidence.get("extract_required") is not True and evidence.get("extract_required") is not False:
        raise ValueError("Publication requirement not reviewed")
    if evidence["extract_required"] and "extracto" not in by_role:
        raise ValueError("Required official extract missing")
    if not any(d["url"]==record["legal_url"] for d in docs):
        raise ValueError("Legal source does not match documentary bundle")
    fields=("title","territory","region","scope","amount","eligibility","valid_from","valid_until")
    claims=evidence.get("claims",{})
    if set(claims)!=set(fields):
        raise ValueError("Incomplete legal fact mapping")
    for field in fields:
        claim=claims[field]
        doc=by_role.get(claim.get("role"))
        quote=claim.get("quote")
        if (doc is None or claim.get("value")!=record[field]
                or not isinstance(quote,str) or len(quote.strip())<12
                or quote not in doc["text"]):
            raise ValueError("Missing documentary support for "+field)
    return True

def validate(record, root, today):
    if record.get("status")!="approved" or record.get("verified") is not True:
        raise ValueError("Not approved")
    for k in ("id","title","territory","region","scope","amount","eligibility","source_url","legal_url","reviewed_on","valid_from","valid_until","guide"):
        if not isinstance(record.get(k),str) or not record[k].strip():
            raise ValueError("Missing "+k)
    if not re.fullmatch(r"BDNS:[0-9]+",record["id"]):
        raise ValueError("Invalid official ID")
    if record["region"] not in REGIONS or record["scope"] not in {"Autonómico","Municipal"}:
        raise ValueError("Invalid territory")
    if not all(official_url(record[k]) for k in ("source_url","legal_url")):
        raise ValueError("Invalid source")
    if not re.fullmatch(r"https://www\\.infosubvenciones\\.es/bdnstrans/GE/es/convocatorias?/"+record["id"].split(":")[1]+r"/?",record["source_url"]):
        raise ValueError("Mismatched ID")
    reviewed,start,end=map(date.fromisoformat,(record["reviewed_on"],record["valid_from"],record["valid_until"]))
    if reviewed>today or start>end or (today-reviewed).days>30:
        raise ValueError("Stale or invalid review")
    if record.get("deadline_type")!="fixed" or not start<=today<=end:
        raise ValueError("Not currently open with verified fixed deadline")
    validate_evidence(record)
    guide=record["guide"]
    if not re.fullmatch(r"/[a-z0-9-]+(?:/[a-z0-9-]+)*/",guide):
        raise ValueError("Invalid guide")
    if not (root/guide.strip("/")/"index.html").is_file():
        raise ValueError("Guide not present in build")
    return {"id":record["id"],"titulo":record["title"],"territorio":record["territory"],
        "comunidad":record["region"],"ambito":record["scope"],"importe":record["amount"],
        "tipoPlazo":"fijo","fechaInicio":start.isoformat(),"fechaFin":end.isoformat(),
        "estado":"abierta","detalle":record["eligibility"],"url":guide,
        "fuente":record["legal_url"],"revisada":reviewed.isoformat(),"registro":record["source_url"]}
def compile_catalog(review,root,today):
    if review.get("schema_version")!=1:
        raise ValueError("Unknown schema")
    rows=[]; seen=set()
    for r in review["records"]:
        if r["id"] in seen: raise ValueError("Duplicate review ID")
        seen.add(r["id"])
        if r.get("status")=="approved":
            rows.append(validate(r,root,today))
    return rows
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--review",type=Path,required=True)
    p.add_argument("--root",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    a=p.parse_args()
    review=json.loads(a.review.read_text())
    rows=compile_catalog(review,a.root,date.today())
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text("window.PB_OFFICIAL_REVIEWED = "+json.dumps(rows,ensure_ascii=True).replace("<","\\u003c")+";\n")
    print("Approved public records:",len(rows))
if __name__=="__main__": main()
