"""Tras compilar, servir dist en 127.0.0.1:8012 y ejecutar con Playwright."""
from shutil import which
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8012/"
PANEL = BASE + "mi-panel/"
def check_width(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url


def check_directories(panel):
    panel.goto(PANEL)
    panel.select_option("#pbPanelRegion", "islas-baleares")
    directory = panel.context.new_page()
    for path in ("tramites-bebe", "guias-familias", "ayudas-nacimiento"):
        directory.goto(BASE + path + "/")
        selector = directory.locator("#pb-territory-select")
        expect(selector).to_have_value("/comunidades/islas-baleares/")
        expect(directory.locator("#pb-territory-go")).to_be_enabled()
        selector.select_option("/comunidades/galicia/")
        expect(panel.locator("#pbPanelRegion")).to_have_value("galicia")
        directory.reload()
        expect(selector).to_have_value("/comunidades/galicia/")
        panel.select_option("#pbPanelRegion", "islas-baleares")
        expect(selector).to_have_value("/comunidades/islas-baleares/")
        check_width(directory)
    directory.close()
    panel.once("dialog", lambda dialog: dialog.accept())
    panel.click("#pbClearPlan")
    panel.goto(BASE + "tramites-bebe/")
    expect(panel.locator("#pb-territory-select")).to_have_value("")
    expect(panel.locator("#pb-territory-go")).to_be_disabled()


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
        for test in (check_directories,):
            test(page)
            assert not errors, errors
            print(f"OK {width}px {test.__name__}", flush=True)
        context.close()
    browser.close()
