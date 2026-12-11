"""Prueba la portada compilada con Playwright y dist servido en 127.0.0.1:8012."""
from shutil import which

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8012/"
ROUTES = {
    "espera": "antes-del-parto/#preparacion-embarazo",
    "nacimiento": "tramites-bebe/#pasos-tramites",
    "seguimiento": "mi-panel/",
}
SIZES = [(320, 568), (360, 640), (375, 667), (390, 844), (768, 1024),
         (820, 1180), (1024, 768), (1280, 720), (1366, 768), (1920, 1080)]


def check_first_screen(page):
    page.goto(BASE)
    expect(page.locator("main h1")).to_have_count(1)
    expect(page.locator("#pb-consent-banner")).to_be_visible()
    expect(page.locator("[data-home-stage]")).to_have_count(3)
    for width, height in SIZES:
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert page.evaluate("""() => {
            const root = document.documentElement;
            return root.scrollWidth <= root.clientWidth + 1;
        }"""), width
        for stage in ROUTES:
            # Una caja visible en el DOM aún puede estar tapada por el aviso de cookies.
            target = page.locator(f'[data-home-stage="{stage}"]')
            assert target.evaluate("""link => {
                const rect = link.getBoundingClientRect();
                const banner = document.getElementById('pb-consent-banner').getBoundingClientRect();
                return rect.height >= 44 && rect.top >= 0 && rect.bottom <= banner.top &&
                    link.contains(document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2));
            }"""), (width, stage)
        for choice in ["#pb-reject-analytics", "#pb-accept-analytics"]:
            expect(page.locator(choice)).to_be_in_viewport(ratio=1)
    print("OK primera visita en 10 tamaños de pantalla", flush=True)


def check_navigation(page):
    page.set_viewport_size(dict(width=375, height=740))
    page.get_by_role("button", name="Rechazar", exact=True).click()
    for stage, url in ROUTES.items():
        page.goto(BASE)
        link = page.locator(f'[data-home-stage="{stage}"]')
        link.focus()
        page.keyboard.press("Enter")
        expect(page).to_have_url(BASE + url)
        if "#" in url:
            expect(page.locator("#" + url.split("#")[1])).to_be_in_viewport()
    expect(page.locator("#pbPanelRegion")).to_be_visible()
    print("OK destinos y teclado", flush=True)


def check_resume(page):
    # Dejar la portada abierta para comprobar cambios en otra pestaña.
    page.goto(BASE)
    resume = page.locator("#pbHomeContinue")
    page.select_option("#pbHomeRegion", "galicia")
    expect(resume).to_have_attribute("href", "/mi-panel/")
    form = page.context.new_page()
    form.goto(BASE + "checklist/")
    expect(form.locator("#comunidadActual")).to_have_text("Galicia")
    form.fill("#fechaNacimiento", "2026-03-10")
    form.locator("#cuestionario button").last.click()
    expect(resume).to_contain_text("Paso 3 de 6")
    form.close()
    page.reload()
    resume.click()
    expect(page.locator(".progreso")).to_contain_text("3 DE 6")
    for _ in range(4):
        page.locator("#cuestionario label").last.click()
        page.locator("#cuestionario button").last.click()
    expect(page).to_have_url(BASE + "checklist/completada/")
    page.goto(BASE)
    expect(resume).to_contain_text("Ver mi plan personalizado")
    assert "10/03/2026" not in page.inner_text("main")
    resume.click()
    expect(page).to_have_url(BASE + "checklist/completada/")
    expect(page.locator(".resultado-cabecera")).to_contain_text("Galicia")
    page.goto(BASE + "mi-panel/")
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#pbClearPlan")
    page.goto(BASE)
    expect(resume).to_have_attribute("href", "/mi-panel/")
    print("OK reanudación, plan y borrado", flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    context = browser.new_context(locale="es-ES", timezone_id="Europe/Madrid")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.set_default_timeout(5000)
    errors = []
    context.on("weberror", lambda error: errors.append(str(error.error)))
    page = context.new_page()
    check_first_screen(page)
    check_navigation(page)
    check_resume(page)
    assert not errors, errors
    browser.close()
