(() => {
  const catalog = document.getElementById('rutasAyudas');
  const routes = JSON.parse(catalog.textContent);
  const territories = new Map(routes.map(r => [r.slug,r.territory]));
  const key = window.PBPlan?.trackingKey || 'papelesbebe_seguimiento_ayudas_v1';
  const panel = document.getElementById('allTasks');
  const guide = routes.find(r => r.id === catalog.dataset.guide && r.anchor);
  const target = panel || document.getElementById(guide?.anchor) ||
    document.querySelector('.pb-aid') || document.querySelector('main h1, h1, main');
  const root = document.createElement('section');
  root.id = 'mis-ayudas';
  root.innerHTML = `
    <h2>Seguimiento de ayudas y deducciones</h2>
    <p>Elige dónde hiciste la gestión. Puedes consultar otro territorio sin cambiar la comunidad de tu plan.</p>
    <p>Guarda tu propia revisión en este navegador. Solo la sede oficial confirma el estado y los plazos. Aquí no se envían solicitudes ni avisos.</p>
    <div class="am-saved"></div>
    <label>Comunidad o ciudad autónoma
      <select class="am-region"><option value="">Elige un territorio</option></select>
    </label>
    <label class="am-choice">¿Qué organismo figura en el resguardo?
      <select></select>
    </label>
    <label class="am-tax" hidden>Ejercicio de la declaración
      <select></select>
    </label>
    <div class="am-edit"></div><p role="status"></p>
    ${panel ? '' : '<a href="/mi-panel/#mis-ayudas">Ver mis ayudas en Mi Panel →</a>'}`;
  if (panel) document.getElementById('moreSteps').after(root);
  else if (guide) target.after(root);
  else if (target.matches('.pb-aid')) target.after(root);
  else (target.closest('section') || target).after(root);
  if (!panel && (location.hash === '#mis-ayudas-madrid' || location.hash === '#mis-ayudas')) root.scrollIntoView();
  const region = root.querySelector('.am-region');
  for (const [slug, name] of territories) region.add(new Option(name,slug));
  const choice = root.querySelector('.am-choice select');
  const year = root.querySelector('.am-tax select');
  const currentYear = new Date().getFullYear();
  for (let y = currentYear; y >= 2020; y--) year.add(new Option(String(y),String(y)));
  year.onchange = render;
  function forYear(route, y) {
    return route.byYear ? {...route,baseId:route.id,exercise:y,id:route.id+'-'+y,edition:'Modelo 100 · '+y} : route;
  }
  function selectRegion(slug, id, exercise) {
    year.value = exercise || String(currentYear-1);
    region.value = territories.has(slug) ? slug : '';
    const options = routes.filter(r => r.slug === region.value);
    choice.parentElement.hidden = !options.length;
    choice.replaceChildren(new Option('Elige una gestión',''));
    for (const r of options) choice.add(new Option(r.name,r.id));
    choice.add(new Option('No lo sé','?'));
    choice.value = id || (options.length === 1 ? options[0].id : '');
    render();
  }
  const editor = root.querySelector('.am-edit');
  const notice = root.querySelector('[role=status]');
  const states = ['Quiero solicitarla','Presentada','Me piden documentación','Resuelta'];
  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{}');
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch (_) {}
    notice.textContent = 'No se pueden leer tus ayudas en este navegador.';
    return null;
  }
  function save(route, value) {
    const data = read();
    if (!data) return;
    if (value) data[route.id] = value;
    else delete data[route.id];
    try {
      if (Object.keys(data).length) localStorage.setItem(key, JSON.stringify(data));
      else localStorage.removeItem(key);
    } catch (_) {
      notice.textContent = 'No se pudo guardar. Comprueba el almacenamiento del navegador.';
      return;
    }
    render();
    notice.textContent = value ? 'Guardado en Mi Panel.' : 'Ayuda retirada de tu seguimiento.';
    window.dispatchEvent(new Event('ayudasActualizadas'));
  }
  const routeName = r => !r.edition || r.name.toLowerCase().includes(r.edition.toLowerCase())
    ? r.name : r.name + ' · ' + r.edition;
  function render() {
    notice.textContent = '';
    const data = read() || {};
    const saved = root.querySelector('.am-saved');
    saved.replaceChildren();
    const records = routes.flatMap(r => r.byYear ? Array.from(year.options, o => forYear(r,o.value)) : [r]);
    for (const r of records) {
      const item = data[r.id];
      if (!item) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = routeName(r) + ' — ' + item.status +
        (typeof item.date === 'string' && item.date ? ' · Revisar el ' + item.date.split('-').reverse().join('/') : '') + ' · Editar';
      button.onclick = () => { selectRegion(r.slug, r.baseId || r.id, r.exercise); editor.querySelector('select').focus(); };
      saved.append(button);
    }
    const selected = routes.find(r => r.id === choice.value);
    year.parentElement.hidden = !selected?.byYear;
    const route = selected && forYear(selected,year.value);
    if (!route) {
      editor.innerHTML = choice.value === '?' ? `<p>Busca el destinatario o el número de procedimiento en el justificante. ${region.value === 'comunidad-de-madrid' ? 'A76 corresponde a la ayuda mensual de la Comunidad. Si pone Ayuntamiento de Madrid, comprueba el año del cheque bebé.' : 'Comprueba que el trámite, el organismo y la convocatoria coincidan.'} Si aún tienes dudas, consulta las fichas antes de guardar.</p>
        ${routes.filter(r => r.slug === region.value).map(r => '<p><a href="'+r.apply+'">'+routeName(r)+'</a></p>').join('')}` : '';
      return;
    }
    const item = data[route.id];
    const municipal = route.id === 'ayto-madrid-cheque-2026-27';
    const regional = route.id === 'cm-natalidad-a76';
    editor.innerHTML = `<h3>${routeName(route)}</h3>
      <p>${regional ? 'Si elegiste notificación electrónica, revisa Cuenta Digital.' : municipal ? 'Comprueba que el año coincida con tu convocatoria. Consulta las fases y los avisos del BOAM en la ficha municipal.' : route.channel}</p>
      <p>${route.prepare} <a href="${route.apply}">${route.byYear ? 'Consultar el modelo 100' : 'Ficha oficial y requisitos'} →</a></p>
      <p><a href="${route.follow}">${route.label} →</a></p>
      <form>
      <label>Mi estado<select required><option value="">Elige el estado</option>${states.map(s => '<option>'+s+'</option>').join('')}</select></label>
      <div class="am-help" hidden>
      <h4>Cómo responder al requerimiento</h4>
      <p>«He recibido un requerimiento para ${route.name}. ¿Qué documentos faltan, en qué formato y hasta qué día puedo aportarlos? ¿Dónde obtengo el justificante?»</p>
      <ul><li>Referencia del expediente y escrito de respuesta, si se exige.</li>
      <li>Cada anexo solicitado, legible y firmado cuando corresponda.</li>
      <li>Autorización de representación, si procede.</li></ul>
      <p>${regional ? 'En Cuenta Digital busca tu solicitud y elige aportar documentación.' : municipal ? 'Busca el requerimiento de tu convocatoria y usa el canal de aportación que indique la publicación municipal.' : 'Consulta el aviso de ' + route.agency + ' y usa la vía de respuesta indicada en el requerimiento.'} Respeta el plazo del aviso y conserva el resguardo. Evita presentar otra solicitud.</p>
      <a href="${route.follow}">${regional ? 'Abrir Cuenta Digital' : municipal ? 'Ver requerimientos y tramitación municipal' : route.label} →</a></div>
      <label>Fecha personal de revisión (opcional)<input type="date" min="1900-01-01" max="9999-12-31"></label>
      <button type="button" class="am-clear">Quitar fecha</button>
      <button type="submit">Guardar en Mi Panel</button>
      ${item ? '<button type="button" class="am-remove">Dejar de seguir</button>' : ''}</form>`;
    const form = editor.querySelector('form');
    const status = form.querySelector('select');
    const date = form.querySelector('input');
    status.value = item?.status || '';
    date.value = item?.date || '';
    status.onchange = () => { form.querySelector('.am-help').hidden = status.value !== states[2]; };
    status.onchange();
    form.querySelector('.am-clear').onclick = () => {
      date.value = '';
      notice.textContent = 'Guarda el cambio para quitar la fecha de Mi Panel.';
    };
    form.onsubmit = e => {
      e.preventDefault();
      save(route, {id:route.id, agency:route.agency, edition:route.edition, status:status.value, date:date.value});
    };
    if (item) form.querySelector('.am-remove').onclick = () => save(route, null);
  }
  const home = () => catalog.dataset.region || window.PBPlan?.getRegion() || '';
  region.onchange = () => selectRegion(region.value);
  document.getElementById('pbPanelRegion')?.addEventListener('change', () => selectRegion(home()));
  choice.onchange = render;
  window.addEventListener('storage', e => { if (!e.key || e.key === key) render(); });
  window.addEventListener('ayudasBorradas', () => selectRegion(home()));
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  selectRegion(home(), catalog.dataset.guide);
})();
