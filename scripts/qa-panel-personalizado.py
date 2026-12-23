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
    expect(page.locator("#pbNextTitle")).to_contain_text("Inscripción")
    page.evaluate("""() => {
      localStorage.setItem(PBPlan.answersKey, JSON.stringify({
        comunidad:'Galicia',fechaNacimiento:'2026-12-06',situacionLaboral:'autonomo',
        nacimientoMultiple:true,monoparental:true,discapacidadProgenitor:true
      }));
      localStorage.setItem(PBPlan.progressKey,JSON.stringify({registro:true,canal:'sin-certificado'}));
      localStorage.setItem(PBDocuments.key,JSON.stringify({ss:['1']}));
    }""")
    page.reload()
    expect(page.locator("#pbFamilySummary")).to_contain_text("Galicia · Hace 5 días")
    expect(page.locator("#status-registro")).to_have_value("revisado")
    expect(page.locator("#pbNextTitle")).to_contain_text("Seguridad Social")
    page.click("#pbFamily > summary")
    expect(page.locator("#pbFamilyForm [name=familia]")).to_have_value("monoparental")
    expect(page.locator("#pbFamilyForm [name=situacionLaboral]")).to_have_value("autonomo")
    expect(page.locator("#pbFamilyForm [name=fecha]")).to_have_value("2026-12-06")
    suggestions = page.evaluate("PBGuidance.suggestions(PBPlan.answers(), {}, 'seguridad-social')")
    for phrase in ("Autónomos", "parto múltiple", "monoparentales", "discapacidad"):
        assert any(phrase in title for title, _ in suggestions), phrase
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "/alta-bebe-seguridad-social/?desde=panel")
    page.click("#pbNextAction")
    assert urlparse(page.get_attribute(".pb-guide-links .pb-primary-action", "href")).hostname == "sede.seg-social.gob.es"
    page.click('a[href="#sin-clave"]')
    expect(page.locator("#sin-clave")).to_be_in_viewport()
    page.reload()
    expect(page.locator("#sin-clave")).to_be_in_viewport()
    expect(page.locator('[aria-labelledby="sin-clave"] a[href^="https://pssc.seg-social.es/"]')).to_be_visible()
    page.click('a[href="#consultar-beneficiarios"]')
    expect(page.locator("#consultar-beneficiarios")).to_be_in_viewport()
    expect(page.get_by_role("link", name="Consultar mi solicitud en el INSS")).to_have_attribute(
        "href", "https://prestaciones.seg-social.es/servicio/consulta.html")
    fits(page)


def open_docs(page):
    page.click("#preparar-tramite > summary")
    page.get_by_text("Qué documentos necesitas", exact=True).click()
    return page.locator(".pb-prepare-body input[type=checkbox]")


def check_docs(page):
    boxes = open_docs(page)
    expect(boxes).to_have_count(3)
    expect(page.locator(".pb-prepare-body input:checked")).to_have_count(1)
    boxes.first.check()
    expect(page.locator(".pb-prepare-body input:checked")).to_have_count(2)
    page.click('#preparar-tramite a[href*="seguimiento-"]')
    page.click('#panel-nav a[href="#carpetaPanel"]')
    summary = page.locator('#carpetaPanel a[href$="?tramite=ss"]')
    expect(summary).to_contain_text("1 por preparar")
    other = page.context.new_page()
    other.goto(DOCS)
    other.select_option("#tramiteDocs", "ss")
    expect(other.locator("#docsResult input:checked")).to_have_count(2)
    other.locator("#docsResult input").last.check()
    expect(other.locator("#docsResult [role=status]")).to_contain_text("3 de 3")
    expect(summary).to_contain_text("Lista completa")
    other.goto(DOCS + "?tramite=ayudas")
    expect(other.locator("#tramiteDocs")).to_have_value("ayudas")
    other.close()
    page.click('#panel-nav a[href="#moreSteps"]')
    expect(page.locator("#status-seguridad-social")).to_have_value("pendiente")
    fits(page)


def check_status(page):
    page.select_option("#status-seguridad-social", "espera")
    page.reload()
    expect(page.locator("#status-seguridad-social option:checked")).to_have_text("Esperando respuesta")
    expect(page.locator("#pbWaiting")).to_contain_text("1 en curso")
    expect(page.locator("#pbNextTitle")).to_contain_text("Permiso")
    expect(page.locator("#progressText")).to_contain_text("1 de 7")
    page.click("#pbNextAction")
    open_docs(page)
    expect(page.locator(".pb-prepare-body")).to_contain_text("situación de actividad")
    page.click('#preparar-tramite a[href*="seguimiento-"]')
    expect(page.locator("#seguimiento-prestacion")).to_be_focused()
    page.click("#seguimiento-seguridad-social .pb-row-link")
    page.click('a[href="#consultar-beneficiarios"]')
    expect(page.locator("#consultar-beneficiarios")).to_be_in_viewport()
    page.click("#preparar-tramite > summary")
    page.click('#preparar-tramite a[href*="seguimiento-"]')
    expect(page.locator("#status-seguridad-social")).to_have_value("espera")
    page.select_option("#status-seguridad-social", "finalizado")
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "/tarjeta-sanitaria-bebe-galicia/?desde=panel")
    page.check("#panel-step-tarjeta-sanitaria")
    expect(page.locator("#pbNextTitle")).to_contain_text("Permiso")
    page.select_option("#status-prestacion", "tramite")
    expect(page.locator("#pbNextTitle")).to_have_text("Ayudas por nacimiento")
    page.select_option("#status-ayudas", "no-aplica")
    page.check("#panel-step-padron")
    page.check("#panel-step-deduccion")
    expect(page.locator("#pbNextTitle")).to_contain_text("Permiso")
    expect(page.locator("#pbNextLabel")).to_have_text("En seguimiento")
    expect(page.locator("#pbNextHint")).to_contain_text("antes de volver a solicitarlo")
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "/permiso-nacimiento-cuidado-menor/?desde=panel")
    expect(page.locator("#panel-step-prestacion")).not_to_be_checked()
    expect(page.locator("#progressText")).to_contain_text("6 de 7")
    page.emulate_media(media="print")
    expect(page.locator("#pbPrintList")).to_be_visible()
    for phrase in ("No me corresponde", "En trámite", "Finalizado", "Revisado"):
        expect(page.locator("#pbPrintList")).to_contain_text(phrase)
    expect(page.locator(".pb-next-card")).to_be_hidden()
    page.emulate_media(media="screen")
    page.select_option("#status-prestacion", "finalizado")
    expect(page.locator("#pbNextLabel")).to_have_text("Resumen del plan")
    expect(page.locator("#pbNextTitle")).to_have_text("Has revisado los 7 trámites")
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "#mis-ayudas")
    expect(page.locator("#pbWaiting")).to_have_text("· 0 pendientes")
    expect(page.locator("#pbDateDialog")).to_be_hidden()
    page.reload()
    expect(page.locator("#status-prestacion")).to_have_value("finalizado")
    page.goto(BASE + "alta-bebe-seguridad-social/?ruta=1")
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
    guides = {
        "registro": "registro-civil-bebe",
        "seguridad-social": "alta-bebe-seguridad-social",
        "tarjeta-sanitaria": "tarjeta-sanitaria-bebe-galicia",
        "padron": "empadronar-bebe",
        "prestacion": "permiso-nacimiento-cuidado-menor",
        "deduccion": "deduccion-maternidad",
        "ayudas": "comunidades/galicia",
    }
    expect(page.locator("#allTasks .panel-item")).to_have_count(len(guides))
    for key, slug in guides.items():
        row = page.locator("#seguimiento-" + key)
        guide = row.locator(".pb-row-link")
        expect(guide).to_have_accessible_name("Abrir guía de " + row.locator("label").inner_text())
        resources = page.evaluate("""key => ({
            problems: PBGuidance.problems[key],
            alternative: PBGuidance.alternatives[key],
            follow: PBGuidance.followUp[key]
        })""", key)
        for channel in ("alternative", "follow"):
            title, href = resources[channel]
            assert title and href in links
        expect(guide).to_have_attribute("href", f"/{slug}/?desde=panel")
        guide.click()
        expect(page).to_have_url(BASE + slug + "/?desde=panel")
        expect(open_docs(page).first).to_be_visible()
        page.get_by_text("Ayudas y orientación", exact=True).click()
        help_links = page.locator(".pb-prepare-body li a")
        expect(help_links.first).to_be_visible()
        for title, href in resources["problems"]:
            if urlparse(href).path == urlparse(page.url).path:
                # La guía omite enlaces a sí misma, con o sin ancla.
                fragment = urlparse(href).fragment
                target = page.locator("#" + fragment if fragment else "main h1")
                for details in target.locator("xpath=ancestor::details[not(@open)]").all():
                    details.locator(":scope > summary").click()
                expect(target).to_be_visible()
            else:
                expect(help_links.filter(has_text=title)).to_have_attribute("href", href)
        fits(page)
        page.click('#preparar-tramite a[href*="seguimiento-"]')
        expect(row).to_be_focused()
        expect(page.locator("#pbNextTitle")).to_have_text("Has revisado los 7 trámites")


def check_reset(page):
    for status in page.locator("#allTasks select").all():
        status.select_option("pendiente")
    expect(page.locator("#progressText")).to_contain_text("0 de 7")
    page.check("#panel-step-registro")
    assert page.evaluate("JSON.parse(localStorage.getItem(PBPlan.progressKey)).canal") == "sin-certificado"
    page.click("#pbNextAction")
    open_docs(page)
    expect(page.locator(".pb-prepare-body input:checked")).to_have_count(3)
    page.click('#preparar-tramite a[href*="seguimiento-"]')
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#pbClearPlan")
    page.reload()
    assert page.evaluate("""() => [PBPlan.answersKey,PBPlan.progressKey,PBPlan.regionKey,PBDocuments.key]
                           .every(key => localStorage.getItem(key) === null)""")
    page.click("#pbNextAction")
    boxes = open_docs(page)
    page.evaluate("() => {Storage.prototype.setItem = () => {throw Error()}}")
    boxes.first.click()
    expect(page.locator(".pb-prepare-body input:checked")).to_have_count(0)
    expect(page.locator(".pb-prepare-body > [role=status]")).to_contain_text("No se ha podido guardar")
    page.click('#preparar-tramite a[href*="seguimiento-"]')
    page.evaluate("() => {Storage.prototype.setItem = () => {throw Error()}}")
    page.select_option("#status-registro", "espera")
    expect(page.locator("#status-registro")).to_have_value("pendiente")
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
