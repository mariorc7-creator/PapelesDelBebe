"""Comprobar el resultado de node scripts/build-static.cjs sin dependencias externas."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / "dist"
PAGES = """
solicitar-permiso-nacimiento-online
modelo-145-nacimiento-hijo
irpf-prestacion-nacimiento-exenta
compatibilidad-ayudas-nacimiento
familias-monoparentales-por-comunidades
deduccion-maternidad
certificado-literal-nacimiento-bebe
dni-bebe-cuando-hace-falta
pasaporte-bebe-requisitos
clave-tramites-nacimiento
certificado-nacimiento-online
""".split()


class Guide(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.ids = set()
        self.links = []
        self.badge = None
        self.canonical = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if self.badge:
            assert tag not in ("h1", "section", "p", "article"), f"{tag} dentro de .badge"
        if "badge" in values.get("class", "").split():
            self.badge = tag
        if "id" in values:
            assert values["id"] not in self.ids, values["id"]
            self.ids.add(values["id"])
        if tag == "a" and "href" in values:
            self.links.append(values["href"])
        if tag == "link" and values.get("rel") == "canonical":
            self.canonical.append(values["href"])
        self.tags.append(tag)

    def handle_endtag(self, tag):
        if tag == self.badge:
            self.badge = None


def check(slug):
    html = (ROOT / slug / "index.html").read_text(encoding="utf-8")
    page = Guide()
    page.feed(html)
    assert page.badge is None
    assert page.canonical == [f"https://www.papelesdelbebe.es/{slug}/"]
    for tag in ("main", "h1", "title"):
        assert page.tags.count(tag) == 1, tag
    for href in page.links:
        url = urlsplit(href)
        if href.startswith("#"):
            assert url.fragment in page.ids, href
        elif href.startswith("/") and url.path.endswith("/"):
            assert (ROOT / url.path.lstrip("/") / "index.html").is_file(), href
    data = [json.loads(body) for body in re.findall(
        r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)]
    assert sum(item.get("@type") == "BreadcrumbList" for item in data) == 1


if __name__ == "__main__":
    for slug in PAGES:
        print(slug)
        check(slug)
