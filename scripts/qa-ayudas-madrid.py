import os
from shutil import which
from playwright.sync_api import sync_playwright

base = os.environ.get('QA_BASE','http://127.0.0.1:8012')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p = browser.new_context(viewport={'width':375, 'height':820},reduced_motion='reduce',ignore_https_errors=True).new_page()
    p.set_default_timeout(7000)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    root = p.locator('#mis-ayudas')
    def visit(path):
        p.goto(base+'/'+path+'/'+('#mis-ayudas' if path=='mi-panel' else ''),wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
        if 'buscador' not in path:
            root.wait_for()
            assert root.evaluate('el=>el.scrollWidth<=el.clientWidth'),path
    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('papelesbebe_seguimiento_ayudas_v1'))")
    visit('mi-panel')
    p.get_by_role('button',name='Rechazar',exact=True).click()
    visit('herramientas/buscador-ayudas')
    p.evaluate("PBPlan.setRegion('Aragón')")
    p.reload(wait_until='domcontentloaded',timeout=30000)
    assert p.input_value('#comunidad')=='Aragón'
    p.select_option('#comunidad','Comunidad de Madrid')
    assert p.evaluate('PBPlan.getRegion()')=='aragon'
    p.get_by_role('button',name='Guardar Comunidad de Madrid en Mi Panel').click()
    assert p.evaluate('PBPlan.getRegion()')=='comunidad-de-madrid'
    p.evaluate("localStorage.setItem(PBPlan.progressKey,JSON.stringify({ayudasParciales:['ayudas-autonomicas']}))")
    ids=['cm-natalidad-a76','ayto-madrid-cheque-2026-27']
    for i,slug in enumerate(['ayuda-natalidad-madrid','cheque-bebe-madrid']):
        visit(slug)
        assert root.locator('.am-choice select').input_value()==ids[i]
        root.locator('form select').select_option('Presentada')
        root.locator('input').fill('2027-01-0'+str(i+1))
        root.locator('button[type=submit]').click()
    second=p.context.new_page()
    second.goto(base+'/mi-panel/#mis-ayudas',wait_until='domcontentloaded')
    other=saved()[ids[1]]
    visit('mi-panel')
    assert p.locator('#panel-step-ayudas').evaluate('el=>el.indeterminate')
    root.locator('.am-saved button').first.click()
    root.locator('form select').select_option('Me piden documentación')
    assert root.locator('.am-help').is_visible()
    root.locator('.am-clear').click()
    root.locator('button[type=submit]').click()
    second.locator('.am-saved button').filter(has_text='Me piden documentación').wait_for()
    second.close()
    p.reload(wait_until='domcontentloaded')
    for width in [320,390,1280]:
        p.set_viewport_size({'width':width,'height':820})
        assert root.evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    root.locator('.am-saved button').first.focus()
    p.keyboard.press('Enter')
    assert root.locator('form select').evaluate("el=>el.matches(':focus-visible')")
    p.emulate_media(media='print')
    assert root.is_hidden()
    p.emulate_media(media='screen')
    assert saved()[ids[1]]==other and saved()[ids[0]]['date']==''
    assert saved()[ids[0]]['status']=='Me piden documentación'
    assert p.evaluate('JSON.parse(localStorage.getItem(PBPlan.progressKey)).ayudasParciales')==['ayudas-autonomicas']
    visit('comunidades/comunidad-de-madrid')
    root.locator('.am-choice select').select_option('?')
    assert root.locator('.am-edit a').count()==2
    visit('mi-panel')
    p.on('dialog',lambda d:d.accept())
    p.click('#pbClearPlan')
    assert not saved()
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    visit('ayuda-natalidad-madrid')
    assert 'No se pueden leer' in root.inner_text()
    assert root.locator('.am-edit a').first.is_visible()
    assert not errors,errors
    print('OK',base)
