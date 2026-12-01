"""Compile only explicitly reviewed public aid records; no automatic legal inference."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

REGIONS = {"Andalucía","Aragón","Asturias","Islas Baleares","Canarias","Cantabria","Castilla-La Mancha","Castilla y León","Cataluña","Comunidad Valenciana","Extremadura","Galicia","Comunidad de Madrid","Región de Murcia","Navarra","País Vasco","La Rioja","Ceuta","Melilla"}
def official_url(value):
    p=urlsplit(value)
    return p.scheme=="https" and not p.username and not p.password and bool(p.hostname) and (p.hostname.endswith(".gob.es") or p.hostname.endswith(".boe.es") or p.hostname in {"boe.es","www.infosubvenciones.es","sede.comunidad.madrid","www.comunidad.madrid","www.bocm.es","w3.bocm.es"})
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
    if not record["source_url"].rstrip("/").endswith("/"+record["id"].split(":")[1]):
        raise ValueError("Mismatched ID")
    reviewed,start,end=map(date.fromisoformat,(record["reviewed_on"],record["valid_from"],record["valid_until"]))
    if reviewed>today or start>end or (today-reviewed).days>30:
        raise ValueError("Stale or invalid review")
    if record.get("deadline_type")!="fixed" or not start<=today<=end:
        raise ValueError("Not currently open with verified fixed deadline")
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
