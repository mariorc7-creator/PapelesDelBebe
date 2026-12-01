"""National catalogue publisher: deterministic, fail-closed, PR-only.
Never writes legal review records or arbitrary HTML.
"""
import argparse,json,re
from datetime import date
from hashlib import sha256
from pathlib import Path
from superagente_api_catalog import validate

PREFIX="window.PB_OFFICIAL_REVIEWED = "
def canonical_digest(value):
    return sha256(json.dumps(value,ensure_ascii=True,sort_keys=True,separators=(",",":")).encode()).hexdigest()

def encode(rows):
    return PREFIX+json.dumps(rows,ensure_ascii=True).replace("<","\\u003c")+";\n"

def decode(text):
    if not text.startswith(PREFIX) or not text.endswith(";\n"):
        raise ValueError("Invalid catalogue envelope")
    rows=json.loads(text[len(PREFIX):-2])
    if not isinstance(rows,list) or not all(isinstance(r,dict) for r in rows):
        raise ValueError("Invalid catalogue")
    if len({r["id"] for r in rows})!=len(rows):
        raise ValueError("Duplicate catalogue ID")
    return rows

def select(review,audit,history,report,root,today):
    if any(d.get("publication_allowed") is not False for d in (review,audit,history,report)):
        raise ValueError("Unexpected permission")
    if review.get("schema_version")!=1 or audit.get("schema_version")!=1 or history.get("schema_version")!=1:
        raise ValueError("Unsupported schema")
    if audit.get("checked_on")!=today.isoformat() or audit.get("review_sha256")!=canonical_digest(review):
        raise ValueError("Audit not bound to today's editorial input")
    sources=report.get("sources",{})
    if set(sources)!={"BDNS","BOE"} or any(x.get("status")!="ok" for x in sources.values()):
        raise ValueError("Incomplete official collection")
    records=review["records"]
    audited=audit["results"]
    if len({r["id"] for r in records})!=len(records) or len({r["id"] for r in audited})!=len(audited):
        raise ValueError("Duplicate identities")
    if {r["id"] for r in audited}!={r["id"] for r in records if r.get("status")!="excluded"}:
        raise ValueError("Incomplete audit")
    checked={r["id"]:r for r in audited}
    observed=history["records"]
    rows=[]; blocked=[]
    for r in records:
        if r.get("status")=="excluded": continue
        key=r["id"]
        try:
            if r.get("catalog_publish_allowed") is not True:
                raise ValueError("Catalogue publication not authorized for this record")
            if checked[key].get("status")!="reviewed_documents_unchanged" or checked[key].get("publication_allowed") is not False:
                raise ValueError("Official documents not revalidated")
            old=observed.get(key,{})
            fingerprint=r.get("reviewed_fingerprint","")
            if not isinstance(fingerprint,str) or not re.fullmatch(r"[a-f0-9]{64}",fingerprint) or old.get("id")!=key or old.get("fingerprint")!=fingerprint or old.get("conflicting_title"):
                raise ValueError("Missing or changed official identity")
            # An editor must explicitly confirm no overlap with the curated
            # catalogue before approving publication of a new record.
            if r.get("curated_overlap_reviewed") is not True:
                raise ValueError("Curated catalogue overlap not reviewed")
            rows.append(validate(r,root,today))
        except (ValueError,TypeError,KeyError,AttributeError) as exc:
            blocked.append({"id":key,"reason":str(exc)[:160]})
    return sorted(rows,key=lambda x:x["id"]),blocked

def verify_committed(review,root,text):
    """Existing catalogue may be a subset; validate its factual content.
    Expiration is handled by daily publisher and client filtering, not CI failure.
    """
    rows=decode(text)
    by_id={r["id"]:r for r in review["records"]}
    if len(by_id)!=len(review["records"]): raise ValueError("Duplicate review identity")
    for row in rows:
        rec=by_id.get(row["id"])
        if not rec or rec.get("catalog_publish_allowed") is not True or rec.get("curated_overlap_reviewed") is not True:
            raise ValueError("Unauthorized committed record")
        day=max(date.fromisoformat(rec["reviewed_on"]),date.fromisoformat(rec["valid_from"]))
        if validate(rec,root,day)!=row:
            raise ValueError("Committed record differs from reviewed facts")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--review",type=Path,required=True)
    p.add_argument("--root",type=Path,required=True)
    p.add_argument("--current",type=Path,required=True)
    p.add_argument("--audit",type=Path)
    p.add_argument("--history",type=Path)
    p.add_argument("--report",type=Path)
    p.add_argument("--output",type=Path)
    p.add_argument("--decision",type=Path)
    p.add_argument("--check-current",action="store_true")
    a=p.parse_args()
    load=lambda f:json.loads(f.read_text(encoding="utf-8"))
    review=load(a.review)
    current=a.current.read_text(encoding="utf-8")
    if a.check_current:
        verify_committed(review,a.root,current)
        print("Committed catalogue matches reviewed facts")
        return
    if not all((a.audit,a.history,a.report,a.output,a.decision)):
        p.error("Audit, history, report, output and decision required")
    before=decode(current)
    rows,blocked=select(review,load(a.audit),load(a.history),load(a.report),a.root,date.today())
    result=encode(rows)
    previous={r["id"]:r for r in before}; after={r["id"]:r for r in rows}
    decision={"schema_version":1,"publication_allowed":False,"changed":current!=result,
              "added":sorted(after.keys()-previous.keys()),"removed":sorted(previous.keys()-after.keys()),
              "updated":sorted(k for k in previous.keys()&after.keys() if previous[k]!=after[k]),
              "blocked":blocked,"catalogue_sha256":sha256(result.encode()).hexdigest()}
    a.output.write_text(result,encoding="utf-8")
    a.decision.write_text(json.dumps(decision,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("National publisher:",len(rows),"approved rows;",len(blocked),"blocked; changed:",decision["changed"])
if __name__=="__main__": main()
