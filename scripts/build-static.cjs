const fs = require('fs');
const path = require('path');
const { NAV_ITEMS, GUIDE_BREADCRUMBS, BREADCRUMB_LABELS } = require('./site-architecture.cjs');
const { applyTerritorialArchitecture, validateTerritorialArchitecture } = require('./territorial-architecture.cjs');

const aidRoutes = require('./territories.cjs').TERRITORIES.flatMap(({slug,name,aids}) =>
  require('./aid-routes.json')[slug].map(route => ({
    ...route, slug, byYear:route.agency === 'AEAT', territory:name, guideSlug:aids[route.guide || 0].replace(/-2026$/, '')
  })));
if (aidRoutes.some(r => !r.id || !r.agency || !r.edition) || new Set(aidRoutes.map(r => r.id)).size !== aidRoutes.length)
  throw new Error('Identificadores de seguimiento incompletos o repetidos');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist');
const GLOBAL_UI = '<script src="/global-ui.js?v=20261020-13" defer></script>';
const FOOTER = `<footer class="pb-global-footer" data-pb-global-footer="1"><div class="footer-contenido"><div class="logo">Papeles del <span>Bebé</span></div><p>Menos papeleo. Más tiempo para tu bebé.</p><p class="metodologia-footer"><a href="/metodologia/">Metodología</a> · <a href="/privacidad/">Privacidad</a></p><p class="footer-copy">© 2026 Papeles del Bebé</p></div></footer>`;

const CA_REGIONAL_PAGES = new Set(["ca/comunitats/catalunya/index.html","ca/ajut-naixement-catalunya/index.html","ca/ajuts-naixement-catalunya/index.html","ca/targeta-sanitaria-nado-catalunya/index.html","ca/titol-familia-nombrosa-catalunya/index.html","ca/titol-familia-monoparental-catalunya/index.html"]);
const CA_HUB_NAV = {'Mi panel':'El meu tauler','Trámites':'Tràmits','Guías':'Guies','Ayudas':'Ajuts','Herramientas':'Eines','Preparativos':'Preparatius'};
function navMarkup(rel) {
  const ca = CA_REGIONAL_PAGES.has(rel);
  const slug = rel === 'index.html' ? '/' : '/' + rel.replace(/index\.html$/, '');
  return NAV_ITEMS.map(([href, label]) => {
    const isActive = href !== '/' && (slug === href || (
      href === '/guias-familias/' && /^\/(?:guias-|tarjeta-sanitaria-bebe-|titulo-familia-)/.test(slug)
    ));
    return '<a href="' + href + '"' + (href === '/mi-panel/' ? ' data-pb-nav="panel"' : '') + (isActive ? ' aria-current="page"' : '') + (ca ? ' hreflang="es"' : '') + '>' + (ca ? (CA_HUB_NAV[label] || label) : label) + '</a>';
  }).join('');
}
function standardizeNavigation(html, rel) {
  // Server-side HTML: crawlers and users without JS receive the same global menu.
  const normalized = '<nav class="nav-principal" aria-label="' + (CA_REGIONAL_PAGES.has(rel) ? 'Navegació principal' : 'Navegación principal') + '">' + navMarkup(rel) + '</nav>';
  if (/<nav\b[^>]*class=["'][^"']*\bnav-principal\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/i.test(html)) {
    return html.replace(/<nav\b[^>]*class=["'][^"']*\bnav-principal\b[^"']*["'][^>]*>[\s\S]*?<\/nav>/i, normalized);
  }
  if (/<header\b[^>]*>[\s\S]*?<\/header>/i.test(html)) {
    return html.replace(/<\/header>/i, normalized + '</header>');
  }
  return html;
}

function appendExplicitBreadcrumbSchema(html, rel) {
  const slug = rel.replace(/\/index\.html$/, '');
  const ancestors = GUIDE_BREADCRUMBS[slug];
  if (!ancestors || !html.includes('class="pb-guide-crumb"') || /"@type"\s*:\s*"BreadcrumbList"/.test(html)) return html;
  const canonicalMatch = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i);
  const titleMatch = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!canonicalMatch || !titleMatch) return html;
  const canonical = canonicalMatch[1];
  if (canonical !== 'https://www.papelesdelbebe.es/' + slug + '/') return html;
  const label = titleMatch[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const pages = [
    ['Inicio', 'https://www.papelesdelbebe.es/'],
    ...ancestors.map(key => [BREADCRUMB_LABELS[key], 'https://www.papelesdelbebe.es/' + key + '/']),
    [label, canonical]
  ];
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: pages.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
  };
  return html.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(data) + '</script>\n</head>');
}

function applyPageFixes(html, relPath) {
  const rel = relPath.replace(/\\/g, '/');
  // Preserve enlaces internos directos tras la migración gradual a URLs perennes.
  const permalinkMoves = {
    '/tarxeta-benvida-2026/': '/tarxeta-benvida/',
    '/ayuda-nacimiento-valencia-2026/': '/ayuda-nacimiento-valencia/',
    '/permiso-nacimiento-cuidado-menor-2026/': '/permiso-nacimiento-cuidado-menor/',
    '/ayuda-nacimiento-cataluna-2026/': '/ayuda-nacimiento-cataluna/',
    '/ayudas-nacimiento-cataluna-2026/': '/ayudas-nacimiento-cataluna/',
    '/ca/ajut-naixement-catalunya-2026/': '/ca/ajut-naixement-catalunya/'
  };
  for (const [oldPath,newPath] of Object.entries(permalinkMoves)) {
    html=html.split('href="'+oldPath+'"').join('href="'+newPath+'"');
  }

  // Identidad de marca consistente en los resultados de Google.
  // Google puede elegir otro nombre; WebSite y og:site_name son señales, no garantías.
  if (!/<meta[^>]+name=["']application-name["']/i.test(html)) {
    html = html.replace(/<\/head>/i, '<meta name="application-name" content="Papeles del Bebé">\n</head>');
  }
  if (!/<meta[^>]+property=["']og:site_name["']/i.test(html)) {
    html = html.replace(/<\/head>/i, '<meta property="og:site_name" content="Papeles del Bebé">\n</head>');
  }
  html = html.replace(/<link\s+rel=["']icon["'][^>]*>/gi, '');
  html = html.replace(/<\/head>/i, '<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=20261202">\n</head>');
  if (rel === 'index.html' && !html.includes('"@type":"WebSite"')) {
    html = html.replace(/<\/head>/i, '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Papeles del Bebé","alternateName":"Papeles del Bebe","url":"https://www.papelesdelbebe.es/"}</script>\n</head>');
  }

  // Enlaces internos directos hacia las versiones perennes.
  for (const [oldSlug, newSlug] of EVERGREEN_MOVES) {
    html = html.split('href="/' + oldSlug + '/"').join('href="/' + newSlug + '/"');
    html = html.split('href="https://www.papelesdelbebe.es/' + oldSlug + '/"').join('href="https://www.papelesdelbebe.es/' + newSlug + '/"');
  }

  // Plantilla editorial única: adaptar guías antiguas sin modificar su contenido ni SEO.
  // Herramientas, formularios y páginas legales conservan su estructura funcional.
  if (!/^(herramientas|aviso-legal|privacidad|cookies|terminos|gestoria|mi-panel|checklist|premium)\//.test(rel) &&
      /<main>\s*<article class="contenido-informativo">/i.test(html) &&
      !/<section class="hero(?:\s|")/i.test(html)) {
    const match = html.match(/<main>\s*<article class="contenido-informativo">([\s\S]*?)<\/article>\s*<\/main>/i);
    if (match) {
      let article = match[1];
      const h1 = article.match(/<h1[^>]*>[\s\S]*?<\/h1>/i);
      if (h1) {
        const crumb = article.match(/^\s*<p>\s*<a href="\/">Inicio<\/a>[\s\S]*?<\/p>/i);
        if (crumb) article = article.replace(crumb[0], '');
        article = article.replace(h1[0], '');
        const intro = article.match(/^\s*<p>([\s\S]*?)<\/p>/i);
        let subtitle = '';
        if (intro) {
          subtitle = intro[1];
          article = article.replace(intro[0], '');
        }
        const badge = rel.includes('rioja') ? '👨‍👩‍👧‍👦 La Rioja' :
          rel.includes('valenciana') || rel.includes('valencia') ? '👶 Comunidad Valenciana' :
          rel.includes('navarra') ? '👶 Navarra' :
          rel.includes('andalucia') ? '👶 Andalucía' : '👶 Guía para familias';
        const hero = '<main><section class="hero seo-page"><div class="badge">' + badge +
          '</div>' + h1[0] + (subtitle ? '<p class="subtitle">' + subtitle + '</p>' : '') +
          '<section class="contenido-informativo seo-article">' + article + '</section></section></main>';
        html = html.replace(match[0], hero);
      }
    }
  }

  // Fecha editorial real de las guías revisadas en esta ronda (02/11/2026).
  // No modificar fechas de páginas que no se han revisado.
  const revisedPages = new Set([
    'titulo-familia-monoparental-navarra/index.html',
    'tarjeta-sanitaria-bebe-la-rioja/index.html',
    'titulo-familia-numerosa-murcia/index.html',
    'deduccion-nacimiento-castilla-la-mancha-2026/index.html',
    'tarjeta-sanitaria-bebe-comunitat-valenciana/index.html',
    'tarjeta-sanitaria-bebe-galicia/index.html',
    'titulo-familia-numerosa-la-rioja/index.html',
    'titulo-familia-monoparental-comunitat-valenciana/index.html',
    'ayuda-partos-multiples-aragon/index.html',
    'ayuda-partos-multiples-aragon-2026/index.html'
  ]);
  if (revisedPages.has(rel)) {
    // Eliminar los bloques de revisión anteriores para evitar dos fechas contradictorias.
    html = html.replace(/<p\b[^>]*class=["'][^"']*revision-sitio[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, '');
    html = html.replace(/<p>\s*Revisado:\s*\d{1,2}\/\d{1,2}\/\d{4}\.?(?:\s*)<\/p>/gi, '');
    html = html.replace(/<div\b[^>]*class=["'][^"']*aviso-importante[^"']*["'][^>]*>\s*Revisado el [^<]*<\/div>/gi, '');
    const isAragonMultiple = rel === 'ayuda-partos-multiples-aragon-2026/index.html' || rel === 'ayuda-partos-multiples-aragon/index.html';
    const revisionDate = isAragonMultiple ? '2026-11-03' : '2026-11-02';
    const revisionLabel = isAragonMultiple ? '3 de noviembre de 2026' : '2 de noviembre de 2026';
    const revision = '<p class="revision revision-sitio">Última revisión: <time datetime="' + revisionDate + '">' + revisionLabel + '</time></p>';
    if (/<\/main>/i.test(html)) html = html.replace(/<\/main>/i, revision + '</main>');
  }

  // Retirar la promoción del checklist antiguo de todas las páginas generadas.
  // El panel de trámites es el destino vigente; las herramientas imprimibles se conservan.
  if (/^comunidades\/[^/]+\/index\.html$/.test(rel)) {
    html = html.replace(/<a\b[^>]*href=["']\/checklist\/\?comunidad=[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '');
    html = html.replace(/<a\b[^>]*href=["']\/checklist\/["'][^>]*>\s*Mi checklist\s*<\/a>/gi, '');
  }
  // El panel es el punto de entrada al cuestionario personalizado.
  if (rel !== 'mi-panel/index.html') html = html.replace(/href=(["'])\/checklist\/(?:\?comunidad=[^"']*)?\1/gi, 'href="/mi-panel/"');
  html = html.replace(/(<a\b[^>]*href=["']\/mi-panel\/["'][^>]*>)\s*Crear mi checklist personalizada[^<]*(<\/a>)/gi, '$1Abrir mis trámites$2');
  html = html.replace(/(<a\b[^>]*href=["']\/mi-panel\/["'][^>]*>)\s*Mi checklist\s*(<\/a>)/gi, '$1Mis trámites$2');
  html = html.replace(/(<a\b[^>]*href=["']\/mi-panel\/["'][^>]*>)\s*lista de ayudas y trámites\s*(<\/a>)/gi, '$1panel de trámites$2');

  if (rel === 'pack-empadronamiento/index.html') {
    html = html.replace(/<script src="\/pack-empadronamiento\/(?:fix|review-v6|municipal-universal|capitales-only)\.js[^>]*><\/script>\s*/gi, '');
    html = html.replace(/<\/body>/i, '<script src="/pack-empadronamiento/review-v6.js?v=20261015-11" defer></script>\n<script src="/pack-empadronamiento/municipal-universal.js?v=20261016-2" defer></script>\n<script src="/pack-empadronamiento/capitales-only.js?v=20261016-1" defer></script>\n<script src="/pack-empadronamiento/capitales-ux.js?v=20261020-1" defer></script>\n</body>');
  }
  html = applyTerritorialArchitecture(html, rel, ROOT);
  if (rel === 'herramientas/calculadora-permiso-nacimiento/index.html') {
    const holidays = require('./fiestas-laborales.json');
    if (Object.keys(holidays).length !== 19) throw Error('Faltan calendarios laborales');
    html = html.replace('</body>', '<script type="application/json" id="pb-holidays">'+JSON.stringify(holidays)+'</script></body>');
  }
  const pageSlug = rel.replace(/\/index\.html$/, '').replace(/-2026$/, '');
  const territory = aidRoutes.find(r => pageSlug === 'comunidades/' + r.slug || pageSlug === r.guideSlug);
  if (!html.includes('id="rutasAyudas"') && (territory || ['mi-panel','ayudas-nacimiento'].includes(pageSlug))) {
    const initial = territory?.guideSlug === pageSlug ? territory.id : '';
    html = html.replace('</head>', '<link rel="stylesheet" href="/mi-panel/ayudas.css?v=19"></head>')
      .replace('</body>', '<script id="rutasAyudas" data-region="' + (territory?.slug || '') +
        '" data-guide="' + initial + '" type="application/json">' + JSON.stringify(aidRoutes) +
        '</script><script src="/mi-panel/ayudas.js?v=20" defer></script></body>');
  }
  html = require('./familia-numerosa.cjs')(html, pageSlug);
  const guideTools = /^(?:registro-civil-bebe|alta-bebe-seguridad-social|tarjeta-sanitaria-bebe(?:-[^/]+)?|empadronar-bebe|permiso-nacimiento-cuidado-menor|deduccion-maternidad|ayudas-nacimiento|comunidades\/[^/]+)\/index\.html$/.test(rel);
  if (guideTools) {
    html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="/mi-panel/recordatorios.css?v=1"></head>');
    html = html.replace(/<\/body>/i, '<script src="/mi-panel/recordatorios.js?v=1" defer></script>\n<script src="/mi-panel/guia-tramite.js?v=20261217-1" defer></script>\n</body>');
  }
  return standardizeNavigation(appendExplicitBreadcrumbSchema(html, rel), rel);
}

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function rmDir(dir) { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true }); }
function walk(dir, cb) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, cb); else cb(full);
  }
}
function shouldSkip(rel) {
  // La URL histórica solo debe existir como redirección 301; no publicar su HTML duplicado.
  if (rel === 'ayuda-nacimiento-cataluna-2026/index.html') return true;
  // Legacy sitemaps must never be published; only the generated sitemap.xml is authoritative.
  if (/^sitemap[^.]*\.xml$/i.test(rel)) return true;
  if (/^(?:superagente|scripts|docs|\.github)\//.test(rel) || /\.md$/i.test(rel)) return true;
  return rel.startsWith('.git/') || rel.startsWith('node_modules/') || rel.startsWith('dist/') || rel.startsWith('.vercel/');
}
function copyAll() {
  rmDir(OUT); ensureDir(OUT);
  walk(ROOT, full => {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    if (shouldSkip(rel)) return;
    const dest = path.join(OUT, rel); ensureDir(path.dirname(dest));
    if (/\.html$/i.test(rel)) {
      let html = fs.readFileSync(full, 'utf8');
      if (!html.includes('/global-ui.js')) html = html.replace(/<\/body>/i, `${GLOBAL_UI}\n</body>`);
      html = applyPageFixes(html, rel).replace(/\/global-ui\.js(?:\?v=[\w-]+)?/g, '/global-ui.js?v=20261218-12');
      html = require('./biblioteca.cjs')(html, rel);
      html = html.replace(/<\/head>/i,'<link rel="stylesheet" href="/familias.css?v=13"></head>');
      fs.writeFileSync(dest, html);
    } else if (rel === 'global-ui.js') {
      // Keep the client-side menu identical to the server-rendered navigation.
      let js = fs.readFileSync(full, 'utf8');
      const list = 'const NAV_ITEMS = ' + JSON.stringify(NAV_ITEMS) + ';';
      const pattern = /const NAV_ITEMS = \[[\s\S]*?\];/;
      if (!pattern.test(js)) throw new Error('No se ha encontrado la navegación del cliente');
      js = js.replace(pattern, list);
      fs.writeFileSync(dest, js);
    } else fs.copyFileSync(full, dest);
  });
}
function audit(dir) {
  const failures = []; const warnings = [];
  const titles = new Map(); const descriptions = new Map();
  walk(dir, full => {
    const rel = path.relative(dir, full).replace(/\\/g, '/');
    if (/\.html$/i.test(rel)) {
      const html = fs.readFileSync(full, 'utf8');
      if (!/<title>[^<]+<\/title>/i.test(html)) failures.push(`${rel}: sin <title>`);
      if (!/<meta[^>]+name=["']description["'][^>]+content=["'][^"']+/i.test(html)) warnings.push(`${rel}: sin meta description`);
      if (!/rel=["']canonical["']/i.test(html)) warnings.push(`${rel}: sin canonical`);
      if (!html.includes('/global-ui.js')) warnings.push(`${rel}: sin global-ui.js`);
      // Quality diagnostics only: never reject functional pages for a word count.
      const indexable = !/<meta\b[^>]*name=[\"']robots[\"'][^>]*content=[\"'][^\"']*noindex/i.test(html);
      if (indexable) {
        const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1];
        const meta = (html.match(/<meta\b[^>]*name=[\"']description[\"'][^>]*content=[\"']([^\"']+)/i) || [])[1];
        for (const [value, seen, type] of [[title, titles, 'title'], [meta, descriptions, 'meta description']]) {
          if (!value) continue;
          const key = value.trim().toLowerCase();
          if (seen.has(key)) warnings.push(rel + ': ' + type + ' duplicado con ' + seen.get(key));
          else seen.set(key, rel);
        }
        const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
          .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, ' ')
          .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, ' ')
          .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, ' ')
          .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ');
        const words = visible.trim().split(/\s+/).filter(Boolean).length;
        if (words < 400 && /^(comunidades|tarjeta-sanitaria-bebe-|titulo-familia-numerosa-|ayuda-|ayudas-)/.test(rel)) {
          warnings.push(rel + ': guía con ' + words + ' palabras visibles (<400, revisar calidad sin añadir relleno)');
        }
      }
      const suspicious=(html.match(/href=["']#['"]/gi)||[]).length;
      if (suspicious) warnings.push(`${rel}: ${suspicious} enlace(s) placeholder`);
      if (rel === 'pack-empadronamiento/index.html') {
        if (!html.includes('https://sede.madrid.es/UnidadesDescentralizadas/UDCEstadistica/TramitesMunicipales/Ficheros/Hoja_padronal.pdf')) failures.push(`${rel}: falta enlace al PDF oficial`);
        if (!html.includes('/pack-empadronamiento/review-v6.js?v=20261015-11')) failures.push(`${rel}: sin verificador PDF v11`);
        if (!html.includes('/pack-empadronamiento/municipal-universal.js?v=20261016-2')) failures.push(`${rel}: sin motor municipal universal v20261016-2`);
        if (!html.includes('/pack-empadronamiento/capitales-only.js?v=20261016-1')) failures.push(`${rel}: sin limitador a capitales`);
        if (html.includes('/pack-empadronamiento/fix.js')) failures.push(`${rel}: sigue cargando verificador antiguo`);
      }
    }
  });
  if (warnings.length) console.warn('WARNINGS:\n' + warnings.join('\n'));
  if (failures.length) { console.error('FAILURES:\n' + failures.join('\n')); process.exit(1); }
  console.log(`Build OK: ${dir}`);
}


// Publicar URLs permanentes conservando el contenido de las guías existentes.
const EVERGREEN_MOVES = [
  ['autonomos-permiso-nacimiento-2026', 'autonomos-permiso-nacimiento'],
  ['ayuda-familias-monoparentales-navarra-2026', 'ayuda-familias-monoparentales-navarra'],
  ['ayuda-natalidad-extremadura-2026', 'ayuda-natalidad-extremadura'],
  ['ayuda-pago-unico-nacimiento-1000-euros-2026', 'ayuda-pago-unico-nacimiento-1000-euros'],
  ['ayuda-partos-multiples-andalucia-2026', 'ayuda-partos-multiples-andalucia'],
  ['ayuda-partos-multiples-aragon-2026', 'ayuda-partos-multiples-aragon'],
  ['ayudas-adopcion-acogimiento-2026', 'ayudas-adopcion-acogimiento'],
  ['ayudas-familias-murcia-2026', 'ayudas-familias-murcia'],
  ['bono-nacimiento-castilla-leon-2026', 'bono-nacimiento-castilla-leon'],
  ['cheque-bebe-madrid-2026', 'cheque-bebe-madrid'],
  ['deduccion-guarderia-1000-euros-2026', 'deduccion-guarderia-1000-euros'],
  ['deduccion-nacimiento-baleares-2026', 'deduccion-nacimiento-baleares'],
  ['deduccion-nacimiento-canarias-2026', 'deduccion-nacimiento-canarias'],
  ['deduccion-nacimiento-cantabria-2026', 'deduccion-nacimiento-cantabria'],
  ['deduccion-nacimiento-castilla-la-mancha-2026', 'deduccion-nacimiento-castilla-la-mancha'],
  ['deduccion-nacimiento-comunitat-valenciana-2026', 'deduccion-nacimiento-comunitat-valenciana'],
  ['deduccion-nacimiento-la-rioja-2026', 'deduccion-nacimiento-la-rioja'],
  ['familias-ceuta-2026', 'familias-ceuta'],
  ['familias-melilla-2026', 'familias-melilla'],
  ['familias-monoparentales-ayudas-2026', 'familias-monoparentales-ayudas'],
  ['familias-numerosas-ayudas-2026', 'familias-numerosas-ayudas'],
  ['permiso-lactancia-2026', 'permiso-lactancia'],
  ['ayudas-nacimiento-cataluna-2026', 'ayudas-nacimiento-cataluna'],
  ['ca/ajut-naixement-catalunya-2026', 'ca/ajut-naixement-catalunya']
];
function generateEvergreenRegionalPages() {
  for (const [oldSlug, newSlug] of EVERGREEN_MOVES) {
    const oldFile = path.join(OUT, oldSlug, 'index.html');
    if (!fs.existsSync(oldFile)) throw new Error('Falta página origen: ' + oldSlug);
    const newFile = path.join(OUT, newSlug, 'index.html');
    if (fs.existsSync(newFile)) throw new Error('Ya existe destino: ' + newSlug);
    let html = fs.readFileSync(oldFile, 'utf8');
    html = html.split('https://www.papelesdelbebe.es/' + oldSlug + '/').join('https://www.papelesdelbebe.es/' + newSlug + '/');
    html = html.split('/' + oldSlug + '/').join('/' + newSlug + '/');
    html = applyPageFixes(html, newSlug + '/index.html');
    ensureDir(path.dirname(newFile));
    fs.writeFileSync(newFile, html);
  }
  // Eliminar del sitemap las páginas históricas que ya redirigen.
}

function generateSitemap() {
  const host = 'https://www.papelesdelbebe.es';
  const excluded = new Set([
    'ayuda-nacimiento-cataluna-2026','ayuda-nacimiento-valencia-2026',
    'permiso-nacimiento-cuidado-menor-2026','tarxeta-benvida-2026',
    'ayudas-nacimiento-cataluna-2026','ca/ajut-naixement-catalunya-2026',
    'mi-plan','herramientas/que-me-falta'
  ]);
  for (const [oldSlug] of EVERGREEN_MOVES) excluded.add(oldSlug);
  const urls = [];
  function contentLastmod(html) {
    // Solo fechas editoriales explícitas; otros <time> pueden indicar plazos o eventos.
    // Una fecha ausente es preferible a un <lastmod> engañoso.
    const dates = [];
    const revision = /<(?:p|div|span)\b[^>]*class=["'][^"']*\b(?:revision|revision-sitio|fecha-revision|last-updated)\b[^"']*["'][^>]*>[\s\S]*?<\/\s*(?:p|div|span)>/gi;
    for (const block of html.matchAll(revision)) {
      for (const time of block[0].matchAll(/<time\b[^>]*datetime=["'](\d{4}-\d{2}-\d{2})["'][^>]*>/gi)) dates.push(time[1]);
    }
    // dateModified se acepta únicamente si existe como dato estructurado.
    for (const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const data = JSON.parse(script[1]);
        const visit = node => {
          if (!node || typeof node !== 'object') return;
          if (typeof node.dateModified === 'string') dates.push(node.dateModified.slice(0, 10));
          for (const value of Object.values(node)) if (typeof value === 'object') visit(value);
        };
        visit(data);
      } catch (_) { /* JSON-LD inválido: no inferir fecha */ }
    }
    const today = new Date().toISOString().slice(0, 10);
    const valid = dates.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d <= today);
    return valid.length ? valid.sort().at(-1) : null;
  }
  walk(OUT, full => {
    const rel = path.relative(OUT, full).replace(/\\/g, '/');
    if (rel !== 'index.html' && !rel.endsWith('/index.html')) return;
    const slug = rel === 'index.html' ? '' : rel.slice(0, -'/index.html'.length);
    if (excluded.has(slug) || /^(premium|gestoria|checklist\/completada)(\/|$)/.test(slug)) return;
    const html = fs.readFileSync(full, 'utf8');
    if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html) ||
        /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]+name=["']robots/i.test(html)) return;
    const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i) ||
                      html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical/i);
    const url = host + (slug ? '/' + slug + '/' : '/');
    if (canonical && canonical[1].replace(/\/$/, '') !== url.replace(/\/$/, '')) return;
    urls.push({url, lastmod: contentLastmod(html)});
  });
  urls.sort((a,b) => a.url.localeCompare(b.url));
  const escapeXml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(({url,lastmod}) => '  <url><loc>' + escapeXml(url) + '</loc>' + (lastmod ? '<lastmod>' + lastmod + '</lastmod>' : '') + '</url>').join('\n') +
    '\n</urlset>\n';
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), xml);
  console.log('Sitemap generado: ' + urls.length + ' URLs canonicas.');
}


// Control de regresión SEO para las páginas que ya han demostrado tráfico.
// Falla el build antes de publicar una canonical, redirección o sitemap incoherente.
function validatePrioritySeo() {
  const host = 'https://www.papelesdelbebe.es';
  const priority = ['ayuda-nacimiento-asturias', 'ayuda-nacimiento-cataluna'];
  const xml = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
  const redirects = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).redirects || [];
  const errors = [];
  for (const slug of priority) {
    const file = path.join(OUT, slug, 'index.html');
    if (!fs.existsSync(file)) { errors.push(slug + ': no existe HTML'); continue; }
    const html = fs.readFileSync(file, 'utf8');
    const url = host + '/' + slug + '/';
    const canonical = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["'][^>]*>/i);
    if (!canonical || canonical[1] !== url) errors.push(slug + ': canonical incorrecta');
    if (/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) errors.push(slug + ': noindex');
    if (!xml.includes('<loc>' + url + '</loc>')) errors.push(slug + ': ausente del sitemap');
    if (redirects.some(r => r.source.replace(/\/$/, '') === '/' + slug)) errors.push(slug + ': redirige la URL canonica');
  }
  // Evitar que las guías específicas queden huérfanas tras nuevos lotes de contenido.
  const riojaGuide = '/deduccion-nacimiento-la-rioja/';
  for (const hubPath of ['comunidades/la-rioja/index.html', 'ayudas-nacimiento/index.html']) {
    const hubHtml = fs.readFileSync(path.join(OUT, hubPath), 'utf8');
    if (!hubHtml.includes('href="' + riojaGuide + '"')) errors.push(hubPath + ': falta enlace a deducción de La Rioja');
  }
  if (!fs.existsSync(path.join(OUT, 'deduccion-nacimiento-la-rioja', 'index.html'))) {
    errors.push('Deducción La Rioja: falta página perenne');
  }
  const oldCataluna = '/ayuda-nacimiento-cataluna-2026/';
  if (fs.existsSync(path.join(OUT, 'ayuda-nacimiento-cataluna-2026', 'index.html'))) {
    errors.push('Cataluña: HTML antiguo duplicado publicado en dist');
  }
  if (!redirects.some(r => r.source === oldCataluna && r.destination === '/ayuda-nacimiento-cataluna/' && r.permanent === true)) {
    errors.push('Cataluña: falta redireccion permanente desde URL antigua');
  }
  if (xml.includes('<loc>' + host + oldCataluna + '</loc>')) errors.push('Cataluña: URL antigua en sitemap');
  const hub = fs.readFileSync(path.join(OUT, 'ayudas-nacimiento', 'index.html'), 'utf8');
  for (const slug of priority) if (!hub.includes('href="/' + slug + '/"')) errors.push('Hub ayudas: falta enlace directo a ' + slug);
  if (hub.includes('href="' + oldCataluna + '"')) errors.push('Hub ayudas: enlace a URL antigua de Cataluña');
  if (errors.length) throw new Error('Control SEO prioritario fallido:\\n' + errors.join('\\n'));
  console.log('Control SEO prioritario OK: Asturias y Cataluña, canonicals, sitemap, redirección y enlaces.');
}


function finalizeCatalanSelectors() {
  const pairs = [["comunidades/cataluna","ca/comunitats/catalunya"],["ayuda-nacimiento-cataluna","ca/ajut-naixement-catalunya"],["ayudas-nacimiento-cataluna","ca/ajuts-naixement-catalunya"],["tarjeta-sanitaria-bebe-cataluna","ca/targeta-sanitaria-nado-catalunya"],["titulo-familia-numerosa-cataluna","ca/titol-familia-nombrosa-catalunya"],["titulo-familia-monoparental-cataluna","ca/titol-familia-monoparental-catalunya"]];
  for (const pair of pairs) for (const [i, slug] of pair.entries()) {
    const file = path.join(OUT, slug, 'index.html');
    let html = fs.readFileSync(file, 'utf8');
    html = html.replace(/<nav\b[^>]*class="pb-lang"[^>]*>[\s\S]*?<\/nav>/gi, '');
    html = html.replace(/<link\b(?=[^>]*\brel=["']alternate["'])(?=[^>]*\bhreflang=["'](?:es|ca|x-default)["'])[^>]*>/gi, '');
    const alternates = pair.map((target,j) => '<link rel="alternate" hreflang="' + (j?'ca':'es') + '" href="https://www.papelesdelbebe.es/' + target + '/">').join('\n');
    const languageStyle = '<style id="pb-lang-style">.pb-lang{display:flex;justify-content:flex-end;gap:6px;margin:8px 0 12px}.pb-lang a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 12px;border:1px solid #d5d9ea;border-radius:8px;text-decoration:none;color:#3730a3;background:#fff}.pb-lang a[aria-current]{background:#eef0ff;font-weight:700;border-color:#818cf8}.pb-lang a:focus-visible{outline:2px solid #4338ca;outline-offset:2px}'
      + '/* Compensate for the desktop scale in desktop-compact.css. */'
      + '@media (min-width:1024px){@supports (zoom:0.85){.pb-lang a{min-width:52px;min-height:52px}}}</style>';
    html = html.replace(/<\/head>/i, alternates + '\n' + languageStyle + '\n</head>');
    const nav = '<nav class="pb-lang" aria-label="Idioma">' + pair.map((target,j) => '<a href="/' + target + '/" lang="' + (j ? 'ca' : 'es') + '" hreflang="' + (j ? 'ca' : 'es') + '"' + (i===j?' aria-current="page"':'') + '>' + (j?'CA':'ES') + '</a>').join('') + '</nav>';
    html = html.replace(/<main\b[^>]*>/i, m => m + nav);
    fs.writeFileSync(file, html);
  }
}

function validateCatalanHub() {
  const paths = ['comunidades/cataluna/', 'ca/comunitats/catalunya/'];
  const host = 'https://www.papelesdelbebe.es/';
  const xml = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
  for (const [i, slug] of paths.entries()) {
    const html = fs.readFileSync(path.join(OUT, slug, 'index.html'), 'utf8');
    const lang = i === 0 ? 'es' : 'ca';
    if (!html.includes('<html lang="' + lang + '">')) throw new Error(slug + ': idioma incorrecto');
    if (!html.includes('rel="canonical" href="' + host + slug + '"')) throw new Error(slug + ': canonical incorrecta');
    for (const [j, alternate] of paths.entries()) {
      if (!html.includes('rel="alternate" hreflang="' + (j === 0 ? 'es' : 'ca') + '" href="' + host + alternate + '"')) throw new Error(slug + ': hreflang incorrecto');
      if (!html.includes('href="/' + alternate + '"')) throw new Error(slug + ': falta enlace de idioma');
    }
    if (!xml.includes('<loc>' + host + slug + '</loc>')) throw new Error(slug + ': falta en sitemap');
  }
  // Detectar divergencias en importes visibles entre las dos versiones.
  const amounts = paths.map(slug => {
    const html = fs.readFileSync(path.join(OUT, slug, 'index.html'), 'utf8');
    const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [,''])[1];
    const visible = main.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ');
    return [...new Set([...visible.matchAll(/\b(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+)\s*€/g)].map(m => m[1]))].sort();
  });
  if (JSON.stringify(amounts[0]) !== JSON.stringify(amounts[1])) {
    throw new Error('Hub bilingüe Cataluña: divergencia de importes ES/CA: ' + JSON.stringify(amounts));
  }
  // Compare the explicit deadline and resolution statements, not unrelated dates.
  const deadlinePatterns = [
    /14 de julio de (\d{4})[\s\S]{0,100}?(tres|\d+) meses/i,
    /14 de juliol de (\d{4})[\s\S]{0,100}?(tres|\d+) mesos/i
  ];
  const deadlines = paths.map((slug, i) => {
    const html = fs.readFileSync(path.join(OUT, slug, 'index.html'), 'utf8');
    const visible = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const match = visible.match(deadlinePatterns[i]);
    if (!match) throw new Error(slug + ': revisar plazo bilingüe explícito');
    return [match[1], match[2].toLowerCase() === 'tres' ? 3 : Number(match[2])];
  });
  if (JSON.stringify(deadlines[0]) !== JSON.stringify(deadlines[1])) throw new Error('Hub bilingüe Cataluña: divergencia de plazo ES/CA');
  const guidePairs = [["ayuda-nacimiento-cataluna/","ca/ajut-naixement-catalunya/"],["ayudas-nacimiento-cataluna/","ca/ajuts-naixement-catalunya/"],["tarjeta-sanitaria-bebe-cataluna/","ca/targeta-sanitaria-nado-catalunya/"],["titulo-familia-numerosa-cataluna/","ca/titol-familia-nombrosa-catalunya/"],["titulo-familia-monoparental-cataluna/","ca/titol-familia-monoparental-catalunya/"]];
  for (const pair of guidePairs) {
    for (const [i, slug] of pair.entries()) {
      const html = fs.readFileSync(path.join(OUT, slug, 'index.html'), 'utf8');
      if (!html.includes('<html lang="' + (i ? 'ca' : 'es') + '">')) throw new Error(slug + ': idioma incorrecto');
      if (!html.includes('rel="canonical" href="' + host + slug + '"')) throw new Error(slug + ': canonical incorrecta');
      for (const [j, alternate] of pair.entries()) {
        if (!html.includes('rel="alternate" hreflang="' + (j ? 'ca' : 'es') + '" href="' + host + alternate + '"')) throw new Error(slug + ': hreflang incorrecto');
        if (!html.includes('href="/' + alternate + '"')) throw new Error(slug + ': selector incompleto');
      }
      if (!xml.includes('<loc>' + host + slug + '</loc>')) throw new Error(slug + ': falta en sitemap');
    }
  }
  console.log('Hub bilingüe Cataluña: controles SEO OK');
}

function validatePublishedSitemap() {
  const xml = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
  const robots = fs.readFileSync(path.join(OUT, 'robots.txt'), 'utf8');
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const host = 'https://www.papelesdelbebe.es';
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const errors = [];
  const publishedSitemaps = fs.readdirSync(OUT).filter(name => /^sitemap[^.]*\.xml$/i.test(name));
  if (publishedSitemaps.length !== 1 || publishedSitemaps[0] !== 'sitemap.xml') {
    errors.push('Solo debe publicarse sitemap.xml; encontrados: ' + publishedSitemaps.join(', '));
  }
  if (!xml.startsWith('<?xml') || !xml.includes('<urlset ') || !xml.includes('</urlset>')) errors.push('XML sin estructura urlset');
  if (!urls.length) errors.push('Sitemap sin URLs');
  if (new Set(urls).size !== urls.length) errors.push('URLs duplicadas');
  const redirectPaths = new Set((config.redirects || []).filter(r => r.source && !r.source.includes(':')).map(r => r.source.replace(/\/$/, '')));
  for (const url of urls) {
    if (!url.startsWith(host + '/')) { errors.push('Host ajeno: ' + url); continue; }
    const slug = url.slice(host.length).replace(/^\//, '').replace(/\/$/, '');
    if (redirectPaths.has('/' + slug)) errors.push('URL redirigida en sitemap: ' + url);
    const file = path.join(OUT, slug, 'index.html');
    if (!fs.existsSync(file)) errors.push('HTML inexistente: ' + url);
  }
  const announced = robots.split('\n').filter(line => line.trim().toLowerCase().startsWith('sitemap:')).map(line => line.split(':').slice(1).join(':').trim());
  if (announced.length !== 1 || announced[0] !== host + '/sitemap.xml') errors.push('robots.txt debe anunciar solo sitemap.xml');
  if (errors.length) throw new Error('Validacion sitemap fallida:\\n' + errors.slice(0, 30).join('\\n'));
  console.log('Sitemap OK: ' + urls.length + ' URLs, sin duplicados ni redirecciones declaradas.');
}


function generateSiteSearchIndex() {
  // Se genera en cada build desde las páginas publicadas, no desde una lista manual.
  const host = 'https://www.papelesdelbebe.es';
  const sitemap = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const regions = {
    'Andalucía':['andalucia'],'Aragón':['aragon'],'Asturias':['asturias'],
    'Islas Baleares':['baleares','illes-balears'],'Canarias':['canarias'],
    'Cantabria':['cantabria'],'Castilla-La Mancha':['castilla-la-mancha'],
    'Castilla y León':['castilla-leon','castilla-y-leon'],
    'Cataluña':['cataluna','catalunya'],'Comunidad Valenciana':['comunitat-valenciana','comunidad-valenciana','valencia'],
    'Extremadura':['extremadura'],'Galicia':['galicia','benvida'],
    'Comunidad de Madrid':['madrid'],'Región de Murcia':['murcia'],
    'Navarra':['navarra'],'País Vasco':['pais-vasco','euskadi'],
    'La Rioja':['la-rioja','rioja'],'Ceuta':['ceuta'],'Melilla':['melilla']
  };
  function extract(html, regex) { return (html.match(regex) || [,''])[1] || ''; }
  function clean(value) {
    return value.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|lt|gt);/g, ' ')
      .replace(/\s+/g,' ').trim();
  }
  const data = [];
  for (const url of urls) {
    const slug = url.slice(host.length).replace(/^\/|\/$/g,'');
    const file = path.join(OUT, slug, 'index.html');
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file,'utf8');
    const title = clean(extract(html, /<title[^>]*>([\s\S]*?)<\/title>/i));
    const description = clean(extract(html, /<meta\s+name=["']description["']\s+content=["']([^"']*)/i));
    const h1 = clean(extract(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i));
    if (!title && !h1) continue;
    const headings = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].slice(0,12).map(m=>clean(m[1]));
    const haystack = (slug + ' ' + title + ' ' + h1).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const region = Object.entries(regions).find(([,words])=>words.some(w=>haystack.includes(w)))?.[0] || null;
    const aid = /^(ayuda-|ayudas-|deduccion-|bono-|cheque-|tarxeta-benvida|complemento-ayuda|familias-(?:numerosas|monoparentales|ceuta|melilla)|compatibilidad-ayudas|parto-multiple-prestacion|comunicar-nuevo-hijo-imv|riesgo-embarazo-prestacion|riesgo-lactancia-natural)/.test(slug);
    data.push({title:h1||title,description, url:'/'+slug+(slug?'/':''), region, aid, keywords:headings.join(' ').slice(0,750)});
  }
  fs.writeFileSync(path.join(OUT,'site-search-index.json'),JSON.stringify(data));
  const rioja = data.find(x=>x.url==='/deduccion-nacimiento-la-rioja/');
  if (!rioja || !rioja.aid || rioja.region!=='La Rioja') throw new Error('Buscador: falta deducción por nacimiento de La Rioja en índice de ayudas');
  if (data.length < 80) throw new Error('Buscador: índice demasiado reducido ('+data.length+')');
  console.log('Índice de búsqueda web y ayudas: '+data.length+' páginas canónicas.');
}

// V4.3: a single visible breadcrumb and a matching JSON-LD hierarchy.
function breadcrumbNodes(html) {
  const pattern = /<(nav|div|p|ol)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  // Match the opening tag before consuming its contents (avoid swallowing wrappers).
  const opening = /<(nav|div|p|ol)\b([^>]*?(?:\bclass=["'][^"']*(?:breadcrumb|pb-guide-crumb|\bcrumbs?\b|\bmini\b)[^"']*["']|\baria-label=["'](?:Migas de pan|Ruta de navegación|Breadcrumbs?)["'])[^>]*)>([\s\S]*?)<\/\1>/gi;
  return [...html.matchAll(opening)].filter(m => /<a\b[^>]*href=["'](?:\/|https:\/\/www\.papelesdelbebe\.es\/)["']/i.test(m[3]));
}
function normalizeBuiltBreadcrumbs() {
  const base = 'https://www.papelesdelbebe.es';
  const { TERRITORY_BY_GUIDE, TERRITORY_BY_SLUG } = require('./territories.cjs');
  const territoryMap = {...TERRITORY_BY_GUIDE, 'titulo-familia-monoparental-cataluna':'cataluna','ca/ajut-naixement-catalunya':'cataluna'};
  for (const [oldSlug,newSlug] of EVERGREEN_MOVES) if (territoryMap[oldSlug]) territoryMap[newSlug]=territoryMap[oldSlug];
  const escapeHtml = value => String(value).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const clean = value => String(value || '').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
  const counters = {checked:0,removed:0,regional:0};
  walk(OUT, full => {
    if (!full.endsWith('/index.html')) return;
    let html = fs.readFileSync(full,'utf8');
    const rel = path.relative(OUT,full).replace(/\\/g,'/');
    const slug = rel.replace(/\/index\.html$/,'');
    if (rel === 'index.html' || slug === '404') return;
    const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
    if (canonical !== base+'/'+slug+'/' || /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return;
    if (!/<main\b[^>]*>/i.test(html)) return;
    counters.checked++;
    const h1=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
    let prior=null;
    let breadcrumbId;
    // Remove only breadcrumb nodes; keep WebPage, FAQ, Article and all other schemas.
    const prune = node => {
      if (Array.isArray(node)) return node.map(prune).filter(x=>x!==null);
      if (!node || typeof node!=='object') return node;
      if (node['@type']==='BreadcrumbList') {
        // The WebPage schema can reference this node by @id.
        if (!breadcrumbId && typeof node['@id'] === 'string') breadcrumbId = node['@id'];
        if (!prior && Array.isArray(node.itemListElement)) prior=node.itemListElement.map(x=>({name:clean(x.name||x.item?.name),url:typeof x.item==='string'?x.item:(x.item?.['@id']||x.item?.url||'')}));
        return null;
      }
      const out={...node};
      if (out['@graph']) out['@graph']=prune(out['@graph']);
      return out;
    };
    html=html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,(all,body)=>{
      try {const data=JSON.parse(body),next=prune(data);return next===null?'':all.replace(body,()=>JSON.stringify(next));} catch(_){return all;}
    });
    const old=breadcrumbNodes(html);
    let items=prior;
    if (!items || items.length<2 || items.at(-1).url!==canonical) {
      const best=old.sort((a,b)=>b[3].length-a[3].length)[0];
      const links=best?[...best[3].matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(x=>({name:clean(x[2]),url:x[1].startsWith('/')?base+x[1]:x[1]})):[];
      items=links.length&&links[0].url===base+'/'?links:[{name:'Inicio',url:base+'/'}];
      items=items.filter(x=>x.url!==canonical);
      items.push({name:h1,url:canonical});
    }
    const region=territoryMap[slug];
    if(region){
      const label=slug.startsWith('titulo-familia-numerosa-')?'Título de familia numerosa':slug.startsWith('titulo-familia-monoparental-')?'Título de familia monoparental':slug.startsWith('tarjeta-sanitaria-bebe-')?'Tarjeta sanitaria del bebé':(items.at(-1)?.name||h1);
      items=[{name:'Inicio',url:base+'/'},{name:'Comunidades',url:base+'/comunidades/'},{name:TERRITORY_BY_SLUG[region].name,url:base+'/comunidades/'+region+'/'},{name:label,url:canonical}];
      counters.regional++;
    }
    const ownRegion=slug.startsWith('comunidades/')&&TERRITORY_BY_SLUG[slug.slice(12)];
    if(ownRegion) items=[{name:'Inicio',url:base+'/'},{name:'Comunidades',url:base+'/comunidades/'},{name:ownRegion.name,url:canonical}];
    if (CA_REGIONAL_PAGES.has(rel)) items = slug === 'ca/comunitats/catalunya' ? [{name:'Inici',url:base+'/'},{name:'Comunitats',url:base+'/comunidades/'},{name:'Catalunya',url:canonical}] : [{name:'Inici',url:base+'/'},{name:'Catalunya',url:base+'/ca/comunitats/catalunya/'},{name:h1,url:canonical}];
    for(const m of old) {html=html.replace(m[0],'');counters.removed++;}
    if(slug==='ayudas-nacimiento') items=[{name:'Inicio',url:base+'/'},{name:'Ayudas',url:canonical}];
    const parts=items.map((x,i)=>i===items.length-1?'<span aria-current="page">'+escapeHtml(x.name)+'</span>':'<a href="'+escapeHtml(x.url.startsWith(base+'/')?x.url.slice(base.length):x.url)+'">'+escapeHtml(x.name)+'</a>');
    const nav='<nav class="pb-guide-crumb pb-breadcrumb-standard" aria-label="'+(CA_REGIONAL_PAGES.has(rel)?'Ruta de navegació':'Ruta de navegación')+'">'+parts.join(' <span class="pb-breadcrumb-sep" aria-hidden="true">›</span> ')+'</nav>';
    html=html.replace(/<main\b[^>]*>/i,m=>m+'\n'+nav);
    if(!html.includes('href="/breadcrumbs.css"')) html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/breadcrumbs.css">\n</head>');
    const schema={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,item:x.url}))};
    if (breadcrumbId) schema['@id'] = breadcrumbId;
    html=html.replace(/<\/head>/i,'<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>\n</head>');
    fs.writeFileSync(full,html);
  });
  console.log('Breadcrumbs V4.3: '+JSON.stringify(counters));
}
function validateSiteArchitecture() {
  const urls = [...fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const errors = [];
  const required = NAV_ITEMS.map(([href]) => 'href="' + href + '"');
  for (const url of urls) {
    const slug = url.replace('https://www.papelesdelbebe.es/', '').replace(/\/$/, '');
    const file = path.join(OUT, slug, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    if (slug && slug !== '404') {
      const matches = breadcrumbNodes(html);
      if (matches.length !== 1 || !matches[0][0].includes('pb-breadcrumb-standard') || !html.includes('href="/breadcrumbs.css"'))
        errors.push(slug + ': falta breadcrumb único o estilo compartido');
    }
    if (/<header\b/i.test(html)) {
      const nav = html.match(/<nav\b[^>]*class="nav-principal"[^>]*>[\s\S]*?<\/nav>/i)?.[0] || '';
      if (!nav || required.some(href => !nav.includes(href))) errors.push(slug + ': menú principal incompleto');
    }
    const schemaNodes = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(([, body]) => {
      try {
        const data = JSON.parse(body);
        return [data, ...(data?.['@graph'] || [])];
      } catch { return []; /* JSON-LD parsing is covered by audit(). */ }
    });
    for (const node of schemaNodes) {
      const ref = node?.breadcrumb;
      if (!ref?.['@id'] || Object.keys(ref).length !== 1) continue;
      if (!schemaNodes.some(candidate => candidate?.['@id'] === ref['@id'] && candidate['@type'] === 'BreadcrumbList' && candidate.itemListElement?.length >= 2)) {
        errors.push(slug + ': referencia breadcrumb sin BreadcrumbList válido: ' + ref['@id']);
      }
    }
    if (GUIDE_BREADCRUMBS[slug]) {
      if (!/class=["'][^"']*\bpb-guide-crumb\b/.test(html)) errors.push(slug + ': falta breadcrumb visible');
      const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
      let validBreadcrumb = false;
      for (const [, contents] of schemas) {
        try {
          const schema = JSON.parse(contents);
          if (schema['@type'] !== 'BreadcrumbList') continue;
          const last = schema.itemListElement?.at(-1);
          if (last?.item === url && schema.itemListElement.length === GUIDE_BREADCRUMBS[slug].length + 2) validBreadcrumb = true;
        } catch { /* another script; covered by other SEO checks */ }
      }
      if (!validBreadcrumb) errors.push(slug + ': BreadcrumbList incompleto o distinto de canonical');
    }
  }
  const ui = fs.readFileSync(path.join(OUT, 'global-ui.js'), 'utf8');
  if (!ui.includes('const NAV_ITEMS = ' + JSON.stringify(NAV_ITEMS))) errors.push('Cliente y servidor no comparten navegación');
  if (errors.length) throw new Error('Arquitectura V4 inválida:\n' + errors.slice(0, 30).join('\n'));
  console.log('Arquitectura V4 OK: ' + urls.length + ' URLs, navegación y breadcrumbs explícitos.');
}

copyAll();
generateEvergreenRegionalPages();
normalizeBuiltBreadcrumbs();
finalizeCatalanSelectors();
// Shared desktop layout, after all page-specific stylesheet links.
walk(OUT, full => {
  if (!full.endsWith('.html')) return;
  const html = fs.readFileSync(full, 'utf8');
  if (!/<main\b/i.test(html) || !/<\/head>/i.test(html)) return;
  fs.writeFileSync(full, html.replace(/<\/head>/i, '<link rel="stylesheet" href="/desktop-compact.css?v=20261203-3">\n</head>'));
});
generateSitemap();
generateSiteSearchIndex();
audit(OUT);
validatePrioritySeo();
validatePublishedSitemap();
validateCatalanHub();
validateSiteArchitecture();
validateTerritorialArchitecture(OUT);
