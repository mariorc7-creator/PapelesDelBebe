(() => {
  const sources = {
    form: 'https://salut.gencat.cat/pls/rca/RCAPKTSI.SOLICITAR_TSI',
    registro: 'https://www.mjusticia.gob.es/es/ciudadania/tramites/solicitud-inscripcion-nacimiento',
    ss: 'https://sede.seg-social.gob.es/wps/portal/sede/sede/Ciudadanos/asistencia%20sanitaria/202043_tuss?changeLanguage=es',
    guia: 'https://revista.seg-social.es/-/como-dar-de-alta-a-un-beneficiario-en-la-seguridad-social',
    tsi: 'https://catsalut.gencat.cat/ca/coneix-catsalut/acces-sistema-salut/la-tsi/obtencio-tsi/'
  };
  const names = {registro: 'Registro Civil', ss: 'INSS', tsi: 'CatSalut'};
  // Una ficha por documento exacto. Cada uso conserva su fuente y su condición.
  const papers = [
    {
      id: 'dni-progenitor', title: 'DNI del progenitor solicitante',
      where: 'Tu documento de identidad, expedido por la Policía Nacional.',
      uses: {
        registro: 'Aportar para identificarte. También se identifica el otro progenitor si interviene. Si no tienes DNI, consulta qué identificación admite el centro.',
        ss: 'Tener a mano si haces tú la solicitud sin certificado digital. La Seguridad Social pide una foto mostrando el DNI o NIE en esa vía.'
      }, guide: true, conditional: selected => !selected.includes('registro')
    },
    {
      id: 'parte', title: 'Parte médico de alumbramiento',
      where: 'Lo facilita el hospital donde nació el bebé.',
      uses: {registro: 'Aportar en la oficina. Si tramitas desde el hospital, el centro lo adjunta a la declaración.'}
    },
    {
      id: 'declaracion', title: 'Declaración de nacimiento',
      where: 'Pide el formulario al personal del hospital o consulta en la oficina del Registro Civil.',
      uses: {registro: 'Aportar con las firmas que correspondan. Si hay matrimonio, confirma cómo acreditarlo en tu vía.'}
    },
    {
      id: 'literal-registro', title: 'Certificado literal de nacimiento',
      where: 'Lo envía el Registro Civil tras inscribir al bebé.',
      uses: {registro: 'Tener a mano después de la inscripción. Es el resultado del trámite, distinto del parte médico del hospital.'},
      later: true
    },
    {
      id: 'acceso-inss', title: 'Identificación para Tu Seguridad Social',
      where: 'Accede desde la sede de la Seguridad Social con Cl@ve o certificado digital.',
      uses: {ss: 'Tener a mano para el alta por esta vía. Sin certificado, consulta la guía del INSS y prepara también el acceso a tu correo.'},
      guide: true, conditional: true
    },
    {
      id: 'filiacion-inss', title: 'Acreditación de filiación para el INSS',
      where: 'Registro Civil. Si te la piden, consulta la modalidad de certificado de nacimiento admitida o utiliza el libro de familia si consta el bebé.',
      uses: {ss: 'Confirmar solo si procede. Para hijos menores de tres meses no se aporta porque el Registro Civil comunica los datos al INSS.'},
      guide: true, conditional: true
    },
    {
      id: 'derecho-inss', title: 'Acreditación del derecho a asistencia sanitaria',
      where: 'Descárgala en Tu Seguridad Social cuando se reconozca el derecho.',
      uses: {ss: 'Tener a mano tras el alta. Un justificante de solicitud por sí solo no acredita el derecho.'},
      later: true
    },
    {
      id: 'padron-tsi', title: 'Certificado de empadronamiento del bebé',
      where: 'Pídelo al ayuntamiento donde está empadronado.',
      uses: {tsi: 'Confirmar si el CAP puede consultar el padrón. Si no puede, lleva el original expedido hace menos de tres meses.'},
      conditional: true
    },
    {
      id: 'representacion-tsi', title: 'Justificante de representación del bebé',
      where: 'En el Registro Civil puedes pedir el certificado de nacimiento. Confirma la modalidad con el CAP.',
      uses: {tsi: 'Aportar en el CAP al actuar por el bebé. También admite fotocopia del libro de familia o el documento que acredite la representación legal.'}
    },
    {
      id: 'identidad-tsi', title: 'Identificación para el CAP',
      where: 'Localiza el DNI, NIE o pasaporte correspondiente entre tus documentos oficiales.',
      uses: {tsi: 'Confirmar con el CAP de quién necesita identificación y si puede consultarla. No presupongas que el bebé necesita DNI.'},
      conditional: true
    },
    {
      id: 'solicitud-tsi', title: 'Solicitud de la primera tarjeta sanitaria (TSI)',
      where: 'Formulario de CatSalut por internet o en tu centro de atención primaria (CAP).',
      uses: {tsi: 'Aportar una vez que el bebé figure de alta en el INSS y empadronado en Catalunya. Por internet se autoriza la consulta de datos.'}
    }
  ];

  const root = document.querySelector('#prepara');
  const group = 'prepara-v1';
  const selectionKey = 'papelesbebe_prepara_tramites_v1';
  const panel = document.getElementById('carpetaPanel');
  const folder = panel || document.getElementById('carpetaIndividual');
  const select = document.getElementById('tramiteDocs');
  if (!panel) document.getElementById('docsResult').after(folder);

  function showFolder() {
    let ids = [];
    if (panel) {
      try {
        const saved = JSON.parse(localStorage.getItem(selectionKey));
        ids = Object.keys(names).filter(id => Array.isArray(saved) && saved.includes(id));
      } catch (_) {}
    } else {
      const id = select.value === 'sanitaria' ? 'tsi' : select.value;
      if (Object.hasOwn(names, id)) ids = [id];
    }
    folder.hidden = !panel && !ids.length;
    const ready = PBDocuments.checked(group);
    const rows = papers.filter(p => ids.some(id => p.uses[id]) && (!panel || !ready.includes(p.id)));
    folder.innerHTML = '<h2>' + (panel ? 'Documentos pendientes' : 'Carpeta compartida') + '</h2>' +
      (ids.length ? '<p>' + ids.map(id => id === 'tsi' ? 'Primera tarjeta de Cataluña' : names[id]).join(' · ') +
      '</p><p>Revisa qué necesitas en tu caso. Esta carpeta se comparte entre gestiones. Las marcas de la lista general son independientes y ninguna marca presenta una solicitud.</p>' :
      '<p>Elige tus gestiones para ver aquí qué te falta para Registro Civil, INSS o la primera tarjeta sanitaria de Cataluña.</p>') +
      (ids.length && !rows.length ? '<p>Ya tienes preparados los documentos seleccionados.</p>' : '') +
      rows.map(p => '<details><summary>' + (ready.includes(p.id) ? '✓ ' : '') + p.title +
        '</summary>' + ids.filter(id => p.uses[id]).map(id => '<p><strong>' + names[id] + '</strong> · ' + p.uses[id] + '</p>').join('') +
        (panel ? '<button type="button" data-copy="' + p.id + '">Copiar tarea</button><span role="status"></span>' :
        '<label><input type="checkbox" value="' + p.id + '"' + (ready.includes(p.id) ? ' checked' : '') + '> Ya lo tengo</label>') +
        '</details>').join('') +
      '<p><a href="/herramientas/#biblioteca">Preparar un documento editable →</a></p><p><a href="/documentos-tramites-bebe/#prepara">Elegir gestiones y revisar la carpeta →</a></p>';
    if (panel) {
      for (const [id, doc] of Object.entries(PBDocuments.data)) {
        const marks = PBDocuments.checked(id);
        if (!marks.length) continue;
        const pending = PBDocuments.items(id).filter(([key]) => !marks.includes(key));
        const line = document.createElement('p');
        const link = document.createElement('a');
        link.href = '/documentos-tramites-bebe/?tramite=' + id;
        link.textContent = doc.title + ' · ' + (pending.length ? pending.length + ' por preparar' : 'Lista completa');
        line.append(link);
        folder.append(line);
      }
    }
  }
  showFolder();
  window.addEventListener('familiaActualizada', showFolder);
  window.addEventListener('pageshow', showFolder);
  window.addEventListener('storage', showFolder);
  if (panel) {
    panel.addEventListener('click', async event => {
      const button = event.target.closest('[data-copy]');
      if (!button) return;
      const paper = papers.find(p => p.id === button.dataset.copy);
      const task = '¿Puedes ayudarme a comprobar si hace falta este documento y dónde se consigue? ' + paper.title + '. No envíes datos personales ni archivos.';
      try {
        await navigator.clipboard.writeText(task);
        button.nextElementSibling.textContent = ' Tarea copiada';
      } catch (_) { button.nextElementSibling.textContent = task; }
    });
    document.getElementById('pbClearPlan').addEventListener('click', () => setTimeout(showFolder, 0));
    return;
  }
  document.addEventListener('listaTramite', showFolder);
  const choices = root.querySelector('.choices');
  const list = root.querySelector('#papers');
  const print = root.querySelector('#printPapers');
  const boxes = [...choices.querySelectorAll('input')].filter(box => Object.hasOwn(names, box.value));
  let marks;
  let visible = [];
  let marksTemporary = false;
  let selectionTemporary = false;

  function selectedIds() {
    return boxes.filter(box => box.checked).map(box => box.value);
  }

  function restoreSelection() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(selectionKey));
    } catch (_) {}
    for (const box of boxes) box.checked = Array.isArray(saved) && saved.includes(box.value);
  }

  function storageNotice() {
    const warnings = [];
    if (selectionTemporary) warnings.push('No se pudo guardar la selección de trámites.');
    if (marksTemporary) warnings.push('No se pudo guardar. Las marcas solo duran mientras la página siga abierta.');
    root.querySelector('#storageNotice').textContent = warnings.join(' ');
  }

  function status() {
    let pending = 0, review = 0, later = 0;
    for (const paper of visible) {
      const row = list.querySelector('#paper-' + paper.id);
      const done = marks.has(paper.id);
      row.querySelector('input').checked = done;
      row.querySelector('.state').textContent = done ? 'Localizado' :
        paper.conditional ? 'Por confirmar' : paper.later ? 'Para después' : 'Falta';
      if (done) continue;
      if (paper.conditional) review++;
      else if (paper.later) later++;
      else pending++;
    }
    root.querySelector('#balance').textContent = visible.length
      ? (pending ? 'Por preparar ahora (' + pending + ')' : 'Nada pendiente de preparar ahora') +
        ' · Por confirmar (' + review + ') · Para después (' + later + ')'
      : 'Selecciona un trámite para ver qué te falta y dónde conseguirlo.';
  }

  function link(id, label, action = false) {
    return `<a ${action ? 'class="tool-cta pb-g-action" ' : ''}href="${sources[id]}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }

  function render() {
    const selected = selectedIds();
    visible = papers.filter(paper => selected.some(id => paper.uses[id])).map(paper => ({
      ...paper,
      conditional: typeof paper.conditional === 'function' ? paper.conditional(selected) : paper.conditional
    }));
    root.querySelector('.filter').hidden = !visible.length;
    print.hidden = !visible.length;
    root.querySelector('#official').innerHTML = selected.length
      ? 'Abre tu siguiente trámite oficial en otra pestaña<div class="docs-links">' +
        selected.map(id => link(id === "tsi" ? "form" : id, names[id] + " →", true)).join("") + "</div>" : '';
    list.innerHTML = visible.map(paper => {
      const uses = selected.filter(id => paper.uses[id]).map(id => {
        const source = id === 'ss' && paper.guide ? 'guia' : id;
        return `<p>${link(source, names[id])} · ${paper.uses[id]}</p>`;
      });
      return `<li id="paper-${paper.id}">
        <h3>${paper.title}</h3>
        <p><strong>Dónde conseguirlo</strong> · ${paper.where}</p>
        ${uses.join('')}
        <div class="mark"><span class="state docs-badge"></span>
          <label><input type="checkbox" value="${paper.id}" aria-label="Ya lo tengo · ${paper.title}">Ya lo tengo</label>
        </div></li>`;
    }).join('');
    status();
  }

  function changePaper({target}) {
    if (!marksTemporary) marks = new Set(PBDocuments.checked(group));
    if (target.checked) marks.add(target.value);
    else marks.delete(target.value);
    marksTemporary = !PBDocuments.save(group, [...marks]);
    storageNotice();
    status();
    if (folder.contains(target)) {
      target.closest('details').querySelector('summary').textContent =
        (target.checked ? '✓ ' : '') + papers.find(p => p.id === target.value).title;
    } else showFolder();
  }
  list.addEventListener('change', changePaper);
  folder.addEventListener('change', changePaper);
  choices.addEventListener('change', () => {
    try {
      const ids = selectedIds();
      if (ids.length) localStorage.setItem(selectionKey, JSON.stringify(ids));
      else localStorage.removeItem(selectionKey);
      selectionTemporary = false;
    } catch (_) {
      selectionTemporary = true;
    }
    storageNotice();
    render();
  });

  function sync(key, keepTemporary = false) {
    if ((!key || key === PBDocuments.key) && !(keepTemporary && marksTemporary)) {
      marks = new Set(PBDocuments.checked(group));
      marksTemporary = false;
    }
    if ((!key || key === selectionKey) && !(keepTemporary && selectionTemporary)) {
      restoreSelection();
      selectionTemporary = false;
    }
    storageNotice();
    render();
  }
  window.addEventListener('storage', event => {
    if (!event.key || event.key === PBDocuments.key || event.key === selectionKey) sync(event.key);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync(null, true);
  });
  print.addEventListener('click', () => window.print());
  sync();
  root.hidden = false;
  if (!location.hash && Object.hasOwn(PBDocuments.data, new URLSearchParams(location.search).get("tramite"))) {
    document.querySelector(".docs-grid").scrollIntoView();
  }
})();
