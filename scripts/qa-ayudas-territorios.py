"""Prueba las 20 gestiones en un navegador aislado, sin enviar solicitudes."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

base = os.environ.get('QA_BASE', 'http://127.0.0.1:8012')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--no-sandbox'])
    p = browser.new_page(viewport={'width':320,'height':800},ignore_https_errors=True,reduced_motion='reduce')
    p.set_default_timeout(5000)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    root = p.locator('#mis-ayudas')
    def visit(path):
        p.goto(base+'/'+path+'/'+('#mis-ayudas' if path=='mi-panel' else ''),wait_until='domcontentloaded',timeout=30000)
        root.wait_for()
        assert root.count()==1, path
        assert root.evaluate('el=>el.scrollWidth<=el.clientWidth'),path
    visit('mi-panel')
    routes=p.locator('#rutasAyudas').evaluate('el=>JSON.parse(el.textContent)')
    assert len({r['slug'] for r in routes})==19 and len(routes)==20
    assert sum(r['byYear'] for r in routes)==5
    assert next(r for r in routes if r['slug']=='islas-baleares')['edition']=='Modelo IB50'
    for i,r in enumerate(routes):
        root.locator('.am-region').select_option(r['slug'])
        root.locator('.am-choice select').select_option(r['id'])
        root.locator('form select').select_option('Me piden documentación')
        assert root.locator('.am-help a').get_attribute('href')==r['follow']
        root.locator('input').fill(f'2027-01-{i+1:02}')
        root.locator('form').evaluate('el=>el.requestSubmit()')
        assert root.locator('.am-saved button').count()==i+1
    root.locator('.am-region').select_option('canarias')
    root.locator('.am-tax select').select_option(index=2)
    root.locator('form select').select_option('Resuelta')
    root.locator('form').evaluate('el=>el.requestSubmit()')
    visit('ayudas-nacimiento')
    assert root.locator('.am-saved button').count()==21
    p.evaluate("localStorage.removeItem('papelesbebe_seguimiento_ayudas_v1')")
    for r in routes:
        print(r['slug'],flush=True)
        for path in ['comunidades/'+r['slug'],r['guideSlug']]:
            visit(path)
            assert root.locator('.am-region').input_value()==r['slug'],path
            if path==r['guideSlug']:
                assert root.locator('.am-choice select').input_value()==r['id'],path
                assert root.locator('form').is_visible(),path
    assert not errors,errors
    print('OK',base)
