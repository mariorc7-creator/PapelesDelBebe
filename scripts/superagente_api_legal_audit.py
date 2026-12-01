"""Recheck reviewed official HTML documents. Never infer new legal approval."""
import argparse,json,re,ipaddress,socket,urllib.request
from datetime import date
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from superagente_api_catalog import official_url, validate_evidence
from superagente_api_publish import canonical_digest

class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]; self.skip=0
    def handle_starttag(self,tag,attrs):
        if tag in {"script","style","noscript","template"}: self.skip+=1
    def handle_endtag(self,tag):
        if tag in {"script","style","noscript","template"} and self.skip: self.skip-=1
    def handle_data(self,data):
        if not self.skip: self.parts.append(data)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("Redirect requires review")

def capture(url):
    if not official_url(url) or urlsplit(url).fragment:
        raise ValueError("Invalid source")
    host=urlsplit(url).hostname
    addresses=socket.getaddrinfo(host,443,type=socket.SOCK_STREAM)
    if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
        raise ValueError("Nonpublic address")
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    req=urllib.request.Request(url,headers={"User-Agent":"PapelesDelBebe-EditorialWatch/1.0","Accept":"text/html"})
    with opener.open(req,timeout=10) as response:
        if response.geturl()!=url or response.headers.get_content_type()!="text/html":
            raise ValueError("Unsupported document format")
        raw=response.read(1_000_001)
        if len(raw)>1_000_000: raise ValueError("Document too large")
        parser=Text()
        parser.feed(raw.decode(response.headers.get_content_charset() or "utf-8",errors="strict"))
    text=" ".join(" ".join(parser.parts).split())
    if not text: raise ValueError("Empty document")
    return text

def audit(review,fetch=capture,today=None):
    today=today or date.today()
    if review.get("schema_version")!=1: raise ValueError("Invalid review schema")
    results=[]; cache={}
    for row in review["records"]:
        if row.get("status")=="excluded": continue
        entry={"id":row["id"],"status":"requires_review","publication_allowed":False}
        results.append(entry)
        if row.get("status")!="approved" or row.get("verified") is not True:
            entry["reason"]="No prior legal approval"; continue
        try:
            validate_evidence(row)
            reviewed=date.fromisoformat(row["reviewed_on"])
            if not 0<=(today-reviewed).days<=30: raise ValueError("Expired review")
            if row.get("deadline_type")!="fixed" or not date.fromisoformat(row["valid_from"])<=today<=date.fromisoformat(row["valid_until"]):
                raise ValueError("Outside reviewed filing window")
            for doc in row["evidence"]["documents"]:
                url=doc["url"]
                if url not in cache:
                    if len(cache)>=20: raise ValueError("Daily capture limit reached")
                    cache[url]=fetch(url)
                fresh=cache[url]
                # Require full normalized text from an explicitly reviewed baseline.
                # Excerpt-only records and changed legal text cannot be reapproved.
                if doc.get("capture_format")!="full_html_text_v1":
                    raise ValueError("No complete reviewed baseline")
                if sha256(fresh.encode("utf-8")).hexdigest()!=doc["sha256"]:
                    raise ValueError("Official document changed")
            entry["status"]="reviewed_documents_unchanged"
            entry["reason"]="Full reviewed texts match; no new legal approval"
        except Exception as exc:
            entry["reason"]=str(exc)[:160] if isinstance(exc,ValueError) else type(exc).__name__
    return {"schema_version":1,"checked_on":today.isoformat(),"review_sha256":canonical_digest(review),"publication_allowed":False,"results":results}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--review",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    a=p.parse_args()
    result=audit(json.loads(a.review.read_text(encoding="utf-8")))
    a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Legal documentary audit:", {s:sum(r["status"]==s for r in result["results"]) for s in sorted({r["status"] for r in result["results"]})})
if __name__=="__main__": main()
