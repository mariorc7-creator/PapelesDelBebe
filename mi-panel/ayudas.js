(() => {
  const routes = JSON.parse(document.getElementById('rutasMadrid').textContent);
  const key = window.PBPlan?.trackingKey || 'papelesbebe_seguimiento_ayudas_v1';
  const panel = document.getElementById('allTasks');
  const guide = routes.find(r => document.getElementById(r.anchor));
  const target = panel || document.getElementById(guide?.anchor) ||
    document.getElementById('prestaciones-madrid-2026') || document.querySelector('main h1');
  const root = document.createElement('section');
  root.id = 'mis-ayudas-madrid';
  root.innerHTML = `
    <h2>Seguimiento de ayudas de Madrid</h2>
    <p>Guarda tu propia revisión en este navegador. Solo la sede oficial confirma el estado y los plazos. Aquí no se envían solicitudes ni avisos.</p>
    <div class="am-saved"></div>
    <label>¿Qué organismo figura en el resguardo?
      <select><option value="">Elige una ayuda</option>
      <option value="cm-natalidad-a76">Comunidad de Madrid · mensual</option>
      <option value="ayto-madrid-cheque-2026-27">Ayuntamiento de Madrid · pago único</option>
      <option value="?">No lo sé</option></select>
    </label>
    <div class="am-edit"></div><p role="status"></p>
    ${panel ? '' : '<a href="/mi-panel/#mis-ayudas-madrid">Ver mis ayudas en Mi Panel →</a>'}`;
  if (panel) panel.after(root);
  else if (guide) target.after(root);
  else (target.closest('section') || target).after(root);
  const choice = root.querySelector('select');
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
  function render() {
    notice.textContent = '';
    const data = read() || {};
    const saved = root.querySelector('.am-saved');
    saved.replaceChildren();
    for (const r of routes) {
      const item = data[r.id];
      if (!item) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = r.name + ' · ' + r.edition + ' — ' + item.status +
        (item.date ? ' · Revisar el ' + item.date.split('-').reverse().join('/') : '') + ' · Editar';
      button.onclick = () => { choice.value = r.id; render(); editor.querySelector('select').focus(); };
      saved.append(button);
    }
    const route = routes.find(r => r.id === choice.value);
    if (!route) {
      editor.innerHTML = choice.value === '?' ? `<p>Busca el destinatario o el número de procedimiento en el justificante. A76 corresponde a la ayuda mensual de la Comunidad. Si pone Ayuntamiento de Madrid, comprueba el año del cheque bebé. Si aún tienes dudas, consulta las fichas antes de guardar.</p>
        ${routes.map(r => '<p><a href="'+r.apply+'">'+r.name+' · '+r.edition+'</a></p>').join('')}` : '';
      return;
    }
    const item = data[route.id];
    const regional = route.id === 'cm-natalidad-a76';
    editor.innerHTML = `<h3>${route.name} · ${route.edition}</h3>
      <p>${regional ? 'Si elegiste notificación electrónica, revisa Cuenta Digital.' : 'Comprueba que el año coincida con tu convocatoria. Consulta las fases y los avisos del BOAM en la ficha municipal.'}</p>
      <p><a href="${route.follow}">${route.label} ↗</a></p>
      <form>
      <label>Mi estado<select required><option value="">Elige el estado</option>${states.map(s => '<option>'+s+'</option>').join('')}</select></label>
      <div class="am-help" hidden>
      <h4>Cómo responder al requerimiento</h4>
      <p>«He recibido un requerimiento para ${route.name}. ¿Qué documentos faltan, en qué formato y hasta qué día puedo aportarlos? ¿Dónde obtengo el justificante?»</p>
      <ul><li>Referencia del expediente y escrito de respuesta, si se exige.</li>
      <li>Cada anexo solicitado, legible y firmado cuando corresponda.</li>
      <li>Autorización de representación, si procede.</li></ul>
      <p>${regional ? 'En Cuenta Digital busca tu solicitud y elige aportar documentación.' : 'Busca el requerimiento de tu convocatoria y usa el canal de aportación que indique la publicación municipal.'} Respeta el plazo del aviso y conserva el resguardo. Evita presentar otra solicitud.</p>
      <a href="${route.follow}">${regional ? 'Abrir Cuenta Digital' : 'Ver requerimientos y tramitación municipal'} ↗</a></div>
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
  choice.value = guide?.id || '';
  choice.onchange = render;
  window.addEventListener('storage', e => { if (!e.key || e.key === key) render(); });
  window.addEventListener('ayudasBorradas', () => { choice.value = ''; render(); });
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  render();
})();
