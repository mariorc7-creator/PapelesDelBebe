"""Prueba las vistas, enlaces profundos y anchos de Mi Panel y el planificador."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

base=os.getenv('QA_BASE','http://127.0.0.1:8012')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1315,'height':822},ignore_https_errors=True,reduced_motion='reduce')
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
    def capture(name):
        if os.getenv('CAPTURE'):
            p.wait_for_timeout(250)
            p.screenshot(path='../'+name+'.png')
    visit('/mi-panel/')
    p.get_by_role('button',name='Rechazar',exact=True).click()
    p.select_option('#pbPanelRegion','islas-baleares')
    p.check('#panel-step-registro')
    for w in [1315,1024,800,651,390,320]:
        p.set_viewport_size({'width':w,'height':822})
        for i,k in enumerate(['moreSteps','carpetaPanel','mis-ayudas','pb-guarderia-panel','fn-panel']):
            p.click('#panel-nav a[href="#'+k+'"]')
            p.wait_for_selector('#'+k)
            if w in [1315,320] and i in [0,2,3]:
                capture('tab'+str(w)+str(i))
            assert p.locator('#panel-nav [aria-current]').count()==1
            assert p.locator('main>section.panel-inactive').count()>=4
            assert p.locator('#'+k).evaluate("el=>el.offsetWidth===document.querySelector('#panel-nav').offsetWidth && el.scrollWidth<=el.clientWidth+1"),(k,w)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(k,w)
        print(w,flush=True)
    p.go_back()
    p.wait_for_selector('#pb-guarderia-panel')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('#pb-guarderia-panel')
    p.click('#panel-nav a[href="#moreSteps"]')
    assert p.is_checked('#panel-step-registro')
    assert p.input_value('#pbPanelRegion')=='islas-baleares'
    visit('/herramientas/calculadora-permiso-nacimiento/#pb-familia-plan/islas-baleares')
    for w in [320,390,768,1315]:
        p.set_viewport_size({'width':w,'height':822})
        p.wait_for_selector('#pb-familia-plan')
        size=p.locator('#pb-familia-plan').evaluate('el=>el.offsetWidth')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if w==1315:
            assert size==1072,size
            p.evaluate('window.scrollTo(0,0)')
            capture('wider')
    assert not errors,errors
    print('OK',base)
