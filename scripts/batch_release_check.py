#!/usr/bin/env python3
"""Safe batched content release preflight.

Read-only; never deploys or modifies site files. Exits nonzero on invariant
regressions. A source/legality review remains a separate human approval.
"""
import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys

from superagente_territorial_images import GALLERIES

ROOT = Path(__file__).resolve().parents[1]
SEO_PATTERNS = {
    "canonical": re.compile(r'<link\b(?=[^>]*\brel=["\x27]canonical["\x27])[^>]*\bhref=["\x27]([^"\x27]+)', re.I),
    "robots": re.compile(r'<meta\b(?=[^>]*\bname=["\x27]robots["\x27])[^>]*\bcontent=["\x27]([^"\x27]+)', re.I),
    "viewport": re.compile(r'<meta\b(?=[^>]*\bname=["\x27]viewport["\x27])[^>]*\bcontent=["\x27]([^"\x27]+)', re.I),
    "title": re.compile(r'<title\b[^>]*>(.*?)</title>', re.I|re.S),
    "h1": re.compile(r'<h1\b[^>]*>', re.I),
}
class Structure(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.urls = []
        self.tags = {}
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags[tag] = self.tags.get(tag, 0) + 1
        if attrs.get("id"):
            self.ids.append(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.urls.append(attrs["href"])

def git(*args, root=ROOT):
    result = subprocess.run(["git", "-C", str(root), *args], check=True, capture_output=True, text=True)
    return result.stdout

API_INTEGRATION_ASSETS = frozenset({'datos/ayudas-oficiales-verificadas.js', 'observatorio/observatorio.js'})
API_INTEGRATION_PAGES = frozenset({'observatorio/index.html', 'herramientas/buscador-ayudas/index.html'})


# Contract for pages migrated to Aragón V2.2. Legacy pages are inventoried
# separately; do not make unrelated emergency factual updates impossible.
def editorial_layout_problems(html):
    class Layout(HTMLParser):
        def __init__(self):
            super().__init__()
            self.active = False
            self.events = []
            self.revision_depth = 0
            self.revision_times = 0
        def handle_starttag(self, tag, attrs):
            attrs = dict(attrs)
            classes = set(attrs.get("class", "").split())
            if tag == "main":
                self.active = True
            if not self.active:
                return
            if tag == "section" and ("faq" in classes):
                self.events.append("faq")
            if tag == "section" and ("bloque-confianza" in classes):
                self.events.append("sources")
            if tag == "p" and "revision-sitio" in classes:
                self.events.append("revision")
                self.revision_depth = 1
            if tag == "time" and self.revision_depth and re.fullmatch(r"\d{4}-\d{2}-\d{2}", attrs.get("datetime", "")):
                self.revision_times += 1
        def handle_endtag(self, tag):
            if tag == "p":
                self.revision_depth = 0
            if tag == "main":
                self.active = False
    parser = Layout()
    parser.feed(html)
    problems = []
    if parser.events != ["faq", "sources", "revision"]:
        problems.append("editorial order must be FAQ, official sources, one final revision")
    if parser.revision_times != 1:
        problems.append("editorial revision requires one dated time element")
    return problems

def uses_aragon_guide(html):
    return bool(re.search(r'<style\b[^>]*\bid=["\x27]pb-guide-aragon["\x27]', html, re.I))

TOOLS_ASSETS = frozenset({
    'analytics.js',
    'api/calcular-permiso.js',
    'api/calendario-90-dias.js',
    'herramientas/calculadora-permiso-nacimiento/planificador-familiar.js',
    'herramientas/calendario-primeros-90-dias/calendario-valor.js',
    'herramientas/calendario-primeros-90-dias/exportar-calendario.js',
    'herramientas/catalogo.css',
    'herramientas/catalogo.js',
})
TOOLS_PAGES = frozenset({
    'herramientas/index.html',
    'herramientas/calculadora-permiso-nacimiento/index.html',
    'herramientas/calendario-primeros-90-dias/index.html',
    'documentos-tramites-bebe/index.html',
})
PANEL_ASSETS = frozenset({
    'api/calcular-permiso.js', 'api/calendario-90-dias.js',
    'documentos-tramites-bebe/prepara.js',
    'herramientas/calendario-primeros-90-dias/calendario-valor.js',
    'herramientas/persistent-state.js', 'herramientas/plan-compartido.js',
    'herramientas/shared-context.js', 'mi-panel/orientacion.js',
    'mi-panel/panel-lista.js', 'plan-familiar.js',
    'preparador-tarjeta-sanitaria/entrada-rapida.js',
})
PANEL_PAGES = frozenset({
    'mi-panel/index.html', 'herramientas/buscador-ayudas/index.html',
    'herramientas/calculadora-permiso-nacimiento/index.html',
    'herramientas/calendario-primeros-90-dias/index.html',
    'preparador-tarjeta-sanitaria/index.html', 'privacidad/index.html',
})
DIRECTORY_STYLESHEET = 'directorios-familias.css'
DIRECTORY_PHOTOS = frozenset({
    'tramites-bebe/portada.webp',
    'guias-familias/portada.webp',
    'ayudas-nacimiento/portada.webp',
    'mi-panel/portada.webp',
})
DIRECTORY_PAGES = frozenset({
    'tramites-bebe/index.html',
    'guias-familias/index.html',
    'ayudas-nacimiento/index.html',
    'mi-panel/index.html',
})
TERRITORIAL_IMAGE_STYLESHEET = "territorial-illustrations.css"
TERRITORIAL_IMAGE_PAGES = frozenset(route + "index.html" for route in GALLERIES)


def inspect_batch(base, root=ROOT, technical_api=False, technical_tools=False, territorial_images=False, territorial_hubs=False, technical_panel=False):
    if not re.fullmatch("[0-9a-f]{40}", base):
        raise ValueError("Use an immutable 40-character SHA for release baseline")
    changed = [line for line in git("diff", "--name-only", base, "HEAD", "--",root=root).splitlines() if line]
    problems = []
    pages = []
    directory_style_release = (
        not any((technical_api, technical_tools, territorial_images, territorial_hubs, technical_panel))
        and DIRECTORY_STYLESHEET in changed
        and DIRECTORY_PAGES.intersection(changed)
        and set(changed) <= DIRECTORY_PAGES | DIRECTORY_PHOTOS | {DIRECTORY_STYLESHEET, 'scripts/batch_release_check.py'}
    )
    if not changed:
        problems.append("Empty release: no changed files")
    if technical_panel:
        if 'herramientas/plan-compartido.js' not in changed:
            problems.append('Missing panel integration module')
        problems.extend(f'Panel integration cannot modify editorial page {p}' for p in changed
                        if (p.endswith('/index.html') or p == 'index.html') and p not in PANEL_PAGES)
    if technical_api:
        unexpected = [p for p in changed if (p.endswith('/index.html') or p == 'index.html') and p not in API_INTEGRATION_PAGES]
        problems.extend(f'API integration cannot modify editorial page {p}' for p in unexpected)
    if technical_tools:
        problems.extend(f'Tools integration cannot modify editorial page {p}' for p in changed if (p.endswith('/index.html') or p == 'index.html') and p not in TOOLS_PAGES)
    for path in changed:
        if path.startswith("../") or path.startswith("/"):
            problems.append(f"Unsafe file path {path}")
            continue
        if not path.endswith("/index.html") and path != "index.html":
            if path in ("vercel.json", "sitemap.xml", "robots.txt") or path.endswith(".css") or path.endswith(".js"):
                if not ((technical_api and path in API_INTEGRATION_ASSETS)
                        or (technical_tools and path in TOOLS_ASSETS)
                        or (technical_panel and path in PANEL_ASSETS)
                        or (directory_style_release and path == DIRECTORY_STYLESHEET)
                        or (territorial_images and path == TERRITORIAL_IMAGE_STYLESHEET)
                        or (territorial_hubs and path == "regional-hubs.css")):
                    problems.append(f"Non-content change {path} requires separate technical release")
            continue
        if territorial_images and path not in TERRITORIAL_IMAGE_PAGES:
            problems.append(f"{path}: page outside the territorial gallery release")
        if territorial_hubs and not re.fullmatch(
            r"(?:comunidades/[a-z0-9-]+|ca/comunitats/catalunya)/index\.html", path
        ):
            problems.append(f"{path}: page outside the territorial hub release")
        current_path = root / path
        if not current_path.is_file():
            problems.append(f"Page missing: {path}")
            continue
        now = current_path.read_text(encoding="utf-8")
        try:
            before = git("show", f"{base}:{path}",root=root)
        except subprocess.CalledProcessError:
            before = None
        if uses_aragon_guide(now) or (before is not None and uses_aragon_guide(before)):
            if not uses_aragon_guide(now):
                problems.append(f"{path}: removed Aragón guide standard")
            problems.extend(f"{path}: {p}" for p in editorial_layout_problems(now))
        parsed = Structure()
        parsed.feed(now)
        if parsed.tags.get("h1",0) != 1:
            problems.append(f"{path}: expected exactly one H1")
        if len(parsed.ids) != len(set(parsed.ids)):
            problems.append(f"{path}: duplicated HTML IDs")
        if parsed.tags.get("main", 0) != 1 or parsed.tags.get("header", 0) != 1:
            problems.append(f"{path}: missing main/header")
        if parsed.tags.get("footer",0) != 1:
            problems.append(f"{path}: missing footer")
        for name in ("canonical", "viewport", "title"):
            match = SEO_PATTERNS[name].search(now)
            if not match or not match.group(1).strip():
                problems.append(f"{path}: missing {name}")
        canonical = SEO_PATTERNS["canonical"].search(now)
        if canonical and not canonical.group(1).startswith("https://www.papelesdelbebe.es/"):
            problems.append(f"{path}: unexpected canonical host")
        if re.search(r'<meta\b[^>]*\bcontent=["\x27]noindex', now, re.I):
            problems.append(f"{path}: accidental noindex")
        for url in parsed.urls:
            if url.strip().lower().startswith(("javascript:", "http://")):
                problems.append(f"{path}: unsafe/insecure link: {url[:80]}")
        if before is not None:
            for name in ("canonical", "robots", "viewport"):
                old_match = SEO_PATTERNS[name].search(before)
                new_match = SEO_PATTERNS[name].search(now)
                if old_match and (not new_match or old_match.group(1) != new_match.group(1)):
                    problems.append(f"{path}: changed {name}; separate SEO review required")
            for marker in ('<header', '<footer', '<main'):
                previous = before.lower().count(marker)
                current = now.lower().count(marker)
                # Permit repairing one missing semantic wrapper without accepting
                # removals, duplicates or changes to an existing wrapper count.
                if previous != current and not (previous == 0 and current == 1):
                    problems.append(f"{path}: structural marker changed {marker}")
        pages.append(path)
    return {
        "schema_version": 1,
        "mode": "read_only",
        "release_type": (
            "panel_integration" if technical_panel else "territorial_hubs" if territorial_hubs else "territorial_images" if territorial_images else "tools_integration" if technical_tools
            else "api_integration" if technical_api else "editorial"
        ),
        "base_sha": base,
        "changed_files": changed,
        "changed_pages": pages,
        "problem_count": len(problems),
        "problems": problems,
        "technical_checks_passed": not problems,
        "official_content_verified": False,
        "editorial_approval": False,
        "mobile_visual_qa_verified": False,
        "production_deploy_authorized": False
    }

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--base",required=True)
    p.add_argument("--root",type=Path,default=ROOT)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--technical-panel", action="store_true", help="Panel integration with tools and aid catalog QA")
    p.add_argument("--technical-api", action="store_true", help="Narrow API integration scope; requires dedicated integration QA")
    p.add_argument("--technical-tools", action="store_true", help="Narrow tools scope; mandatory dedicated regression QA")
    p.add_argument("--territorial-images", action="store_true", help="Allow the gallery stylesheet and check territorial hub scope")
    p.add_argument("--territorial-hubs", action="store_true", help="Allow the territorial stylesheet with a hub-only HTML release")
    a=p.parse_args()
    if sum((a.technical_api, a.technical_tools, a.territorial_images, a.territorial_hubs, a.technical_panel)) > 1:
        p.error("Choose one technical scope")
    report=inspect_batch(a.base,a.root,a.technical_api,a.technical_tools,a.territorial_images,a.territorial_hubs,a.technical_panel)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Batch checked: {len(report['changed_pages'])} pages; {len(report['problems'])} problems. No deployment.")
    for problem in report["problems"]:
        print("BLOCK: "+problem)
    return 1 if report["problems"] else 0

if __name__=="__main__":
    sys.exit(main())
