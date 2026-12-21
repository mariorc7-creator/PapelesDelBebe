"""Tras compilar, servir dist en 127.0.0.1:8012 y ejecutar con Playwright."""
from shutil import which

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8012/"
SEARCHES = {
    "quiero empadronar a mi bebé": "/empadronar-bebe/",
    "baja por paternidad": "/permiso-nacimiento-cuidado-menor/",
    "inscribir a mi bebé": "/registro-civil-bebe/",
    "tarjeta sanitaria Madrid": "/tarjeta-sanitaria-bebe-madrid/",
    "cartilla sanitaria": "/tarjeta-sanitaria-bebe/",
}


def check_search(page):
    for path in ["tramites-bebe/", "guias-familias/"]:
        page.goto(BASE + path)
        for query, href in SEARCHES.items():
            page.fill("#pbFindInput", query)
            first = page.locator("#pbFindResults a").first
            assert first.get_attribute("href") == href, query
            page.press("#pbFindInput", "Enter")
            assert first.evaluate("el => el === document.activeElement")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_panel(page):
    page.goto(BASE + "mi-panel/")
    page.check("#panel-step-registro")
    page.reload()
    assert page.inner_text("#progressText").startswith("1 de 7")
    assert page.is_checked("#panel-step-registro")
    assert "Seguridad Social" in page.inner_text("#pbNextTitle")
    page.evaluate("() => {Storage.prototype.setItem = () => {throw Error()}}")
    page.click("#panel-step-seguridad-social")
    assert not page.is_checked("#panel-step-seguridad-social")
    assert page.input_value("#status-seguridad-social") == "pendiente"
    assert page.is_visible("#saveError")
    assert page.inner_text("#progressText").startswith("1 de 7")


def check_steps(page):
    page.clock.set_fixed_time("2026-12-10T23:15:00Z")
    page.goto(BASE + "checklist/")
    advance = page.locator("#cuestionario button").last
    advance.click()
    assert page.is_visible("#error")
    page.select_option("#comunidad", label="Galicia")
    assert not page.is_visible("#error")
    advance.click()
    assert page.get_attribute("#fechaNacimiento", "max") == "2026-12-11"
    page.fill("#fechaNacimiento", "2026-12-12")
    advance.click()
    assert "futura" in page.inner_text("#error")
    page.fill("#fechaNacimiento", "2026-12-11")
    advance.click()
    for _ in range(4):
        advance.click()
        assert page.is_visible("#error")
        page.locator("#cuestionario label").first.click()
        assert not page.is_visible("#error")
        advance.click()
    page.wait_for_url(BASE + "checklist/completada/")
    page.get_by_text("Galicia · Bebé nacido el 11/12/2026").first.wait_for()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    for width in [320, 1280]:
        page = browser.new_page(timezone_id="Europe/Madrid", viewport={"width": width, "height": 800})
        page.set_default_timeout(5000)
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        check_search(page)
        check_panel(page)
        check_steps(page)
        page.close()
        print(f"OK {width}px")
    browser.close()
