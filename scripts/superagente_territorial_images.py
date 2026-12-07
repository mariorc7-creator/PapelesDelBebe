"""Audit the local editorial galleries without accessing external services."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import struct

CATALONIA = "barcelona lleida girona tarragona"
GALLERIES = {
    "comunidades/cataluna/": CATALONIA,
    "ca/comunitats/catalunya/": CATALONIA,
    "comunidades/comunidad-de-madrid/": "madrid-puerta-de-alcala madrid-palacio-real madrid-oso-y-madrono",
    "comunidades/comunidad-valenciana/": "alicante castellon valencia",
    "comunidades/asturias/": "oviedo covadonga gijon",
    "comunidades/aragon/": "huesca teruel zaragoza",
    "comunidades/andalucia/": "almeria cadiz cordoba granada huelva jaen malaga sevilla",
    "comunidades/cantabria/": "santander santillana-del-mar potes",
    "comunidades/castilla-y-leon/": "avila burgos leon palencia salamanca segovia soria valladolid zamora",
    "comunidades/galicia/": "a-coruna lugo ourense pontevedra",
    "comunidades/pais-vasco/": "vitoria-gasteiz bilbao donostia-san-sebastian",
    "comunidades/navarra/": "pamplona-ciudadela",
    "comunidades/la-rioja/": "logrono-concatedral-redonda",
    "comunidades/castilla-la-mancha/": "albacete-pasaje-lodares ciudad-real-puerta-toledo cuenca-casas-colgadas guadalajara-palacio-infantado toledo-alcazar",
    "comunidades/extremadura/": "caceres-torre-bujaco badajoz-puerta-palmas",
    "comunidades/region-de-murcia/": "murcia-catedral",
    "comunidades/islas-baleares/": "palma-catedral-mallorca",
    "comunidades/canarias/": "las-palmas-catedral-santa-ana santa-cruz-auditorio-tenerife",
    "comunidades/ceuta/": "ceuta-murallas-reales",
    "comunidades/melilla/": "melilla-la-vieja",
}
ASSET_DIR = "public/ilustraciones-territoriales"
MAX_IMAGE_BYTES = 30 * 1024
MAX_GALLERY_BYTES = 180 * 1024


class GalleryParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.galleries = 0
        self.depth = 0
        self.figures = []
        self.figure = None
        self.in_caption = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "div":
            if self.depth:
                self.depth += 1
            elif "pb-territorial-illustrations" in (attrs.get("class") or "").split():
                self.galleries += 1
                self.depth = 1
        if not self.depth:
            return
        if tag == "figure":
            self.figure = {"images": [], "caption": []}
            self.figures.append(self.figure)
        if tag == "img":
            if self.figure is None:
                self.figures.append({"images": [attrs], "caption": []})
            else:
                self.figure["images"].append(attrs)
        if tag == "figcaption":
            self.in_caption = self.figure is not None

    def handle_endtag(self, tag):
        if tag == "div" and self.depth:
            self.depth -= 1
        if tag == "figure":
            self.figure = None
        if tag == "figcaption":
            self.in_caption = False

    def handle_data(self, data):
        if self.in_caption and self.figure is not None:
            self.figure["caption"].append(data)


def webp_size(data):
    """Read the dimensions in the first chunk of a static WebP container."""
    if len(data) < 30 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise ValueError("cabecera WebP inválida")
    if int.from_bytes(data[4:8], "little") + 8 != len(data):
        raise ValueError("tamaño RIFF inválido")
    kind = data[12:16]
    if kind == b"VP8X" and not data[20] & 2:
        return tuple(1 + int.from_bytes(data[i : i + 3], "little") for i in (24, 27))
    if kind == b"VP8L" and data[20] == 0x2F:
        bits = int.from_bytes(data[21:25], "little")
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if kind == b"VP8 " and data[23:26] == b"\x9d\x01\x2a":
        width, height = struct.unpack_from("<HH", data, 26)
        return width & 0x3FFF, height & 0x3FFF
    raise ValueError("formato WebP estático no reconocido")


def audit(root):
    errors = []
    placements = 0
    asset_sizes = {}
    galleries = {}
    for route, slug_list in GALLERIES.items():
        page = root / route / "index.html"
        figures = GalleryParser()
        try:
            figures.feed(page.read_text(encoding="utf-8"))
            figures.close()
        except OSError as exc:
            errors.append(f"{route}: {exc}")
            continue

        expected = [f"/{ASSET_DIR}/{slug}.webp" for slug in slug_list.split()]
        actual = []
        alt_counts = Counter()
        total = 0
        if figures.galleries != 1:
            errors.append(f"{route}: se esperaba una única galería")
        for index, figure in enumerate(figures.figures):
            if len(figure["images"]) != 1:
                errors.append(f"{route}: figura {index + 1} sin una única imagen")
                continue
            image = figure["images"][0]
            src = image.get("src", "")
            alt = (image.get("alt") or "").strip()
            caption = " ".join(figure["caption"]).strip()
            actual.append(src)
            if not alt or not caption or alt.casefold() == caption.casefold():
                errors.append(f"{route} {src}: faltan ALT descriptivo o pie diferenciado")
            if image.get("aria-hidden") == "true" or image.get("role") in ("none", "presentation"):
                errors.append(f"{route} {src}: imagen informativa oculta a lectores de pantalla")
            alt_counts[alt.casefold()] += 1
            if (image.get("width"), image.get("height")) != ("360", "220"):
                errors.append(f"{route} {src}: dimensiones HTML distintas de 360 × 220")
            if image.get("decoding") != "async" or image.get("loading") != (
                "lazy" if index >= 4 else None
            ):
                errors.append(f"{route} {src}: estrategia de carga incorrecta")
            if src not in expected:
                continue
            if src not in asset_sizes:
                try:
                    data = (root / src.lstrip("/")).read_bytes()
                    if webp_size(data) != (360, 220):
                        errors.append(f"{src}: dimensiones WebP distintas de 360 × 220")
                    if len(data) > MAX_IMAGE_BYTES:
                        errors.append(f"{src}: supera 30 KiB")
                    asset_sizes[src] = len(data)
                except (OSError, ValueError) as exc:
                    errors.append(f"{src}: {exc}")
                    asset_sizes[src] = 0
            total += asset_sizes[src]
        if actual != expected:
            errors.append(f"{route}: cobertura, orden o rutas de ilustraciones incorrectos")
        if any(count > 1 for count in alt_counts.values()):
            errors.append(f"{route}: ALT repetido")
        if total > MAX_GALLERY_BYTES:
            errors.append(f"{route}: la galería supera 180 KiB")
        placements += len(actual)
        galleries[route] = {"images": len(actual), "bytes": total}
    return {
        "galleries": galleries,
        "assets": sum(size > 0 for size in asset_sizes.values()),
        "placements": placements,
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
    print(f"Galerías: {len(report['galleries'])} · WebP: {report['assets']} · "
          f"Apariciones: {report['placements']} · Errores: {len(report['errors'])}")
    for error in report["errors"]:
        print(error)
    return int(bool(report["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
