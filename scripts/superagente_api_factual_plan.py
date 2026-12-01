"""National review queue, based on explicit identities and public official observations."""
import argparse
import html
import json
import re
from pathlib import Path
from superagente_api_catalog import REGION_HUBS, official_url, validate_evidence
from datetime import date, timedelta

def public_pages(root):
    pages={}
    for p in root.rglob("index.html"):
        rel=p.relative_to(root).as_posix()
        if p.is_symlink() or any(x in (".git","dist","node_modules","vendor") for x in p.relative_to(root).parts):
            continue
        if p.stat().st_size>1_200_000:
            continue
        pages[rel]=html.unescape(p.read_text(encoding="utf-8"))
    return pages

def plan(review,root,history=None,report=None):
    if review.get("schema_version",1)!=1:
        raise ValueError("Invalid review schema")
    pages=public_pages(Path(root))
    known={}
    for row in review["records"]:
        key=row["id"]
        if key in known:
            raise ValueError("Duplicate review identity")
        known[key]=row
    observed={}
    if history is not None:
        if history.get("schema_version")!=1 or history.get("publication_allowed") is not False:
            raise ValueError("Invalid observation history")
        observed.update(history["records"])
    if report is not None:
        if report.get("publication_allowed") is not False:
            raise ValueError("Invalid observation report")
        # A partial response must not be used to replace a complete history.
        if set(report["sources"])=={"BDNS","BOE"} and all(s["status"]=="ok" for s in report["sources"].values()):
            for row in report["candidates"]:
                observed[row["id"]]=row
    output=[]
    for key in sorted(known.keys()|observed.keys()):
        editorial=known.get(key,{})
        observation=observed.get(key,{})
        if editorial.get("status")=="excluded":
            continue
        if editorial and editorial.get("status") not in {"pending_review","approved"}:
            continue
        urls=set()
        for row in (editorial,observation):
            for field in ("source_url","legal_url"):
                url=row.get(field)
                if official_url(url):
                    urls.add(url)
                    # Both official BDNS detail-route spellings identify the same call.
                    m=re.fullmatch(r"https://www\.infosubvenciones\.es/bdnstrans/GE/es/convocatorias?/(\d+)",url)
                    if m and key=="BDNS:"+m[1]:
                        urls.update("https://www.infosubvenciones.es/bdnstrans/GE/es/"+p+"/"+m[1] for p in ("convocatoria","convocatorias"))
        direct={rel for rel,text in pages.items() if any(re.search(re.escape(url)+r"(?![\w/])",text) for url in urls)}
        guide=editorial.get("guide")
        if isinstance(guide,str) and re.fullmatch(r"/[a-z0-9-]+(?:/[a-z0-9-]+)*/",guide):
            path=guide.strip("/")+"/index.html"
            if path in pages:
                direct.add(path)
        # Exact regional mapping is a routing hint, never a legal verification.
        regions={r for r in (editorial.get("region"),editorial.get("territory")) if r in REGION_HUBS}
        regions.update(r for r,slug in REGION_HUBS.items() if "comunidades/"+slug+"/index.html" in direct)
        hubs={"comunidades/"+REGION_HUBS[r]+"/index.html" for r in regions}
        status="needs_editorial_review"
        if editorial.get("status")=="approved":
            status="reviewed_known_record"
            try:
                validate_evidence(editorial)
                reviewed=date.fromisoformat(editorial["reviewed_on"])
                if not date.today()-timedelta(days=30)<=reviewed<=date.today():
                    raise ValueError("Expired review")
            except (ValueError, KeyError, TypeError, AttributeError):
                status="requires_revalidation"
            if observation and (observation.get("conflicting_title") or
                    not editorial.get("reviewed_fingerprint") or
                    editorial.get("reviewed_fingerprint")!=observation.get("fingerprint")):
                status="requires_revalidation"
        output.append({"id":key,"status":status,"territory_hints":sorted(regions),
                       "possible_pages":sorted(direct|(hubs&pages.keys())),
                       "source_url":editorial.get("source_url") or observation.get("source_url"),
                       "title":observation.get("title") or editorial.get("title"),
                       "observed_fingerprint":observation.get("fingerprint"),
                       "publication_allowed":False})
    return {"schema_version":1,"publication_allowed":False,
            "supported_territories":sorted(REGION_HUBS),"proposals":output}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--review",type=Path,required=True)
    p.add_argument("--root",type=Path,default=Path("."))
    p.add_argument("--history",type=Path)
    p.add_argument("--candidates",type=Path)
    p.add_argument("--output",type=Path,required=True)
    a=p.parse_args()
    load=lambda f:json.loads(f.read_text(encoding="utf-8"))
    result=plan(load(a.review),a.root,load(a.history) if a.history and a.history.exists() else None,
                load(a.candidates) if a.candidates and a.candidates.exists() else None)
    a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("National factual queue: %d records; %d territories supported; no publication"%
          (len(result["proposals"]),len(result["supported_territories"])))
if __name__=="__main__": main()
