(() => {
  'use strict';
  const field = document.getElementById('pbFindInput');
  const results = document.getElementById('pbFindResults');
  if (!field || !results) return;

  // El mismo índice que utiliza el buscador de ayudas: todas las URLs canónicas
  // publicadas en el sitemap, regeneradas en cada despliegue.
  const normalize = value => (value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const filler = new Set('a al como de del el en la las los mi para por que quiero un una y'.split(' '));
  const aliases = {
    '/permiso-nacimiento-cuidado-menor/': 'baja maternidad paternidad',
    '/registro-civil-bebe/': 'registrar inscribir',
    '/empadronar-bebe/': 'empadronamiento padron',
    '/tarjeta-sanitaria-bebe/': 'cartilla sanitaria'
  };
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.style.display = 'block';
  field.after(status);
  let pages = [];
  let loading = true;
  let unavailable = false;

  const showMessage = message => {
    status.textContent = message;
    results.hidden = true;
  };

  function render() {
    const q = normalize(field.value);
    results.replaceChildren();
    status.textContent = '';
    if (!q) {
      results.hidden = true;
      return;
    }
    results.hidden = false;
    if (loading) {
      showMessage('Buscando entre las guías publicadas…');
      return;
    }
    if (unavailable) {
      showMessage('No se pudo cargar el buscador. Prueba a recargar la página o utiliza las categorías de abajo.');
      return;
    }
    const terms = q.split(' ').filter(word => !filler.has(word));
    const specific = terms.filter(word => word !== 'bebe');
    const words = specific.length ? specific : terms;
    if (!words.length) {
      results.hidden = true;
      return;
    }
    // Una incidencia de inscripción no se resuelve en una guía sanitaria.
    const birthCertificate = field.dataset.findScope === 'tramites'
      && /\bcertificado (?:literal )?(?:de )?nacimiento\b/.test(q)
      && /\b(?:no me llega|no me ha llegado|no he recibido|no recibo)\b/.test(q);
    const registration = pages.find(page => page.url === '/registro-civil-bebe/');
    const matches = birthCertificate && registration ? [{ page: registration }] : pages.map(page => {
      const title = normalize([page.title, aliases[page.url]].join(' '));
      const region = normalize(page.region);
      const slug = normalize(page.url);
      const searchable = normalize([title, page.description, page.keywords, page.region, page.url].join(' '));
      if (!words.every(word => searchable.includes(word))) return null;
      const score = words.reduce((total, word) =>
        total + (aliases[page.url]?.split(' ').includes(word) ? 5 : 0)
              + (title.includes(word) ? 6 : 0)
              + (region.includes(word) ? 4 : 0)
              + (slug.includes(word) ? 3 : 0), 0);
      return { page, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score ||
      a.page.title.localeCompare(b.page.title, 'es')).slice(0, 12);

    if (!matches.length) {
      showMessage('No encontramos esa búsqueda. Prueba con menos palabras o consulta las categorías de abajo.');
      return;
    }
    status.textContent = matches.length === 1 ? '1 guía encontrada' : matches.length + ' guías destacadas';
    for (const { page } of matches) {
      const a = document.createElement('a');
      a.href = page.url;
      const strong = document.createElement('strong');
      strong.textContent = page.title;
      const small = document.createElement('small');
      small.textContent = page.description || (page.region ? 'Guía de ' + page.region : 'Guía práctica');
      a.append(strong, small);
      results.append(a);
    }
  }

  field.addEventListener('input', render);
  field.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    const first = results.querySelector('a');
    if (first) {
      event.preventDefault();
      first.focus();
    }
  });
  fetch('/site-search-index.json', { cache: 'no-cache' })
    .then(response => {
      if (!response.ok) throw new Error('Índice HTTP ' + response.status);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('Índice inválido');
      pages = data;
    })
    .catch(() => { unavailable = true; })
    .finally(() => { loading = false; render(); });
})();
