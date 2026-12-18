import os
from playwright.sync_api import sync_playwright

base = os.getenv('QA_BASE', 'http://localhost:8123')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 375, 'height': 820}, permissions=['clipboard-read','clipboard-write'], ignore_https_errors=True)
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base+'/registro-civil-bebe/')
    for button in page.locator('.papeles button').all():
        button.click()
        assert page.inner_text('.respuesta h3') == button.inner_text()
    page.click('.papeles button:nth-child(2)')
    assert 'pendiente de comprobar' in page.inner_text('.respuesta')
    page.evaluate('window.print=()=>{}')
    page.click('#imprimeSalida')
    page.emulate_media(media='print')
    assert page.is_visible('#hojaSalida') and not page.is_visible('main')
    page.emulate_media(media='screen')
    page.goto(base+'/documentos-tramites-bebe/?tramite=registro')
    page.check('#docsResult input[value="0"]')
    for key in ['registro','ss','tsi']:
        page.check('.choices input[value="'+key+'"]')
    dni = '#papers input[value="dni-progenitor"]'
    assert page.locator(dni).count() == 1
    page.check(dni)
    page.select_option('#tramiteDocs','ss')
    page.click('#carpetaIndividual summary')
    individual = '#carpetaIndividual input[value="dni-progenitor"]'
    assert page.is_checked(individual)
    page.uncheck(individual)
    assert not page.is_checked(dni)
    page.reload()
    assert not page.is_checked(dni) and page.is_checked('#docsResult input[value="0"]')
    page.goto(base+'/mi-panel/#carpetaPanel')
    page.click('#carpetaPanel summary')
    page.click('[data-copy="dni-progenitor"]')
    assert 'DNI' in page.evaluate('navigator.clipboard.readText()')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('OK',base)
