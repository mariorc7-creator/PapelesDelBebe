import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import unittest

P = Path(__file__).with_name("batch_release_check.py")
spec = importlib.util.spec_from_file_location("batch_release_check", P)
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)
BASE="a"*40
PAGE='''<!doctype html><html><head><title>Andalucía</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://www.papelesdelbebe.es/comunidades/andalucia/">
</head><body><header></header><main><h1>Andalucía</h1><section id="ayudas"><a href="/ayudas/">Ayudas</a></section></main><footer></footer></body></html>'''
PATH="comunidades/andalucia/index.html"
def inspect(html=PAGE, previous=PAGE, files=None, technical_api=False, technical_tools=False, technical_panel=False):
    with TemporaryDirectory() as temp:
        root=Path(temp)
        file=root / PATH
        file.parent.mkdir(parents=True)
        file.write_text(html,encoding="utf-8")
        def fake_git(*args, root=None):
            if args[0]=="diff":
                return "\n".join(files if files is not None else [PATH])+"\n"
            if args[0]=="show":
                return previous
            raise AssertionError(args)
        with patch.object(batch,"git",fake_git):
            return batch.inspect_batch(BASE,root,technical_api,technical_tools,technical_panel=technical_panel)
class BatchCheckTests(unittest.TestCase):
    def test_valid_batch_still_does_not_authorize_publication(self):
        r=inspect(PAGE.replace("Andalucía</h1>","Ayudas Andalucía</h1>"))
        self.assertTrue(r["technical_checks_passed"])
        self.assertFalse(r["production_deploy_authorized"])
        self.assertFalse(r["official_content_verified"])
    def test_canonical_change_blocks(self):
        r=inspect(PAGE.replace("/comunidades/andalucia/","/comunidades/asturias/"))
        self.assertFalse(r["technical_checks_passed"])
    def test_duplicate_h1_blocks(self):
        r=inspect(PAGE.replace("</main>","<h1>Segundo</h1></main>"))
        self.assertFalse(r["technical_checks_passed"])
    def test_duplicate_ids_blocks(self):
        r=inspect(PAGE.replace("</section>","<p id='ayudas'>Duplicado</p></section>"))
        self.assertFalse(r["technical_checks_passed"])
    def test_missing_viewport_blocks(self):
        r=inspect(PAGE.replace('name="viewport"','name="screen"'))
        self.assertFalse(r["technical_checks_passed"])
    def test_insecure_link_blocks(self):
        r=inspect(PAGE.replace('href="/ayudas/"','href="http://example.com"'))
        self.assertFalse(r["technical_checks_passed"])
    def test_vercel_config_change_requires_technical_release(self):
        r=inspect(files=[PATH,"vercel.json"])
        self.assertFalse(r["technical_checks_passed"])
    def test_empty_release_blocked(self):
        r=inspect(files=[])
        self.assertFalse(r["technical_checks_passed"])
    def test_invalid_base_rejected(self):
        with self.assertRaises(ValueError):
            batch.inspect_batch("main")
    def test_repair_missing_header_and_footer_is_allowed(self):
        previous = PAGE.replace("<header></header>", "").replace("<footer></footer>", "")
        r = inspect(PAGE, previous=previous)
        self.assertTrue(r["technical_checks_passed"])
        self.assertFalse(r["production_deploy_authorized"])

    def test_removing_existing_footer_is_still_blocked(self):
        r = inspect(PAGE.replace("<footer></footer>", ""))
        self.assertFalse(r["technical_checks_passed"])

    def test_structural_change_blocks(self):
        r=inspect(PAGE.replace("<main>","<div>"))
        self.assertFalse(r["technical_checks_passed"])
    def test_api_assets_still_block_editorial_release(self):
        r=inspect(files=[PATH,"datos/ayudas-oficiales-verificadas.js"])
        self.assertFalse(r["technical_checks_passed"])
    def test_api_scope_blocks_editorial_pages(self):
        r=inspect(files=[PATH,"datos/ayudas-oficiales-verificadas.js"],technical_api=True)
        self.assertFalse(r["technical_checks_passed"])
    def test_api_assets_allowed_only_in_technical_scope(self):
        r=inspect(files=["datos/ayudas-oficiales-verificadas.js","observatorio/observatorio.js"],technical_api=True)
        self.assertTrue(r["technical_checks_passed"])
        self.assertFalse(r["production_deploy_authorized"])
    def test_api_scope_still_blocks_other_assets(self):
        for path in ("vercel.json","robots.txt","sitemap.xml","global-ui.js","style.css"):
            with self.subTest(path=path):
                self.assertFalse(inspect(files=[path],technical_api=True)["technical_checks_passed"])

    def test_panel_scope(self):
        assets = list(batch.PANEL_ASSETS)
        result = inspect(files=assets, technical_panel=True)
        self.assertTrue(result['technical_checks_passed'])
        self.assertFalse(result['production_deploy_authorized'])
        self.assertFalse(inspect(files=assets, technical_api=True)['technical_checks_passed'])
        for path in (PATH, 'global-ui.js', 'vercel.json', 'datos/ayudas-oficiales-verificadas.js'):
            with self.subTest(path=path):
                self.assertFalse(inspect(files=assets+[path], technical_panel=True)['technical_checks_passed'])

    def test_tools_scope(self):
        assets = list(batch.TOOLS_ASSETS)
        self.assertTrue(inspect(files=assets,technical_tools=True)["technical_checks_passed"])
        self.assertFalse(inspect(files=assets)["technical_checks_passed"])
        self.assertFalse(inspect(files=assets+[PATH],technical_tools=True)["technical_checks_passed"])
        self.assertFalse(inspect(files=assets+["vercel.json"],technical_tools=True)["technical_checks_passed"])
        self.assertFalse(inspect(files=assets,technical_tools=True)["production_deploy_authorized"])

    def test_aragon_editorial_order(self):
        html = PAGE.replace("</head>", '<style id="pb-guide-aragon"></style></head>').replace("</main>", '<section class="faq"></section><section class="bloque-confianza"></section><p class="revision revision-sitio"><time datetime="2026-12-04">4 de diciembre de 2026</time></p></main>')
        self.assertTrue(inspect(html)["technical_checks_passed"])
        bad = html.replace('<section class="faq"></section><section class="bloque-confianza"></section>', '<section class="bloque-confianza"></section><section class="faq"></section>')
        self.assertFalse(inspect(bad)["technical_checks_passed"])
        self.assertFalse(inspect(html.replace('datetime="2026-12-04"', ''))["technical_checks_passed"])
        self.assertFalse(inspect(html.replace('id="pb-guide-aragon"', ''), previous=html)["technical_checks_passed"])
        self.assertFalse(inspect(html.replace('</main>', '<p class="revision-sitio">Duplicada</p></main>'))["technical_checks_passed"])

if __name__=="__main__":
    unittest.main()
