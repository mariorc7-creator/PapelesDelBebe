"""Verifica la entrega 06 contra dist o QA_BASE."""
import os,json,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('QA_BASE','http://127.0.0.1:8012')
regions=json.loads(Path('scripts/fiestas-laborales.json').read_text())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':320,'height':650},ignore_https_errors=True,permissions=['clipboard-write','clipboard-read'],reduced_motion='reduce')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
    def width():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),p.url
    visit('/')
    assert p.locator('#home-aids').get_attribute('href')=='/ayudas-nacimiento/'
    p.click('#pb-reject-analytics')
    visit('/mi-panel/')
    p.select_option('#pbPanelRegion','galicia')
    p.check('#panel-step-registro')
    visit('/')
    p.locator('#pbHomeContinue').click(timeout=4000)
    p.wait_for_selector('#panel-nav')
    visit('/herramientas/#biblioteca')
    assert p.locator('[data-tool]:visible').count()==4
    p.click('[data-tool="modelo-cita"] button')
    p.click('[data-filter="saved"]')
    assert p.locator('[data-tool]:visible').count()==1
    p.click('[data-filter="all"]')
    p.fill('#pbToolSearch','mensaje empresa')
    p.click('[data-tool="modelo-empresa"] a')
    p.wait_for_selector('#doc-zone')
    assert p.input_value('#doc-zone')=='galicia'
    for i,model in enumerate(['empresa','hospital','cita','consulta']):
        if i:
            p.click('#editor-documento a[href*="#biblioteca"]')
            p.click('[data-tool="modelo-'+model+'"] a')
        p.wait_for_selector('#doc-text')
        assert p.input_value('#doc-text')
        for w in [320,390,1280]:
            p.set_viewport_size({'width':w,'height':760})
            width()
            if os.getenv('CAPTURE') and i==3:
                p.wait_for_timeout(300)
                p.screenshot(path='../editor'+str(w)+'.png')
        p.fill('#doc-text',p.input_value('#doc-text')+'\nPruebaPrivada06')
        p.click('#doc-copy')
        assert p.evaluate('navigator.clipboard.readText()')==p.input_value('#doc-text')
        assert 'PruebaPrivada06' not in p.evaluate('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href')
        pdf=p.pdf(prefer_css_page_size=True)
        content=subprocess.check_output(['pdftotext','-','-'],input=pdf).decode()
        assert 'PruebaPrivada06' in content and 'Favoritas' not in content and content.count('\f')==1,content[:120]
        print(model,flush=True)
    visit('/herramientas/')
    p.click('#resume-link')
    p.wait_for_selector('#doc-zone')
    assert 'PruebaPrivada06' not in p.input_value('#doc-text')
    assert p.locator('#doc-zone option').count()==20
    for slug in regions:
        visit('/comunidades/'+slug+'/')
        p.click('.pb-stuck summary')
        p.click('.pb-stuck a[href*="#modelo-consulta"]')
        p.wait_for_selector('#doc-zone')
        assert p.input_value('#doc-zone')==slug,slug
        assert p.evaluate('PBPlan.getRegion()')=='galicia'
        assert p.locator('#doc-links a').last.get_attribute('href')=='/comunidades/'+slug+'/'
        print(slug,flush=True)
    p.select_option('#doc-zone','ceuta')
    p.click('#doc-save')
    p.click('#editor-documento a[href*="mi-panel"]')
    p.wait_for_selector('#carpetaPanel')
    p.click('#panel-nav a[href="#moreSteps"]')
    assert p.input_value('#pbPanelRegion')=='ceuta' and p.is_checked('#panel-step-registro')
    p.set_viewport_size({'width':320,'height':680})
    visit('/ca/comunitats/catalunya/')
    p.wait_for_selector('header .pb-panel-mobile')
    assert p.locator('header .nav-principal a').count()==6
    p.click('.pb-stuck summary')
    width()
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    visit('/herramientas/#modelo-cita/melilla')
    p.wait_for_selector('#doc-text')
    p.click('#doc-save')
    assert 'No se pudo' in p.inner_text('#doc-notice')
    assert not errors,errors
    print('OK',base)
