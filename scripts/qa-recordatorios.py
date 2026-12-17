"""Tras compilar, servir dist en 127.0.0.1:8012 y ejecutar con Playwright."""
from datetime import date, timedelta
from shutil import which
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8012/"
PANEL = BASE + "mi-panel/"
CLOCK = "2027-03-10T12:00:00Z"
LIST = "#pbDatesList"
DIALOG = "#pbDateDialog"


def width_ok(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url
    assert page.locator(DIALOG + "[open]").evaluate_all(
        "ds => ds.every(d => d.scrollWidth <= d.clientWidth && d.offsetWidth <= innerWidth)"
    )


def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem(PBPlan.progressKey) || '{}')")


def seed(page, data):
    page.evaluate("s => localStorage.setItem(PBPlan.progressKey, JSON.stringify(s))", data)
    page.goto(PANEL)
    page.reload()


def save(page, value):
    form = page.locator(".pbr-editor:visible")
    form.locator("input").fill(value)
    form.locator("button[type=submit]").click()


def from_guide(page, key, value):
    row = "#seguimiento-" + key
    page.locator(row + " .pb-row-link").click()
    page.click("#preparar-tramite > summary")
    page.get_by_text("Guardar un recordatorio", exact=True).click()
    save(page, value)
    expect(page.locator(".pbr-feedback")).to_contain_text("Fecha guardada")
    expect(page.locator(".pbr-exports")).to_be_visible()
    if key == "registro":
        page.locator(".pb-prepare-body details").first.locator("summary").click()
        page.locator(".pb-prepare-body input[type=checkbox]").first.check()
    width_ok(page)
    page.locator('#preparar-tramite a[href*="seguimiento-"]').click()
    expect(page.locator(row)).to_be_focused()
    expect(page.locator("#progressText")).to_have_text("0 de 7 pasos revisados")


def dates(page):
    return page.locator(LIST + " time").evaluate_all("items => items.map(e => e.dateTime)")


def export(page, value):
    before = state(page)
    page.click(LIST + " .pbr-primary")
    width_ok(page)
    start = date.fromisoformat(value)
    end = start + timedelta(days=1)
    first, last = start.strftime("%Y%m%d"), end.strftime("%Y%m%d")
    # Interceptar la apertura. Las pruebas no envían fechas ni crean eventos reales.
    page.evaluate("() => {window.open = (...args) => {window.googleCall = args}}")
    page.get_by_text("Abrir en Google Calendar", exact=True).click()
    url, target, options = page.evaluate("window.googleCall")
    assert urlparse(url).hostname == "calendar.google.com"
    assert target == "_blank" and "noreferrer" in options
    params = parse_qs(urlparse(url).query)
    assert params["dates"] == [first + "/" + last]
    assert params["text"] == ["Revisar trámite familiar"]
    with page.expect_download() as downloaded:
        page.get_by_text("Descargar .ics", exact=True).click()
    raw = downloaded.value.path().read_bytes()
    assert raw.endswith(b"END:VCALENDAR\r\n")
    assert all(len(line) <= 75 and b"\n" not in line for line in raw.split(b"\r\n"))
    lines = raw.decode().splitlines()
    assert lines.count("BEGIN:VEVENT") == lines.count("END:VEVENT") == 1
    assert "DTSTART;VALUE=DATE:" + first in lines and "DTEND;VALUE=DATE:" + last in lines
    assert "SUMMARY:Revisar trámite familiar" in lines
    assert b"seguridad-social" not in raw and b"tarjeta-sanitaria" not in raw
    assert state(page) == before
    page.keyboard.press("Escape")
    expect(page.locator(DIALOG)).to_be_hidden()


def acceptance(page):
    expect(page.locator("#pbReminders")).to_be_hidden()
    expect(page.locator("#pbFirstDate")).to_be_visible()
    from_guide(page, "registro", "2027-03-20")
    from_guide(page, "seguridad-social", "2027-03-12")
    page.reload()
    assert dates(page) == ["2027-03-12", "2027-03-20"]
    export(page, "2027-03-12")
    page.locator(LIST + " summary").press("Enter")
    expect(page.locator(LIST + " .pbr-item").last).to_be_visible()
    width_ok(page)
    second = page.context.new_page()
    second.clock.set_fixed_time(CLOCK)
    second.goto(PANEL)
    page.click(LIST + " .pbr-featured .pbr-links button")
    save(page, "2027-03-25")
    assert dates(page) == ["2027-03-20", "2027-03-25"]
    expect(second.locator(LIST + " time").first).to_have_attribute("datetime", "2027-03-20")
    page.click(LIST + " .pbr-featured .pbr-links button")
    page.once("dialog", lambda d: d.dismiss())
    page.click(".pbr-remove")
    assert len(dates(page)) == 2
    page.once("dialog", lambda d: d.accept())
    page.click(".pbr-remove")
    page.reload()
    assert dates(page) == ["2027-03-25"]
    expect(second.locator(LIST + " time")).to_have_count(1)
    second.close()
    expect(page.locator("#progressTrack")).to_have_attribute("aria-valuenow", "0")
    page.emulate_media(media="print")
    expect(page.locator("#pbPrintList")).to_contain_text("25 de marzo de 2027")
    expect(page.locator("#pbReminders")).to_be_hidden()
    page.emulate_media(media="screen")
    for status in ("finalizado", "no-aplica", "espera"):
        page.select_option("#status-seguridad-social", status)
        assert dates(page) == (["2027-03-25"] if status == "espera" else [])
    page.click(LIST + " .pbr-featured a")
    page.click("#preparar-tramite > summary")
    page.get_by_text("Guardar un recordatorio", exact=True).click()
    expect(page.locator(".pbr-editor input")).to_have_value("2027-03-25")
    page.locator('#preparar-tramite a[href*="seguimiento-"]').click()
    expect(page.locator("#seguimiento-seguridad-social")).to_be_focused()
    page.goto(PANEL)
    page.click(LIST + " .pbr-featured a")
    page.go_back()
    expect(page.locator("#seguimiento-seguridad-social")).to_be_focused()


def previous_plan(page):
    seed(page, {"padron": True, "ayudasParciales": ["a"], "fechas": {
        "seguridad-social": "2027-03-09", "registro": "2027-02-29", "otro": "2027-03-11"}})
    assert dates(page) == ["2027-03-09"]
    expect(page.locator(".pbr-past")).to_contain_text("Revisar fecha")
    expect(page.locator(".pbr-past > button")).to_have_count(0)
    page.click("#pbAddDate")
    page.select_option(DIALOG + " select", "tarjeta-sanitaria")
    save(page, "2027-03-09")
    expect(page.locator(".pbr-feedback")).to_contain_text("hoy en adelante")
    save(page, "2027-03-28")
    page.select_option("#pbPanelRegion", "galicia")
    assert "bebe-galicia/" in page.locator(".pbr-featured a").get_attribute("href")
    assert state(page)["padron"] and state(page)["ayudasParciales"] == ["a"]
    assert dates(page) == ["2027-03-28", "2027-03-09"]
    export(page, "2027-03-28")
    page.click("#seguimiento-tarjeta-sanitaria .pb-row-date")
    save(page, "2028-02-29")
    export(page, "2028-02-29")
    page.once("dialog", lambda d: d.dismiss())
    page.click("#pbClearPlan")
    assert state(page)["padron"]
    page.once("dialog", lambda d: d.accept())
    page.click("#pbClearPlan")
    assert not state(page) and not dates(page)
    page.click("#pbFirstDate")
    width_ok(page)
    page.evaluate("() => {Storage.prototype.setItem = () => { throw Error('bloqueado') }}")
    save(page, "2027-03-10")
    expect(page.locator(".pbr-feedback")).to_contain_text("no ha guardado")
    assert "10 de marzo de 2027" in page.locator(".pbr-editor textarea").input_value()
    width_ok(page)
    assert not state(page)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width, zone in [(320, "Europe/Madrid"), (390, "America/Los_Angeles"), (1280, "Europe/Madrid")]:
        context = browser.new_context(locale="es-ES", timezone_id=zone, viewport={"width": width, "height": 800})
        context.set_default_timeout(5000)
        context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        errors = []
        context.on("weberror", lambda error: errors.append(str(error.error)))
        page = context.new_page()
        page.clock.set_fixed_time(CLOCK)
        page.goto(PANEL)
        page.get_by_role("button", name="Rechazar", exact=True).click()
        acceptance(page)
        previous_plan(page)
        assert not errors, errors
        print("OK", width, zone)
        context.close()
    browser.close()
