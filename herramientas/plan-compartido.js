// Adaptadores de las herramientas. El perfil solo cambia al guardar explícitamente.
(() => {
  const byId = id => document.getElementById(id);
  const profile = PBPlan.family();
  // Los borradores antiguos solo rellenan su propia herramienta, nunca el perfil.
  let draft = {};
  if (!PBPlan.hasAnswers()) {
    try {
      const workspace = JSON.parse(localStorage.getItem('papelesbebe_workspace_v1'));
      draft = workspace?.tools?.[location.pathname]?.fields || {};
    } catch (_) {}
  }
  const format = date => date.split('-').reverse().join('/');
  function offer(container, tool, changes, summary, note) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool-cta secondary';
    button.textContent = 'Guardar en Mi Panel';
    const info = document.createElement('p');
    info.textContent = note + ' Solo en este navegador.';
    const status = document.createElement('p');
    status.setAttribute('role','status');
    const link = document.createElement('a');
    link.href = '/mi-panel/';
    link.textContent = 'Ver Mi Panel →';
    button.onclick = () => {
      if (!PBPlan.updateFamily(changes, tool, summary)) {
        status.textContent = 'No se ha podido guardar. Comprueba el almacenamiento del navegador.';
        return;
      }
      button.disabled = true;
      status.textContent = 'Guardado en Mi Panel. ';
      status.append(link);
    };
    container.replaceChildren(info, button, status);
  }

  if (byId('simuladorForm')) {
    byId('laboral').value = profile.situacionLaboral || draft.laboral || '';
    byId('familia').value = profile.familia || draft.familia || '';
    byId('multiple').checked = profile.nacimientoMultiple === true;
    byId('discapacidad').checked = profile.discapacidadProgenitor === true;
    byId('ninguna').checked = profile.nacimientoMultiple === false && profile.discapacidadProgenitor === false;
    window.addEventListener('papelesbebe:simulacion-ayudas', event => {
      const {comunidad, laboral, familia, candidates} = event.detail;
      offer(byId('pbSaveAid'), 'Aid', {comunidad, situacionLaboral:laboral, familia},
        {text:comunidad+' · '+candidates.length+' ayudas para revisar', guias:event.detail.guias},
        'Guarda la lista de ayudas y actualiza tu comunidad y situación laboral y familiar. No se copian las respuestas sobre circunstancias especiales.');
    });
  }

  if (byId('pbPermitWizard')) {
    byId('fecha').value = profile.fechaNacimiento || profile.fechaPrevista || draft.fecha || '';
    byId('tipo').value = profile.monoparental || draft.tipo === 'mono' ? 'mono' : 'general';
    byId('pbPermitWizard').elements.multiple.checked = profile.nacimientoMultiple === true;
  }
  const permit = byId('pbSavePermit');
  if (permit) {
    const {date, kind, weeks, end} = permit.dataset;
    const expected = date === profile.fechaPrevista || new Date(date+'T00:00:00') > new Date();
    const changes = {monoparental:kind === 'mono', fechaNacimiento:expected ? '' : date, fechaPrevista:expected ? date : ''};
    const label = (expected ? 'Parto previsto' : 'Nacimiento')+' el '+format(date);
    offer(permit, 'Permit', changes, label+' · '+weeks+' semanas orientativas · Bloque obligatorio hasta el '+end,
      label+'. Actualiza la fecha y la situación familiar del plan.');
  }

  // Generar la ruta en el dispositivo evita incluir la fecha en la URL.
  const calendar = document.querySelector('form[action="/api/calendario-90-dias"]');
  if (calendar) {
    const field = byId('fecha');
    field.value = profile.fechaNacimiento || draft.fecha || '';
    calendar.addEventListener('submit', event => {
      event.preventDefault();
      const date = field.value;
      const root = document.createElement('div');
      root.id = 'pbCalendarApp';
      root.dataset.birth = date;
      const save = document.createElement('div');
      const edit = document.createElement('a');
      edit.href = location.pathname;
      edit.textContent = 'Cambiar fecha';
      calendar.replaceWith(edit, save, root);
      window.PBRenderCalendar(root);
      offer(save, 'Calendar', {fechaNacimiento:date}, 'Desde el '+format(date),
        'Actualiza el nacimiento al '+format(date)+'. Las marcas de trámites se comparten automáticamente.');
    });
  }
})();
