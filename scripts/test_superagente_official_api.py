import unittest
from datetime import date
import superagente_api_bdns as bdns
import superagente_api_boe as boe
from superagente_official_api import normalize, update_history, merge_history, window
from urllib.error import HTTPError

class ApiTest(unittest.TestCase):
    def test_bdns(self):
        rows, complete=bdns.collect(lambda url: {"content":[{"numeroConvocatoria":"123","descripcion":"Ayuda por nacimiento","fechaRecepcion":"2026-11-27"}]},date(2026,11,27),date(2026,11,27))
        self.assertTrue(complete)
        self.assertEqual(len(normalize(rows+rows)),1)
        self.assertFalse(normalize(rows)[0]["verified"])
        self.assertIsNone(normalize(rows)[0]["amount"])
    def test_boe(self):
        rows,complete=boe.collect(lambda url: {"data":{"sumario":{"diario":[{"item":[{"identificador":"BOE-A-2026-1","titulo":"Permiso por nacimiento"},{"identificador":"BOE-A-2026-2","titulo":"Carreteras"}]}]}}},date(2026,11,27),date(2026,11,27))
        self.assertTrue(complete)
        self.assertEqual(len(normalize(rows)),1)
    def test_unknown_schema(self):
        with self.assertRaises(KeyError):
            bdns.collect(lambda url: {},date(2026,11,27),date(2026,11,27))
    def test_truncation(self):
        rows,complete=bdns.collect(lambda url: {"content":[{"numeroConvocatoria":str(i),"descripcion":"Natalidad","fechaRecepcion":"2026-11-27"} for i in range(50)]},date(2026,11,27),date(2026,11,27),max_pages=1)
        self.assertFalse(complete)
        self.assertEqual(len(rows),50)

    def test_history(self):
        rows,_=bdns.collect(lambda url: {"content":[{"numeroConvocatoria":"123","descripcion":"Ayuda por nacimiento","fechaRecepcion":"2026-11-27"}]},date(2026,11,27),date(2026,11,27))
        candidates=normalize(rows)
        history,changes=update_history({"schema_version":1,"records":{}},candidates,"2026-11-27")
        self.assertEqual(changes[0]["event"],"new")
        history,changes=update_history(history,candidates,"2026-11-28")
        self.assertEqual(changes,[])
        self.assertEqual(history["records"]["BDNS:123"]["first_seen"],"2026-11-27")
        self.assertEqual(history["records"]["BDNS:123"]["last_seen"],"2026-11-28")
        rows[0]["title"]="Ayuda por nacimiento modificada"
        history,changes=update_history(history,normalize(rows),"2026-11-29")
        self.assertEqual(changes[0]["event"],"changed")
    def test_repeated_page(self):
        data={"content":[{"numeroConvocatoria":str(i),"descripcion":"Natalidad","fechaRecepcion":"2026-11-27"} for i in range(50)]}
        rows,complete=bdns.collect(lambda url:data,date(2026,11,27),date(2026,11,27))
        self.assertFalse(complete)
        self.assertEqual(len(rows),50)

    def test_procurement_exclusion(self):
        rows=[dict(source="BOE",official_id="BOE-B-2026-39098",title="Anuncio de formalización de contratos de actividades infantiles para conciliación familiar")]
        self.assertEqual(normalize(rows),[])
        rows=[dict(source="BOE",official_id="BOE-B-2026-123",title="Extracto de convocatoria de ayudas por nacimiento")]
        self.assertEqual(len(normalize(rows)),1)

    def test_outage_window(self):
        end=date(2026,12,1)
        self.assertEqual(window(end,3,{"covered_through":"2026-11-20"}),(date(2026,11,21),date(2026,11,27)))
        self.assertEqual(window(end,3,{"covered_through":"2026-11-27"}),(date(2026,11,28),end))
        self.assertEqual(window(end,3,{"covered_through":"2026-11-30"}),(date(2026,11,29),end))

    def test_history_merge(self):
        seed={"schema_version":1,"covered_through":"2026-11-30","records":{"BDNS:1":{"first_seen":"2026-11-25","last_seen":"2026-11-30","title":"new"}}}
        cache={"schema_version":1,"covered_through":"2026-11-29","records":{"BDNS:1":{"first_seen":"2026-11-24","last_seen":"2026-11-29","title":"old"}}}
        result=merge_history(seed,cache)
        self.assertEqual(result["records"]["BDNS:1"]["title"],"new")
        self.assertEqual(result["records"]["BDNS:1"]["first_seen"],"2026-11-24")
        self.assertEqual(result["covered_through"],"2026-11-30")

    def test_bdns_date_and_total(self):
        day=date(2026,11,27)
        item={"numeroConvocatoria":"123","descripcion":"Natalidad","fechaRecepcion":"2026-11-27"}
        self.assertFalse(bdns.collect(lambda _:{"content":[item],"totalElements":2,"last":True},day,day)[1])
        with self.assertRaises(ValueError):
            bdns.collect(lambda _:{"content":[{**item,"fechaRecepcion":"2026-11-26"}]},day,day)

    def test_boe_sunday(self):
        day=date(2026,11,29)
        rows,complete=boe.collect(lambda _:{"data":{"sumario":{"diario":[{"identificador":"BOE-A-2026-1","titulo":"Natalidad"}]}}},day,day)
        self.assertTrue(complete)
        self.assertEqual(len(rows),1)
        def unavailable(url):
            raise HTTPError(url,404,"Not found",{},None)
        self.assertEqual(boe.collect(unavailable,day,day),([],True))

if __name__=="__main__":
    unittest.main()
