"""Produce a non-writing impact proposal; never rewrite legal text automatically."""
import argparse,json,re
from pathlib import Path
def plan(review,root):
    output=[]
    for r in review["records"]:
        if r.get("status") not in {"pending_review","approved"}: continue
        paths=[]
        guide=r.get("guide")
        if isinstance(guide,str) and re.fullmatch(r"/[a-z0-9-]+(?:/[a-z0-9-]+)*/",guide):
            path=root/guide.strip("/")/"index.html"
            if path.is_file(): paths.append(str(path.relative_to(root)))
        for p in (root/"comunidades").glob("*/index.html"):
            if r.get("source_url") and r["source_url"] in p.read_text(encoding="utf-8"):
                paths.append(str(p.relative_to(root)))
        output.append({"id":r["id"],"status":"needs_editorial_review","possible_pages":sorted(set(paths)),
                       "source_url":r.get("source_url"),"publication_allowed":False})
    return {"publication_allowed":False,"proposals":output}
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--review",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    a=p.parse_args()
    a.output.write_text(json.dumps(plan(json.loads(a.review.read_text()),Path(".")),ensure_ascii=False,indent=2))
if __name__=="__main__": main()
