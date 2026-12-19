// Portada y panel usan identificadores de URL. El cuestionario conserva los
// nombres empleados por los evaluadores y las respuestas de versiones anteriores.
window.PBPlan = (() => {
  'use strict';
  const regionKey = 'pb-home-region-v1';
  const answersKey = 'tramitesFacilesRespuestas';
  const progressKey = 'papelesbebe_que_me_falta_v1';
  const regions = [
    'Andalucía', 'Aragón', 'Asturias', 'Islas Baleares', 'Canarias', 'Cantabria',
    'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Comunidad Valenciana',
    'Extremadura', 'Galicia', 'Comunidad de Madrid', 'Región de Murcia',
    'Navarra', 'País Vasco', 'La Rioja', 'Ceuta', 'Melilla'
  ];
  const slug = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/ +/g, '-');
  const names = new Map(regions.map(name => [slug(name), name]));
  const aliases = new Map([['illes-balears', 'islas-baleares'], ['comunitat-valenciana', 'comunidad-valenciana']]);

  function regionId(value) {
    if (typeof value !== 'string') return '';
    const id = slug(value.trim());
    return aliases.get(id) || (names.has(id) ? id : '');
  }

  function savedAnswers() {
    try {
      const data = JSON.parse(localStorage.getItem(answersKey));
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch (_) {}
    return {};
  }

  function getRegion() {
    try {
      const value = localStorage.getItem(regionKey);
      // Una selección vacía explícita no debe recuperar una comunidad antigua.
      if (value === '') return '';
      return regionId(value) || regionId(savedAnswers().comunidad);
    } catch (_) { return ''; }
  }

  function aidIds(data) {
    const ids = [];
    if (data.comunidad) ids.push(data.comunidad === 'Cataluña' ? 'ayuda-cataluna' : 'ayudas-autonomicas');
    if (data.nacimientoMultiple) ids.push('ayuda-nacimiento-multiple');
    if (data.monoparental || data.discapacidadProgenitor) ids.push('pago-unico-especial');
    return ids;
  }

  function setAidProgress(state, ids, reviewed) {
    const marked = ids.filter(id => reviewed.includes(id));
    const complete = ids.length > 0 && marked.length === ids.length;
    if (state.estados && complete !== (state.ayudas === true)) delete state.estados.ayudas;
    state.ayudas = complete;
    if (marked.length && !state.ayudas) state.ayudasParciales = marked;
    else delete state.ayudasParciales;
  }

  // Al editar el plan, una ayuda recién incorporada siempre empieza pendiente.
  function reconcileAids(previous, current) {
    const before = aidIds(previous);
    const after = aidIds(current);
    if (!before.length || (previous.comunidad === current.comunidad && before.join() === after.join())) return;
    let state;
    try { state = JSON.parse(localStorage.getItem(progressKey)); } catch (_) { return; }
    if (!state || (!state.ayudas && !Array.isArray(state.ayudasParciales))) return;
    const reviewed = state.ayudas ? before : state.ayudasParciales;
    const sameRegion = previous.comunidad === current.comunidad;
    setAidProgress(state, after, reviewed.filter(id => sameRegion || id !== 'ayudas-autonomicas'));
    localStorage.setItem(progressKey, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('papelesbebe:progress', {detail: state}));
  }

  function setRegion(value) {
    const id = regionId(value);
    if (value && !id) return false;
    const data = savedAnswers();
    if (Object.keys(data).length) return saveAnswers({...data, comunidad: names.get(id) || ''});
    try {
      localStorage.setItem(regionKey, id);
      return true;
    } catch (_) { return false; }
  }

  // Los formularios antiguos solo conocen una parte del perfil.
  function saveAnswers(patch) {
    const previous = savedAnswers();
    const data = {...previous, ...patch};
    if (data.fechaNacimiento) delete data.fechaPrevista;
    if (data.monoparental !== false) delete data.numerosa;
    try {
      localStorage.setItem(regionKey, regionId(data.comunidad));
      localStorage.setItem(answersKey, JSON.stringify(data));
      reconcileAids(previous, data);
      return true;
    } catch (_) { return false; }
  }

  function validDate(value, allowFuture = false) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00');
    return (allowFuture || date <= new Date()) && date.getDate() === Number(value.slice(-2));
  }

  function answers() {
    const data = savedAnswers();
    const yesNo = value => typeof value === 'boolean' ? value : null;
    return {
      comunidad: names.get(getRegion()) || '',
      fechaNacimiento: validDate(data.fechaNacimiento) ? data.fechaNacimiento : '',
      situacionLaboral: ['asalariado','autonomo','desempleado','no_trabajo'].includes(data.situacionLaboral) ? data.situacionLaboral : '',
      monoparental: yesNo(data.monoparental),
      nacimientoMultiple: yesNo(data.nacimientoMultiple),
      discapacidadProgenitor: yesNo(data.discapacidadProgenitor)
    };
  }

  // Una previsión sigue siendo una previsión hasta que se confirme el nacimiento.
  function family() {
    const data = savedAnswers();
    const profile = answers();
    const familia = profile.monoparental === true ? 'monoparental' :
      profile.monoparental === false ? (data.numerosa ? 'numerosa' : 'general') : '';
    const fechaPrevista = !profile.fechaNacimiento && validDate(data.fechaPrevista, true) ? data.fechaPrevista : '';
    return {...profile, familia, fechaPrevista};
  }

  function updateFamily(changes, tool, summary) {
    const patch = {comunidad: answers().comunidad, ...changes};
    if ('familia' in patch) {
      patch.monoparental = patch.familia ? patch.familia === 'monoparental' : null;
      patch.numerosa = patch.familia === 'numerosa';
      delete patch.familia;
    }
    if (tool) {
      const results = savedAnswers().resultados;
      patch.resultados = {...results, [tool]: summary};
    }
    return saveAnswers(patch);
  }

  function nextStep(data) {
    if (!data.comunidad) return 1;
    if (!data.fechaNacimiento) return 2;
    if (!data.situacionLaboral) return 3;
    if (data.monoparental === null) return 4;
    if (data.nacimientoMultiple === null) return 5;
    if (data.discapacidadProgenitor === null) return 6;
    return 7;
  }

  const trackingKey = 'papelesbebe_seguimiento_ayudas_v1';
  function clear({includeDocuments = false} = {}) {
    try {
      // Evitar que las guías recuperen marcas desde la copia de las herramientas.
      const workspaceKey = 'papelesbebe_workspace_v1';
      let workspace;
      try { workspace = JSON.parse(localStorage.getItem(workspaceKey)); } catch (_) {}
      if (workspace && typeof workspace === 'object') {
        if (includeDocuments) {
          for (const slug of ['buscador-ayudas','calendario-primeros-90-dias','calculadora-permiso-nacimiento']) {
            const fields = workspace.tools?.['/herramientas/'+slug+'/']?.fields;
            if (fields && typeof fields === 'object') {
              for (const field of ['fecha','tipo','comunidad','laboral','familia']) delete fields[field];
            }
          }
        }
        delete workspace.progress;
        localStorage.setItem(workspaceKey, JSON.stringify(workspace));
      }
      // Solo el panel que avisa de la eliminación de las marcas de documentos puede borrarlas.
      if (includeDocuments) {
        try {
          sessionStorage.removeItem('papelesbebe_shared_context_v1');
          sessionStorage.removeItem('papelesbebe_simulador_ayudas_v1');
        } catch (_) {}
        localStorage.removeItem('pb_guarderia_v1');
        localStorage.removeItem('pb_familia_numerosa_v1');
        localStorage.removeItem(trackingKey);
        localStorage.removeItem('papelesbebe_document_checklist_v1');
        localStorage.removeItem('papelesbebe_prepara_tramites_v1');
      }
      for (const key of [answersKey, regionKey, 'tramitesFacilesCompletados', progressKey]) {
        localStorage.removeItem(key);
      }
      return true;
    } catch (_) { return false; }
  }

  return { family, updateFamily, results: () => savedAnswers().resultados || {}, trackingKey, regionKey, answersKey, progressKey, regions, getRegion, setRegion, saveAnswers, aidIds, setAidProgress,
    hasAnswers: () => Object.keys(savedAnswers()).length > 0,
    regionName: value => names.get(regionId(value)) || '', answers, nextStep, clear };
})();
