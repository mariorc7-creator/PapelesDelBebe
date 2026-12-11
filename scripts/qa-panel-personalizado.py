"""Tras compilar, servir dist en 127.0.0.1:8012 y ejecutar con Playwright."""
from pathlib import Path
from shutil import which
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8012/"
PANEL = BASE + "mi-panel/"
DOCS = BASE + "documentos-tramites-bebe/"
ROOT = Path(__file__).resolve().parents[1] / "dist"


def fits(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_recommendations(page):
    page.clock.set_fixed_time("2026-12-10T23:15:00Z")
    page.goto(PANEL)
    page.get_by_role("button", name="Rechazar", exact=True).click()
    expect(page.locator("#nextTitle")).to_contain_text("Inscripción")
    page.evaluate("""() => {
      localStorage.setItem(PBPlan.answersKey, JSON.stringify({
        comunidad:'Galicia',fechaNacimiento:'2026-12-06',situacionLaboral:'autonomo',
        nacimientoMultiple:true,monoparental:true,discapacidadProgenitor:true
      }));
      localStorage.setItem(PBPlan.progressKey,JSON.stringify({registro:true}));
      localStorage.setItem(PBDocuments.key,JSON.stringify({ss:['1']}));
    }""")
    page.reload()
    expect(page.locator("#pbFamilySummary")).to_contain_text("Galicia · Hace 5 días")
    expect(page.locator("#status-registro")).to_have_value("revisado")
    expect(page.locator("#nextTitle")).to_contain_text("Seguridad Social")
    assert urlparse(page.get_attribute("#nextAction", "href")).hostname == "sede.seg-social.gob.es"
    for phrase in ("Autónomos", "parto múltiple", "monoparentales", "discapacidad"):
        expect(page.locator("#suggestedLinks")).to_contain_text(phrase)
    page.check("#preferWithoutId")
    page.reload()
    expect(page.locator("#nextAction")).to_have_attribute("href", "/alta-bebe-seguridad-social/#sin-clave")
    page.uncheck("#preferWithoutId")
    fits(page)


def check_docs(page):
    expect(page.locator("#docsCount")).to_have_text("1 de 3")
    page.click("#stepDocs summary")
    page.locator("#docsChoices input").first.check()
    expect(page.locator("#docsCount")).to_have_text("2 de 3")
    other = page.context.new_page()
    other.goto(DOCS)
    other.select_option("#tramiteDocs", "ss")
    expect(other.locator("#docsResult input:checked")).to_have_count(2)
    other.locator("#docsResult input").last.check()
    expect(page.locator("#docsCount")).to_have_text("3 de 3")
    other.goto(DOCS + "?tramite=ayudas")
    expect(other.locator("#tramiteDocs")).to_have_value("ayudas")
    other.close()
    expect(page.locator("#status-seguridad-social")).to_have_value("pendiente")
    fits(page)


def check_status(page):
    page.select_option("#currentStatus", "espera")
    page.reload()
    expect(page.locator("#waitingList")).to_contain_text("Esperando respuesta")
    expect(page.locator("#nextTitle")).to_contain_text("Permiso")
    expect(page.locator("#docsChoices")).to_contain_text("situación de actividad")
    expect(page.locator("#progressText")).to_contain_text("1 de 7")
    page.click("#waitingList button")
    expect(page.locator("#nextLabel")).to_have_text("Seguimiento")
    expect(page.locator("#nextMarkReviewed")).to_be_hidden()
    expect(page.locator("#nextDescription")).to_contain_text("antes de volver a solicitarlo")
    expect(page.locator("#nextAction")).to_have_attribute("href", "/alta-bebe-seguridad-social/#consultar-beneficiarios")
    page.select_option("#currentStatus", "finalizado")
    expect(page.locator("#nextAction")).to_have_attribute("href", "/tarjeta-sanitaria-bebe-galicia/?ruta=1")
    page.click("#nextMarkReviewed")
    page.select_option("#currentStatus", "tramite")
    expect(page.locator("#nextTitle")).to_have_text("Ayudas por nacimiento")
    page.select_option("#currentStatus", "no-aplica")
    page.check("#panel-step-padron")
    page.check("#panel-step-deduccion")
    expect(page.locator("#nextTitle")).to_contain_text("Permiso")
    expect(page.locator("#nextLabel")).to_have_text("Seguimiento")
    expect(page.locator("#pbFinish")).to_be_hidden()
    expect(page.locator("#progressText")).to_contain_text("6 de 7")
    page.emulate_media(media="print")
    expect(page.locator("#pbPrintList")).to_be_visible()
    for phrase in ("No me corresponde", "En trámite", "Finalizado", "Revisado"):
        expect(page.locator("#pbPrintList")).to_contain_text(phrase)
    expect(page.locator("#stepCard")).to_be_hidden()
    page.emulate_media(media="screen")
    page.select_option("#currentStatus", "finalizado")
    expect(page.locator("#pbFinish")).to_be_visible()
    expect(page.locator("#stepCard")).to_be_hidden()
    expect(page.locator("#pbReminderChoice")).to_be_hidden()
    page.reload()
    expect(page.locator("#status-prestacion")).to_have_value("finalizado")
    page.goto(BASE + "incluir-bebe-beneficiario-seguridad-social/?ruta=1")
    page.locator('[data-pb-toggle-progress="seguridad-social"]:visible').first.click()
    page.goto(PANEL)
    expect(page.locator("#status-seguridad-social")).to_have_value("pendiente")
    expect(page.locator("#status-prestacion")).to_have_value("finalizado")
    page.check("#panel-step-seguridad-social")
    expect(page.locator("#status-seguridad-social")).to_have_value("revisado")
    fits(page)


def check_resources(page):
    links = set(page.evaluate("""() => [
      ...Object.values(PBGuidance.problems).flat(), ...Object.values(PBGuidance.followUp),
      ...Object.values(PBGuidance.alternatives), ...PBGuidance.suggestions(PBPlan.answers(),{},'deduccion')
    ].map(entry => entry[1])"""))
    for link in links:
        url = urlparse(link)
        path = ROOT / url.path.strip("/") / "index.html"
        assert path.is_file(), link
        if url.fragment:
            assert f'id="{url.fragment}"' in path.read_text(), link
    for row in page.locator("#allTasks .panel-item").all():
        row.locator("button").click()
        expect(page.locator("#nextTitle")).to_have_text(row.locator("label").inner_text())
        expect(page.locator("#docsChoices input").first).to_be_visible()
        page.click("#stepHelp summary")
        expect(page.locator("#issueLinks")).to_contain_text("No tengo certificado")
        expect(page.locator("#issueLinks")).to_contain_text("No he recibido respuesta")
        fits(page)
        page.click("#backToNext")
        expect(page.locator("#pbFinish")).to_be_visible()


def check_reset(page):
    page.on("dialog", lambda dialog: dialog.accept())
    page.click("#resetProgress")
    expect(page.locator("#progressText")).to_contain_text("0 de 7")
    page.check("#panel-step-registro")
    expect(page.locator("#docsCount")).to_have_text("3 de 3")
    page.check("#preferWithoutId")
    page.click("#pbClearPlan")
    page.reload()
    assert page.evaluate("""() => [PBPlan.answersKey,PBPlan.progressKey,PBPlan.regionKey,PBDocuments.key]
                           .every(key => localStorage.getItem(key) === null)""")
    expect(page.locator("#preferWithoutId")).not_to_be_checked()
    page.evaluate("() => {Storage.prototype.setItem = () => {throw Error()}}")
    page.click("#stepDocs summary")
    page.locator("#docsChoices input").first.click()
    expect(page.locator("#docsCount")).to_have_text("0 de 3")
    expect(page.locator("#saveError")).to_be_visible()
    page.select_option("#currentStatus", "espera")
    expect(page.locator("#currentStatus")).to_have_value("pendiente")
    expect(page.locator("#saveError")).to_be_visible()
    fits(page)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    for width in (320, 1280):
        context = browser.new_context(locale="es-ES", timezone_id="Europe/Madrid", viewport={"width": width, "height": 800})
        context.set_default_timeout(5500)
        context.route("**/*", lambda route: route.continue_() if urlparse(route.request.url).netloc == "127.0.0.1:8012" else route.abort())
        errors = []
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        for test in (check_recommendations, check_docs, check_status, check_resources, check_reset):
            test(page)
            assert not errors, errors
            print(f"OK {width}px {test.__name__}", flush=True)
        context.close()
    browser.close()
