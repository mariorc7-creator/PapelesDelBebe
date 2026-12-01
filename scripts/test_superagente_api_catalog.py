import unittest,tempfile
from pathlib import Path
from datetime import date
from superagente_api_catalog import compile_catalog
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
    def compile(self,*rows): return compile_catalog(dict(schema_version=1,records=rows),self.root,self.today)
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
