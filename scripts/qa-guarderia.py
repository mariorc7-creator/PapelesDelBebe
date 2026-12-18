"""Tras compilar, servir dist en 8012 o definir QA_BASE."""
import os
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base=os.environ.get('QA_BASE','http://127.0.0.1:8012')
path='/herramientas/calculadora-permiso-nacimiento/'
catalog=json.loads(Path('scripts/fiestas-laborales.json').read_text())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':320,'height':800},ignore_https_errors=True,reduced_motion='reduce')
    p=ctx.new_page()
    p.set_default_timeout(6500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def visit(url):
        p.goto(base+url,wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
    def fill():
        for k,v in [('gc-birth','2027-07-05'),('gc-school','2027-09-06'),('pb-parent-a','0'),('pb-parent-b','0')]:
            p.fill('#'+k,v)
    def compute():
        p.click('#pb-calc-family')
        return p.locator('.gc-summary strong').all_text_contents()
    def width():
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),p.url
        assert p.locator('#pb-familia-plan').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    def saved():
        return p.evaluate("localStorage.getItem('pb_guarderia_v1')")
    visit(path)
    p.get_by_role('button',name='Rechazar',exact=True).click()
    p.click('#pbPermitNext')
    p.fill('#fecha','2027-07-05')
    p.click('#pbPermitNext')
    p.select_option('#objetivo','guarderia')
    p.click('#pbPermitSubmit')
    assert p.input_value('#gc-birth')=='2027-07-05'
    fill()
    assert compute()==['15','15']
    assert p.locator('.gc-month [data-state=Falta]').count()==24
    p.select_option('#pb-family-result select','2027-09')
    assert p.locator('.gc-month>div').count()==5
    p.click('#gc-extras summary')
    p.fill('#gc-first','2027-08-16')
    p.fill('#gc-last','2027-08-20')
    p.click('#gc-add')
    assert compute()==['10','10']
    for w in [320,390,1280]:
        p.set_viewport_size({'width':w,'height':800})
        width()
    p.set_viewport_size({'width':320,'height':800})
    assert saved() is None
    p.locator('.gc-save').last.click()
    assert json.loads(saved())['title']=='Por turnos'
    p.select_option('#gc-kind','mono')
    assert compute()==['10']
    assert 'P2' not in p.inner_text('#pb-family-result')
    assert json.loads(saved())['title']=='Por turnos'
    p.fill('#pb-parent-a','3')
    assert compute()==['0']
    visit('/mi-panel/#pb-guarderia-panel')
    panel=p.locator('#pb-guarderia-panel')
    assert '10 días sin cubrir' in panel.inner_text()
    assert 'Por turnos' in panel.inner_text() and panel.locator('textarea').count()==2
    panel.locator('button',has_text='Eliminar escenario').click()
    assert saved() is None
    for slug,t in catalog.items():
        visit('/comunidades/'+slug+'/')
        link=p.locator('a[href="'+path+'#pb-familia-plan/'+slug+'"]')
        assert link.count()==1,slug
        visit(link.get_attribute('href'))
        assert p.input_value('#gc-region')==slug
        if slug=='canarias':p.select_option('#gc-area','Tenerife')
        fill()
        count='14' if '2027-08-16' in t['days'] else '15'
        assert compute()==[count,count],slug
        width()
        print(slug,count,flush=True)
    p.locator('.gc-save').first.click()
    visit('/mi-panel/')
    p.on('dialog',lambda dialog:dialog.accept())
    p.click('#pbClearPlan')
    assert saved() is None
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    visit(path+'#pb-familia-plan')
    fill()
    assert compute()==['15','15']
    p.locator('.gc-save').first.click()
    assert 'No se ha podido' in p.inner_text('#gc-saved')
    assert not errors,errors
    print('OK',base)
