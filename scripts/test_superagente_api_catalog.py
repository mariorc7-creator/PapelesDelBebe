import unittest,tempfile
from pathlib import Path
from datetime import date
from hashlib import sha256
from superagente_api_catalog import compile_catalog, REGION_HUBS, official_url
from superagente_api_factual_plan import plan
class CatalogTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        (self.root/"guide").mkdir()
        (self.root/"guide/index.html").write_text("guide")
        self.today=date(2026,12,1)
        self.row=dict(id="BDNS:123",status="approved",verified=True,title="Test",
            territory="Madrid",region="Comunidad de Madrid",scope="Autonómico",amount="100 euros",
            eligibility="Fixture only",source_url="https://www.infosubvenciones.es/bdnstrans/GE/es/convocatoria/123",
            legal_url="https://www.boe.es/test",reviewed_on="2026-12-01",valid_from="2026-11-30",
            valid_until="2026-12-10",guide="/guide/",deadline_type="fixed")
    def evidence(self,row):
        # Synthetic evidence only; never used in the public catalogue.
        fields=("title","territory","region","scope","amount","eligibility","valid_from","valid_until")
        claims={k:{"role":"convocatoria","value":row[k],"quote":f"Fixture legal {k}: {row[k]}."} for k in fields}
        text=" ".join(c["quote"] for c in claims.values())
        docs=[{"role":role,"url":row["legal_url"],"text":text,"captured_on":row["reviewed_on"],
               "sha256":sha256(text.encode()).hexdigest()} for role in ("bases","convocatoria","extracto")]
        return dict(reviewed_on=row["reviewed_on"],documents=docs,extract_required=True,claims=claims)
    def compile(self,*rows):
        return compile_catalog(dict(schema_version=1,records=[dict(r,evidence=self.evidence(r)) for r in rows]),self.root,self.today)
    def test_documentary_gate(self):
        def check(row):
            return compile_catalog(dict(schema_version=1,records=[row]),self.root,self.today)
        with self.assertRaises(ValueError): check(self.row)
        row=dict(self.row,evidence=self.evidence(self.row))
        self.assertEqual(len(check(row)),1)
        for modification in ("missing_extract","modified_text","wrong_amount","missing_claim"):
            with self.subTest(modification=modification):
                evidence=self.evidence(self.row)
                if modification=="missing_extract": evidence["documents"].pop()
                if modification=="modified_text": evidence["documents"][1]["text"]+="changed"
                if modification=="wrong_amount": evidence["claims"]["amount"]["value"]="9999 euros"
                if modification=="missing_claim": del evidence["claims"]["eligibility"]
                with self.assertRaises(ValueError): check(dict(self.row,evidence=evidence))
    def test_approved(self):
        self.assertEqual(self.compile(self.row)[0]["id"],"BDNS:123")
    def test_pending(self):
        self.assertEqual(self.compile(dict(self.row,status="pending_review")),[])
    def test_invalid(self):
        for changes in (dict(verified=False),dict(valid_until="2026-11-30"),dict(legal_url="https://example.com"),dict(guide="/missing/"),dict(source_url="https://www.infosubvenciones.es/999"),dict(valid_from="2026-12-02")):
            with self.subTest(changes=changes),self.assertRaises(ValueError): self.compile(dict(self.row,**changes))
    def test_duplicate(self):
        with self.assertRaises(ValueError): self.compile(self.row,self.row)
    def test_plan_no_write(self):
        result=plan({"records":[self.row]},self.root)
        self.assertFalse(result["publication_allowed"])
        self.assertEqual(result["proposals"][0]["possible_pages"],["guide/index.html"])
        self.assertEqual((self.root/"guide/index.html").read_text(),"guide")

    def test_all_territories(self):
        self.assertEqual(len(REGION_HUBS),19)
        for i,(region,slug) in enumerate(REGION_HUBS.items(),1):
            with self.subTest(region=region):
                hub=self.root/"comunidades"/slug
                hub.mkdir(parents=True)
                url=f"https://www.infosubvenciones.es/bdnstrans/GE/es/convocatoria/{i}"
                (hub/"index.html").write_text(f'<a href="{url}">Fuente</a>')
                row=dict(self.row,id=f"BDNS:{i}",region=region,territory=region,source_url=url)
                self.assertEqual(self.compile(row)[0]["comunidad"],region)
                result=plan({"records":[dict(row,status="pending_review")]},self.root)
                p=result["proposals"][0]
                self.assertIn(f"comunidades/{slug}/index.html",p["possible_pages"])
                self.assertEqual(p["territory_hints"],[region])
                self.assertFalse(p["publication_allowed"])
    def test_history_new_and_changed(self):
        row=dict(self.row,reviewed_fingerprint="old")
        history=dict(schema_version=1,publication_allowed=False,records={
            row["id"]:dict(id=row["id"],fingerprint="new",source_url=row["source_url"]),
            "BDNS:456":dict(id="BDNS:456",fingerprint="new",source_url="https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/456")})
        result=plan({"records":[row]},self.root,history)
        self.assertEqual([x["status"] for x in result["proposals"]],["requires_revalidation","needs_editorial_review"])
        self.assertEqual(result["proposals"][1]["territory_hints"],[])
        self.assertTrue(all(not x["publication_allowed"] for x in result["proposals"]))
    def test_partial_report_ignored(self):
        report=dict(publication_allowed=False,sources={"BDNS":{"status":"ok"},"BOE":{"status":"error"}},candidates=[self.row])
        self.assertEqual(plan({"records":[]},self.root,report=report)["proposals"],[])
    def test_official_host_restrictions(self):
        for url in ("https://tramits.gencat.cat/test","https://sede.xunta.gal/test","https://sede.melilla.es/test"):
            self.assertTrue(official_url(url))
        for url in ("http://sede.xunta.gal/test","https://sede.xunta.gal.example.com/test","https://sede.xunta.gal:444/test","https://user@sede.xunta.gal/test"):
            self.assertFalse(official_url(url))
    def test_excluded_stays_excluded(self):
        history=dict(schema_version=1,publication_allowed=False,records={self.row["id"]:self.row})
        self.assertEqual(plan({"records":[dict(self.row,status="excluded")]},self.root,history)["proposals"],[])

    def test_live_document_audit(self):
        from superagente_api_legal_audit import audit
        row=dict(self.row,evidence=self.evidence(self.row))
        for doc in row["evidence"]["documents"]:
            doc["capture_format"]="full_html_text_v1"
        text=row["evidence"]["documents"][0]["text"]
        def run(fetch,record=row,today=self.today):
            return audit({"schema_version":1,"records":[record]},fetch=fetch,today=today)["results"][0]
        self.assertEqual(run(lambda url:text)["status"],"reviewed_documents_unchanged")
        self.assertFalse(run(lambda url:text)["publication_allowed"])
        self.assertEqual(run(lambda url:text+" corrección")["status"],"requires_review")
        self.assertEqual(run(lambda url:text,today=date(2027,1,1))["status"],"requires_review")
        self.assertEqual(run(lambda url:text,dict(row,status="pending_review"))["status"],"requires_review")
        def unavailable(url): raise OSError("network")
        self.assertEqual(run(unavailable)["status"],"requires_review")
        del row["evidence"]["documents"][0]["capture_format"]
        self.assertEqual(run(lambda url:text)["status"],"requires_review")

    def test_national_publisher(self):
        from superagente_api_publish import select,encode,decode,verify_committed,canonical_digest
        from superagente_api_legal_audit import audit
        row=dict(self.row,evidence=self.evidence(self.row),catalog_publish_allowed=True,
                 curated_overlap_reviewed=True,reviewed_fingerprint="a"*64)
        for doc in row["evidence"]["documents"]: doc["capture_format"]="full_html_text_v1"
        text=row["evidence"]["documents"][0]["text"]
        review=dict(schema_version=1,publication_allowed=False,records=[row])
        history=dict(schema_version=1,publication_allowed=False,records={row["id"]:dict(id=row["id"],fingerprint="a"*64)})
        report=dict(publication_allowed=False,sources={"BDNS":{"status":"ok"},"BOE":{"status":"ok"}})
        def run(review=review,history=history,fetch=lambda url:text):
            result=audit(review,fetch=fetch,today=self.today)
            return select(review,result,history,report,self.root,self.today)
        rows,blocked=run()
        self.assertEqual(len(rows),1)
        self.assertEqual(blocked,[])
        self.assertEqual(decode(encode(rows)),rows)
        verify_committed(review,self.root,encode(rows))
        for changes in (dict(catalog_publish_allowed=False),dict(curated_overlap_reviewed=False),dict(status="pending_review")):
            modified=dict(review,records=[dict(row,**changes)])
            rows,blocked=run(review=modified)
            self.assertEqual(rows,[])
            self.assertEqual(len(blocked),1)
        rows,blocked=run(fetch=lambda url:text+" changed")
        self.assertEqual(rows,[])
        self.assertEqual(len(blocked),1)
        rows,blocked=run(history=dict(history,records={}))
        self.assertEqual(rows,[])
        self.assertEqual(len(blocked),1)
        result=audit(review,fetch=lambda url:text,today=self.today)
        with self.assertRaises(ValueError):
            select(review,dict(result,review_sha256="bad"),history,report,self.root,self.today)
        with self.assertRaises(ValueError):
            select(review,result,history,dict(report,sources={}),self.root,self.today)
        with self.assertRaises(ValueError):
            verify_committed(review,self.root,encode([dict(decode(encode(run()[0]))[0],importe="9999 euros")]))
