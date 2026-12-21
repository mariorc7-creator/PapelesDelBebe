"""Tras compilar, servir dist en 127.0.0.1:8012 y ejecutar con Playwright."""
from shutil import which
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8012/"
PANEL = BASE + "mi-panel/"
QUIZ = BASE + "checklist/"
PLAN = QUIZ + "completada/"
ANSWERS = "tramitesFacilesRespuestas"
PROGRESS = "papelesbebe_que_me_falta_v1"
REGION = "pb-home-region-v1"


def check_width(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url


def check_regions(page):
    page.goto(BASE)
    home = page.locator("#pbHomeRegion")
    panel = page.context.new_page()
    panel.goto(PANEL)
    ids = home.locator("option").evaluate_all("options => options.map(o=>o.value).filter(Boolean)")
    assert len(set(ids)) == 19
    for slug in ids:
        home.select_option(slug)
        expect(panel.locator("#pbPanelRegion")).to_have_value(slug)
        expect(home.locator("option:checked")).to_have_text(panel.locator("#pbPanelRegion option:checked").inner_text())
        assert page.evaluate("PBPlan.answers().comunidad !== ''")
        assert page.evaluate("PBPlan.regionName(PBPlan.answers().comunidad) === PBPlan.answers().comunidad")
        assert page.get_attribute("#pbHomeRegionGo", "href") == f"/comunidades/{slug}/"
        check_width(panel)
    panel.select_option("#pbPanelRegion", "islas-baleares")
    expect(home).to_have_value("islas-baleares")
    panel.goto(QUIZ)
    expect(panel.locator("#comunidadActual")).to_have_text("Islas Baleares")
    panel.fill("#fechaNacimiento", "2026-03-10")
    home.select_option("comunidad-valenciana")
    expect(panel.locator("#comunidadActual")).to_have_text("Comunidad Valenciana")
    expect(panel.locator("#fechaNacimiento")).to_have_value("2026-03-10")
    panel.click("#cambiarComunidad")
    expect(panel.locator("#comunidad")).to_have_value("Comunidad Valenciana")
    panel.close()
    home.select_option("")


def check_journey(page):
    page.goto(PANEL)
    expect(page.locator("#pbPanelRegion")).to_have_value("")
    expect(page.locator("#progressText")).to_contain_text("0 de 7")
    # El cuestionario tiene su propia ruta y reanuda el paso guardado.
    page.goto(QUIZ)
    expect(page).to_have_url(QUIZ)
    advance = page.locator("#cuestionario button").last
    page.select_option("#comunidad", label="Galicia")
    advance.click()
    page.fill("#fechaNacimiento", "2026-03-10")
    advance.click()
    page.click(".plan-exit")
    expect(page.locator("#pbPanelRegion")).to_have_value("galicia")
    page.click("#pbFamily > summary")
    expect(page.locator('#pbFamilyForm [name=fecha]')).to_have_value("2026-03-10")
    expect(page.locator('#pbFamilyForm [name=situacionLaboral]')).to_have_value("")
    page.goto(BASE)
    expect(page.locator("#pbHomeContinue")).to_contain_text("Paso 3 de 6")
    page.click("#pbHomeContinue")
    expect(page.locator(".progreso")).to_contain_text("3 DE 6")
    page.click(".plan-exit")
    page.check("#panel-step-registro")
    page.goto(QUIZ)
    expect(page.locator(".progreso")).to_contain_text("3 DE 6")
    for _ in range(4):
        page.locator("#cuestionario label").first.click()
        advance.click()
    expect(page).to_have_url(PLAN)
    expect(page.locator('#tramite-registro-civil input.checkTramite')).to_be_checked()
    expect(page.locator("#textoProgreso")).to_contain_text("1 de 9")
    # El cambio de URL puede adelantarse al montaje de las tarjetas.
    check_width(page)
    page.check("#tramite-ayuda-nacimiento-multiple .checkTramite")
    page.reload()
    expect(page.locator("#textoProgreso")).to_contain_text("2 de 9")
    expect(page.locator("#tramite-pago-unico-especial .checkTramite")).not_to_be_checked()
    page.click(".plan-panel-link")
    expect(page.locator("#progressText")).to_contain_text("1 de 7")
    expect(page.locator("label[for=panel-step-ayudas]")).to_contain_text("parcial")
    assert page.evaluate("PBPlan.nextStep(PBPlan.answers())") == 7
    page.check("#panel-step-seguridad-social")
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "/tarjeta-sanitaria-bebe-galicia/?desde=panel")
    page.select_option("#pbPanelRegion", "cataluna")
    expect(page.locator("#pbNextAction")).to_have_attribute("href", "/tarjeta-sanitaria-bebe-cataluna/?desde=panel")
    page.goto(QUIZ)
    expect(page).to_have_url(PLAN)
    expect(page.locator("#tramite-tsi-cataluna")).to_be_visible()
    expect(page.locator(".resultado-cabecera")).to_contain_text("Cataluña")
    expect(page.locator("#textoProgreso")).to_contain_text("3 de 9")
    page.check("#tramite-pago-unico-especial .checkTramite")
    page.check("#tramite-ayuda-cataluna .checkTramite")
    page.click(".plan-panel-link")
    expect(page.locator("#panel-step-ayudas")).to_be_checked()
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.click("#pbClearPlan")
    page.reload()
    expect(page.locator("#progressText")).to_contain_text("3 de 7")
    # El borrado global incluye el perfil. Para reiniciar solo las marcas,
    # usa los controles individuales y comprueba que se conservan las respuestas.
    for key in ("registro", "seguridad-social", "ayudas"):
        page.uncheck("#panel-step-" + key)
    expect(page.locator("#progressText")).to_contain_text("0 de 7")
    page.goto(BASE)
    expect(page.locator("#pbHomeContinue")).to_have_attribute("href", "/checklist/completada/")
    page.click("#pbHomeContinue")
    expect(page).to_have_url(PLAN)
    expect(page.locator("#textoProgreso")).to_contain_text("0 de 9")
    page.click(".plan-panel-link")
    page.select_option("#pbPanelRegion", "")
    page.reload()
    expect(page.locator("#pbPanelRegion")).to_have_value("")
    page.goto(QUIZ)
    page.select_option("#comunidad", label="Ceuta")
    advance.click()
    expect(page).to_have_url(PLAN)
    expect(page.locator(".resultado-cabecera")).to_contain_text("Ceuta")
    page.click(".plan-panel-link")
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#pbClearPlan")
    page.reload()
    expect(page.locator("#pbPanelRegion")).to_have_value("")
    expect(page.locator("#pbClearPlan")).to_be_hidden()
    for key in (ANSWERS, REGION, PROGRESS):
        assert page.evaluate("key=>localStorage.getItem(key)", key) is None


def check_migration(page):
    page.goto(BASE)
    page.evaluate("""() => {
        localStorage.setItem('tramitesFacilesRespuestas', JSON.stringify({
          comunidad:'Galicia', fechaNacimiento:'2026-03-10', situacionLaboral:'asalariado',
          monoparental:false, nacimientoMultiple:true, discapacidadProgenitor:false
        }));
        localStorage.setItem('tramitesFacilesCompletados', JSON.stringify(['registro-civil','ayuda-nacimiento-multiple']));
    }""")
    page.goto(PANEL)
    expect(page.locator("#pbPanelRegion")).to_have_value("galicia")
    expect(page.locator("#progressText")).to_contain_text("1 de 7")
    page.goto(QUIZ)
    expect(page.locator("#textoProgreso")).to_contain_text("2 de 8")
    page.goto(QUIZ + "?comunidad=Illes%20Balears")
    expect(page).to_have_url(PLAN)
    expect(page.locator(".resultado-cabecera")).to_contain_text("Islas Baleares")
    page.goto(BASE)
    expect(page.locator("#pbHomeRegion")).to_have_value("islas-baleares")
    page.evaluate("() => localStorage.clear()")


def check_edit(page):
    page.goto(QUIZ + "?comunidad=Galicia")
    page.fill("#fechaNacimiento", "2026-03-10")
    advance = page.locator("#cuestionario button").last
    advance.click()
    page.locator("#cuestionario label").first.click()
    advance.click()
    for _ in range(3):
        page.locator("#cuestionario label").last.click()
        advance.click()
    page.check("#tramite-ayudas-autonomicas .checkTramite")
    page.get_by_role("button", name="Modificar mis respuestas").click()
    for _ in range(4):
        advance.click()
    page.locator("#cuestionario label").first.click()
    advance.click()
    advance.click()
    expect(page.locator("#tramite-ayuda-nacimiento-multiple .checkTramite")).not_to_be_checked()
    expect(page.locator("#tramite-ayudas-autonomicas .checkTramite")).to_be_checked()
    page.click(".plan-panel-link")
    expect(page.locator("label[for=panel-step-ayudas]")).to_contain_text("parcial")
    page.evaluate("() => localStorage.clear()")


def check_blocked(page):
    page.add_init_script("Storage.prototype.setItem = () => { throw new Error('blocked'); }")
    page.goto(PANEL)
    page.select_option("#pbPanelRegion", "aragon")
    expect(page.locator("#pbRegionError")).to_be_visible()
    page.goto(QUIZ)
    advance = page.locator("#cuestionario button").last
    page.select_option("#comunidad", label="Galicia")
    advance.click()
    expect(page.locator("#planSaveError")).to_be_visible()
    page.fill("#fechaNacimiento", "2026-03-10")
    advance.click()
    for _ in range(4):
        page.locator("#cuestionario label").first.click()
        advance.click()
    expect(page.locator("#textoProgreso")).to_contain_text("0 de 9")
    expect(page).to_have_url(QUIZ)
    page.click("#tramite-registro-civil .checkTramite")
    expect(page.locator("#tramite-registro-civil .checkTramite")).not_to_be_checked()
    expect(page.locator("#planSaveError")).to_contain_text("No se ha guardado la marca")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    for width in (320, 1280):
        context = browser.new_context(locale="es-ES", timezone_id="Europe/Madrid", viewport={"width": width, "height": 800})
        context.set_default_timeout(5000)
        context.route("**/*", lambda route: route.continue_() if urlparse(route.request.url).netloc == "127.0.0.1:8012" else route.abort())
        errors = []
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        page.goto(BASE)
        page.get_by_role("button", name="Rechazar", exact=True).click()
        for test in (check_regions, check_journey, check_migration, check_edit, check_blocked):
            test(page)
            assert not errors, errors
            print(f"OK {width}px {test.__name__}", flush=True)
        context.close()
    browser.close()
