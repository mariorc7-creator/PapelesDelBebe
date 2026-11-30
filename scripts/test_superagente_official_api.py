import unittest
from datetime import date
import superagente_api_bdns as bdns
import superagente_api_boe as boe
from superagente_official_api import normalize

class ApiTest(unittest.TestCase):
    def test_bdns(self):
        rows, complete=bdns.collect(lambda url: {"content":[{"numeroConvocatoria":"123","descripcion":"Ayuda por nacimiento"}]},date(2026,11,27),date(2026,11,27))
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
        rows,complete=bdns.collect(lambda url: {"content":[{"numeroConvocatoria":str(i),"descripcion":"Natalidad"} for i in range(50)]},date(2026,11,27),date(2026,11,27),max_pages=1)
        self.assertFalse(complete)
        self.assertEqual(len(rows),50)

if __name__=="__main__":
    unittest.main()
