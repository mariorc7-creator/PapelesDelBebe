"""Recorrido de la portada al panel y a las guías con un perfil ficticio."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright,expect
base=getenv('QA_BASE','http://127.0.0.1:8012').rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':320,'height':660},reduced_motion='reduce',ignore_https_errors=True)
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),p.url
    visit('/')
    p.click('#pb-reject-analytics')
    p.select_option('#pbHomeRegion','galicia')
    expect(p.locator('#home-aids')).to_have_attribute('href','/comunidades/galicia/')
    p.click('#pbHomeContinue')
    expect(p.locator('#pbNextTitle')).to_contain_text('Inscripción')
    p.check('#panel-step-registro')
    expect(p.locator('#pbNextAction')).to_have_text('Abrir guía')
    p.locator('#pbNextAction').press('Enter')
    expect(p.get_by_role('link',name='Consultar mi solicitud en el INSS')).to_have_attribute(
        'href','https://prestaciones.seg-social.es/servicio/consulta.html')
    p.get_by_role('link',name='Volver a Mi Panel',exact=True).press('Enter')
    p.wait_for_url('**/mi-panel/')
    p.reload()
    expect(p.locator('#pbPanelRegion')).to_have_value('galicia')
    expect(p.locator('#progressText')).to_contain_text('1 de 7')
    expect(p.locator('#pbNextTitle')).to_contain_text('Seguridad Social')
    p.get_by_role('link',name='Ver los 7 trámites').press('Enter')
    expect(p.locator('#allStepsHeading')).to_be_focused()
    expect(p.locator('#allTasks .pb-row-link')).to_have_count(7)
    p.check('#panel-step-seguridad-social')
    expect(p.locator('#pbNextTitle')).to_contain_text('Tarjeta sanitaria')
    visit('/')
    expect(p.locator('#pbHomeContinue')).to_contain_text('Tarjeta sanitaria')
    expect(p.locator('#pbHomeQuestion')).to_contain_text('2 de 7')
    p.locator('#pbHomeContinue').press('Enter')
    expect(p.locator('#pbNextAction')).to_have_attribute('href','/tarjeta-sanitaria-bebe-galicia/?desde=panel')
    p.click('#pbNextAction')
    p.wait_for_selector('.pb-guide-links')
    fits()
    p.click('.pb-guide-links a[href*="mi-panel"]')
    expect(p.locator('#progressText')).to_contain_text('2 de 7')
    for key in ['padron','deduccion','ayudas','prestacion']:
        p.check('#panel-step-'+key)
    p.select_option('#status-tarjeta-sanitaria','espera')
    expect(p.locator('#pbNextLabel')).to_have_text('En seguimiento')
    p.select_option('#status-tarjeta-sanitaria','finalizado')
    expect(p.locator('#pbNextTitle')).to_contain_text('7 trámites')
    p.click('#pbNextAction')
    expect(p.locator('#mis-ayudas')).to_be_visible()
    for path in ['/ca/comunitats/catalunya/','/registro-civil-bebe/','/permiso-nacimiento-cuidado-menor/','/permiso-nacimiento-discapacidad-menor/']:
        visit(path)
        for width in [320,390,768,1280]:
            p.set_viewport_size({'width':width,'height':750})
            fits()
            assert p.locator('.pb-guide-links a').evaluate_all('links=>links.length===3 && links.every(a=>a.offsetHeight>=44 && a.offsetHeight<=72)'),(path,width)
            if width<700:
                expect(p.locator('#pb-mobile-nav svg')).to_have_count(5)
                expect(p.locator('header .pb-panel-mobile')).to_be_visible()
        p.locator('.pb-stuck summary').press('Enter')
        expect(p.locator('.pb-stuck p').first).to_be_visible()
    assert not errors,errors
    print('OK',base)
