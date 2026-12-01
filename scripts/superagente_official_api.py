"""Private review queue. Never publish or infer eligibility."""
import argparse
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
import hashlib
import json
from pathlib import Path
import re
import time
import unicodedata
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import superagente_api_bdns as bdns
import superagente_api_boe as boe

def get_json(url):
    for attempt in range(2):
        try:
            with urlopen(Request(url, headers={"Accept":"application/json",
                    "User-Agent":"PapelesDelBebe/6.0 (official data review)"}), timeout=12) as res:
                raw=res.read(8_000_001)
                if len(raw)>8_000_000:
                    raise ValueError("Response too large")
                return json.loads(raw)
        except (HTTPError, URLError, TimeoutError) as exc:
            if attempt or (isinstance(exc,HTTPError) and exc.code not in (429,500,502,503,504)):
                raise
            time.sleep(2)
    raise RuntimeError("Request failed")

def normalize_text(value):
    return "".join(c for c in unicodedata.normalize("NFKD",value.casefold())
                   if not unicodedata.combining(c))

PATTERN = re.compile(r"natalidad|nacimiento|adopcion|maternidad|paternidad|guarderia|escuela infantil|familia numerosa|monoparental|conciliacion familiar|primera infancia|naixement|naiximent|jaiotza|nacemento")

def normalize(rows):
    by_id = {}
    for row in rows:
        title = row["title"].strip()
        normalized = normalize_text(title)
        if row["source"] == "BOE" and re.search(r"formalizacion de contratos|licitacion|adjudicacion de contratos|anuncio de contratacion", normalized):
            continue
        if not PATTERN.search(normalized):
            continue
        key = row["source"] + ":" + row["official_id"]
        clean = {**row, "title":title, "id":key, "status":"pending_review",
                 "verified":False,"publication_allowed":False,"amount":None,
                 "deadline":None,"eligibility":None}
        if key in by_id and by_id[key]["title"] != title:
            clean["conflicting_title"] = True
        clean["fingerprint"] = hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
        by_id[key] = clean
    return sorted(by_id.values(),key=lambda x:x["id"])

def update_history(previous, candidates, observed):
    if previous.get("schema_version") != 1:
        raise ValueError("Invalid history schema")
    records = dict(previous.get("records", {}))
    changes = []
    for row in candidates:
        key = row["id"]
        old = records.get(key)
        if old and old["last_seen"] > observed:
            continue
        if not old or old["fingerprint"] != row["fingerprint"]:
            changes.append(dict(id=key, event="changed" if old else "new"))
        records[key] = {**row, "first_seen":old["first_seen"] if old else observed,
                        "last_seen":observed}
    return {"schema_version":1,"publication_allowed":False,"records":records}, changes

def merge_history(seed, cached):
    for h in (seed, cached):
        if h.get("schema_version") != 1 or not isinstance(h.get("records"), dict):
            raise ValueError("Invalid history schema")
    records = dict(seed["records"])
    for key, row in cached["records"].items():
        old = records.get(key)
        if old is None:
            records[key] = row
        else:
            latest = row if row["last_seen"] > old["last_seen"] else old
            records[key] = {**latest, "first_seen": min(old["first_seen"], row["first_seen"])}
    covered = max(seed.get("covered_through") or "", cached.get("covered_through") or "")
    return {"schema_version":1,"publication_allowed":False,"records":records,
            **({"covered_through":covered} if covered else {})}

def window(end, days, previous):
    start = end - timedelta(days=days-1)
    covered = previous.get("covered_through")
    if covered:
        last = date.fromisoformat(covered)
        if last > end:
            raise ValueError("History coverage is in the future")
        start = min(start, last + timedelta(days=1))
    # Bound a run; never skip the remainder of an outage.
    return start, min(end, start + timedelta(days=6))

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--history",type=Path)
    p.add_argument("--seed-history",type=Path)
    p.add_argument("--days",type=int,default=3,choices=range(1,8))
    a=p.parse_args()
    end=datetime.now(ZoneInfo("Europe/Madrid")).date()-timedelta(days=1)
    previous={"schema_version":1,"records":{}}
    if a.seed_history and a.seed_history.exists():
        previous=json.loads(a.seed_history.read_text(encoding="utf-8"))
    if a.history and a.history.exists():
        previous=merge_history(previous,json.loads(a.history.read_text(encoding="utf-8")))
    else:
        previous=merge_history(previous,{"schema_version":1,"records":{}})
    start,end=window(end,a.days,previous)
    rows=[]; sources={}
    for name,connector in (("BDNS",bdns),("BOE",boe)):
        try:
            items,complete=connector.collect(get_json,start,end)
            rows.extend(items)
            sources[name]={"status":"ok" if complete else "truncated","records":len(items)}
        except Exception as exc:
            sources[name]={"status":"error","error":type(exc).__name__}
    report={"schema_version":1,"publication_allowed":False,"start":start.isoformat(),
            "end":end.isoformat(),"sources":sources,"candidates":normalize(rows)}
    if a.history:
        history, changes=update_history(previous,report["candidates"],end.isoformat())
        report["changes"]=changes
        if all(v["status"]=="ok" for v in sources.values()):
            history["covered_through"]=max(previous.get("covered_through") or "",end.isoformat())
            a.history.parent.mkdir(parents=True,exist_ok=True)
            tmp=a.history.with_suffix(".tmp")
            tmp.write_text(json.dumps(history,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            tmp.replace(a.history)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"sources":sources,"candidates":len(report["candidates"])}))
    for candidate in report["candidates"]:
        print(json.dumps({k:candidate[k] for k in ("id","title","source_url")},ensure_ascii=False))
    if any(v["status"]!="ok" for v in sources.values()):
        print("::error::Official API coverage incomplete; previous history preserved")
        raise SystemExit(1)

if __name__=="__main__":
    main()
