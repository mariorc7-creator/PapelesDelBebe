"""Read-only validation of territorial hub introductions and their sources."""

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


class Intro(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href") or ""
            self.links.append(href)

    def handle_data(self, data):
        self.text.append(data)


def audit(root):
    routes = sorted((root / "comunidades").glob("*/index.html"))
    routes.append(root / "ca/comunitats/catalunya/index.html")
    errors = []
    hubs = {}
    if len(routes) != 20:
        errors.append("Se esperaban 19 hubs territoriales y la versión catalana")
    for path in routes:
        route = path.relative_to(root).as_posix()
        if not path.is_file():
            errors.append(f"{route}: página ausente")
            continue
        html = path.read_text(encoding="utf-8")
        intros = re.findall(r'<p class="subtitle pb-hub-intro">(.*?)</p>', html, re.S)
        if len(intros) != 1 or not re.search(
            r'</h1>\s*<p class="subtitle pb-hub-intro">', html, re.I
        ):
            errors.append(f"{route}: falta una única entradilla inmediatamente después del H1")
            continue
        intro = Intro()
        intro.feed(intros[0])
        copy = " ".join("".join(intro.text).split())
        if not 80 <= len(copy) <= 340:
            errors.append(f"{route}: extensión de la entradilla fuera de rango")
        body = re.sub(r'<p class="subtitle pb-hub-intro">.*?</p>', "", html, count=1, flags=re.S)
        rest = Intro()
        rest.feed(body)
        for link in intro.links:
            target = urlsplit(link)
            if target.scheme != "https" or not target.hostname or link not in rest.links:
                errors.append(f"{route}: la fuente de la entradilla debe estar citada en el hub")
        if not intro.links:
            errors.append(f"{route}: entradilla sin fuente")
        for payload in re.findall(
            r'<script\b[^>]*type=["\x27]application/ld\+json["\x27][^>]*>(.*?)</script>',
            html, re.I | re.S,
        ):
            try:
                json.loads(payload)
            except ValueError as exc:
                errors.append(f"{route}: JSON-LD ilegible ({exc.msg})")
        hubs[route] = {"intro_length": len(copy), "sources": intro.links}
    return {
        "mode": "read_only",
        "publication_allowed": False,
        "legal_verified": False,
        "external_sources_checked": False,
        "hubs": hubs,
        "errors": errors,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("."))
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    report = audit(args.root)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Entradillas auditadas: {len(report['hubs'])} · Errores: {len(report['errors'])}")
    for error in report["errors"]:
        print(error)
    return int(bool(report["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
