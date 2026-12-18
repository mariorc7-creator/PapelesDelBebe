(() => {
  const favoritesKey = 'papelesbebe_favorite_tools_v1';
  const workspaceKey = 'papelesbebe_workspace_v1';
  const groups = [...document.querySelectorAll('.catalogue-group')];
  const cards = [...document.querySelectorAll('[data-tool]')];
  const byId = new Map(cards.map(card => [card.dataset.tool, card]));
  const controls = document.querySelector('#catalogue-controls');
  const search = document.querySelector('#pbToolSearch');
  const status = document.querySelector('#catalogue-status');
  const reset = document.querySelector('#catalogue-reset');
  const filters = [...document.querySelectorAll('button[data-filter]')];
  const stage = document.querySelector('#catalogue-stage');
  const lactancia = document.querySelector('#catalogue-lactancia');
  const favoriteCount = document.querySelector('#saved-count');
  const normalize = value => value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const fillers = new Set(('a al como cual cuales cuanto cuanta cuantos cuantas de del el la las los mi mis me para por que quien se un una unos unas y puedo necesito quiero saber pedir solicitar hacer sacar obtener corresponde toca dura dan').split(' '));
  const alternatives = {
    permiso: 'baja permiso licencia nacimiento maternidad paternidad progenitores laboral',
    sanitaria: 'tarjeta sanitaria pediatra seguridad social inss tsi sip cip catsalut beneficiario alta',
    padron: 'padron padronal empadronamiento empadronar domicilio municipio residencia',
    buscador: 'beneficio subvencion subsidio prestacion ayuda cheque deduccion cobrar',
    fotos: 'fotos fotografia fotografias collage'
  };
  function queryWords(value) {
    const words = normalize(value).match(/[a-z0-9]+/g) || [];
    const meaningful = words.filter(word => !fillers.has(word));
    return meaningful.length ? meaningful : words;
  }
  const index = new Map(cards.map(card => [
    card, normalize(card.textContent + ' ' + (card.dataset.keywords || '') + ' ' + (alternatives[card.dataset.tool] || ''))
  ]));

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function readFavorites() {
    const saved = read(favoritesKey);
    return new Set(Array.isArray(saved) ? saved.filter(id => byId.has(id)) : []);
  }

  let favorites = readFavorites();
  let activeFilter = 'all';
  const favoriteButtons = new Map();

  function render() {
    const words = queryWords(search.value);
    let count = 0;
    for (const card of cards) {
      const id = card.dataset.tool;
      const saved = favorites.has(id);
      const button = favoriteButtons.get(card);
      button.textContent = saved ? '★' : '☆';
      button.setAttribute('aria-pressed', String(saved));
      card.hidden = !words.every(word => index.get(card).includes(word))
        || (activeFilter === 'saved' && !saved)
        || (activeFilter !== 'all' && activeFilter !== 'saved'
          && card.closest('[data-group]').dataset.group !== activeFilter);
      count += Number(!card.hidden);
    }
    for (const group of groups) group.hidden = !group.querySelector('.catalogue-card:not([hidden])');
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter));

    favoriteCount.textContent = favorites.size;
    reset.hidden = !words.length && activeFilter === 'all';
    if (stage) stage.hidden = words.length > 0 || activeFilter !== 'all';
    if (lactancia) lactancia.hidden = count > 0 || !words.includes('lactancia');
    if (count) {
      status.textContent = count === 1 ? '1 herramienta' : count + ' herramientas';
    } else {
      status.textContent = activeFilter === 'saved' && !favorites.size
        ? 'Todavía no tienes favoritas. Usa la estrella de una herramienta para guardarla.'
        : 'No encontramos herramientas con estos filtros.';
    }
  }

  for (const card of cards) {
    const id = card.dataset.tool;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalogue-save';
    button.setAttribute('aria-label', 'Favorita: ' + card.querySelector('h4').textContent);
    button.addEventListener('click', () => {
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      let stored = true;
      try {
        localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
      } catch {
        stored = false;
      }
      render();
      if (card.hidden) document.querySelector('[data-filter="saved"]').focus();
      if (!stored) status.textContent += ' · Disponibles mientras esta página siga abierta.';
    });
    favoriteButtons.set(card, button);
    card.append(button);
  }

  function library() {
    if(!/^#biblioteca(?:\/[a-z-]+)?$/.test(location.hash)) return;
    search.value='';
    activeFilter='modelos';
    render();
    document.getElementById('biblioteca').scrollIntoView();
  }
  window.addEventListener('hashchange',library);
  for (const button of filters) {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      render();
    });
  }
  search.addEventListener('input', render);
  reset.addEventListener('click', () => {
    search.value = '';
    activeFilter = 'all';
    render();
    search.focus();
  });
  controls.hidden = false;
  library();
  render();

  const routes = {
    antes: [['permiso', 'Planifica el permiso por nacimiento'], ['documentos', 'Prepara los documentos'], ['regalos', 'Crea la lista de nacimiento']],
    nacimiento: [['calendario', 'Organiza los primeros 90 días'], ['sanitaria', 'Prepara la tarjeta sanitaria'], ['buscador', 'Consulta posibles ayudas']],
    despues: [['buscador', 'Revisa las ayudas de tu comunidad'], ['calendario', 'Sigue las gestiones pendientes'], ['fotos', 'Reúne las fotos del primer año']]
  };
  const routesContainer = document.querySelector('#route-controls');
  const routeButtons = [...routesContainer.querySelectorAll('button')];
  const routeLinks = document.querySelector('#route-links');
  for (const button of routeButtons) {
    button.addEventListener('click', () => {
      for (const option of routeButtons) option.setAttribute('aria-pressed', String(option === button));
      routeLinks.replaceChildren(...routes[button.dataset.route].map(([id, label]) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = byId.get(id).querySelector('a').href;
        link.textContent = label;
        item.append(link);
        return item;
      }));
    });
  }
  routesContainer.hidden = false;

  function renderResume() {
    const workspace = read(workspaceKey);
    const path = workspace?.last?.path;
    const card = cards.find(item => item.dataset.tool.startsWith('modelo-') ? path === '/herramientas/#' + item.dataset.tool : item.querySelector('a').getAttribute('href') === path);
    const hasProgress = ['change', 'submit', 'result', 'document'].includes(workspace?.last?.reason)
      || Boolean(Object.keys(workspace?.tools?.[path]?.fields || {}).length);
    const resume = document.querySelector('#catalogue-resume');
    resume.hidden = !card || !hasProgress;
    if (resume.hidden) return;
    document.querySelector('#resume-title').textContent = card.querySelector('h4').textContent;
    document.querySelector('#resume-link').href = card.querySelector('a').href;
  }

  document.addEventListener('pb-documento',renderResume);
  renderResume();
  window.addEventListener('pageshow', () => {
    favorites = readFavorites();
    render();
    renderResume();
  });
  window.addEventListener('storage', event => {
    if (event.key === favoritesKey || event.key === null) {
      favorites = readFavorites();
      render();
    }
    if (event.key === workspaceKey || event.key === null) renderResume();
  });
})();
