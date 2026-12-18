"""Tras compilar, servir dist en 8012 o definir QA_BASE. Navegador aislado."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

base = os.environ.get('QA_BASE','http://127.0.0.1:8012')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width':320,'height':820}, reduced_motion='reduce',ignore_https_errors=True)
    p = ctx.new_page()
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded',timeout=30000)
        p.add_style_tag(content='html,body{scroll-behavior:auto!important}')
    def width(selector):
        assert p.locator(selector).evaluate('n=>n.scrollWidth<=n.clientWidth+1'),p.url
    def choose(task):
        p.locator('[data-task="'+task+'"]').click()
    def save(value):
        p.fill('#fn-remind',value)
        p.click('#fn-content form button:first-child')
        assert 'guardada' in p.inner_text('#fn-content [role=status]')
    visit('/ayudas-nacimiento/')
    p.get_by_role('button',name='Rechazar',exact=True).click()
    link=p.locator('a[href="/familias-numerosas-ayudas/#directorio-familias"]')
    assert link.is_visible()
    link.click()
    p.wait_for_selector('#directorio-familias .fn-nav')
    width('#directorio-familias')
    links=p.locator('.fn-grid a')
    assert links.count()==19
    for task in ['solicitud','renovacion','carne']:
        choose(task)
        paths=links.evaluate_all("els=>els.map(el=>el.getAttribute('href'))")
        assert len(set(paths))==19 and all(x.endswith('#fn-'+task) for x in paths)
    for path in paths:
        print(path,flush=True)
        visit(path)
        root=p.locator('#fn-guide')
        root.wait_for()
        assert root.locator('[aria-pressed=true]').get_attribute('data-task')=='carne'
        info=p.locator('#fn-data').evaluate('el=>JSON.parse(el.textContent).info')
        for task,field in [('carne','card'),('solicitud','apply'),('renovacion','renew'),('cambio','renew')]:
            choose(task)
            areas=info.get('areas',{}) if p.is_visible('#fn-zone') else {}
            for area in areas or ['']:
                if area:p.select_option('#fn-zone select',area)
                dest=areas[area].get(field,areas[area]['url']) if area else info[field]
                assert p.locator('.fn-go').get_attribute('href')==dest,(path,task,area)
                assert p.is_visible('.fn-go')
                width('#fn-guide')
        if 'canarias' in path:
            for task,code in [('carne','4072'),('duplicado','4071'),('solicitud','2058'),('renovacion','2061')]:
                choose(task)
                assert p.locator('.fn-go').get_attribute('href').endswith('/'+code)
            save('2030-01-03')
    visit('/titulo-familia-numerosa-pais-vasco/#fn-renovacion')
    p.select_option('#fn-zone select','Gipuzkoa')
    for day,expected in [('2024-05-31','29 de febrero de 2024'),('2025-05-31','28 de febrero de 2025'),('2025-01-31','31 de octubre de 2024'),('2032-05-31','29 de febrero de 2032')]:
        p.fill('#fn-expiry',day)
        assert expected in p.inner_text('#fn-window')
        if day.startswith('202'):assert 'caducado' in p.inner_text('#fn-window')
    p.click('#fn-use')
    assert p.input_value('#fn-remind')=='2032-02-29'
    save('2032-02-29')
    p.evaluate('window.print=()=>{}')
    p.click('#fn-print')
    p.emulate_media(media='print')
    assert p.is_visible('#fn-sheet') and not p.is_visible('main')
    assert '1510' in p.inner_text('#fn-sheet')
    p.emulate_media(media='screen')
    p.evaluate("window.dispatchEvent(new Event('afterprint'))")
    visit('/mi-panel/#fn-panel')
    assert p.locator('#fn-panel p').count()==2
    assert p.locator('#pbDatesList .pbr-item').count()==2
    p.locator('#pbDatesList [aria-haspopup=dialog]').first.click()
    with p.expect_download() as downloaded:
        p.get_by_role('button',name='Descargar .ics').click()
    ics=downloaded.value.path().read_text()
    assert '20300103' in ics and 'undefined' not in ics and 'Canarias' not in ics
    p.keyboard.press('Escape')
    for size in [320,390,1280]:
        p.set_viewport_size({'width':size,'height':820})
        width('#fn-panel')
    p.locator('#fn-panel p a').last.click()
    p.wait_for_selector('#fn-guide')
    assert p.input_value('#fn-zone select')=='Gipuzkoa'
    p.click('#fn-remove')
    visit('/mi-panel/#fn-panel')
    assert p.locator('#fn-panel p').count()==1
    p.on('dialog',lambda dialog:dialog.accept())
    p.click('#pbClearPlan')
    assert not p.locator('#fn-panel p a').count()
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    visit('/titulo-familia-numerosa-canarias/#fn-carne')
    p.fill('#fn-remind','2030-03-02')
    p.click('#fn-content form button:first-child')
    assert 'No se pudo guardar' in p.inner_text('#fn-content [role=status]')
    assert p.locator('.fn-go').get_attribute('href').endswith('/4072')
    assert not errors,errors
    print('OK',base)
