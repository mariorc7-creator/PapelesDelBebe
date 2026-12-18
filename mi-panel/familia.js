(() => {
  const {list,actions,page,info} = JSON.parse(document.getElementById('fn-data').textContent);
  const index = document.getElementById('directorio-familias');
  const panel = document.getElementById('fn-panel');
  const key = 'pb_familia_numerosa_v1';
  const dateText = value => new Date(value+'T12:00:00Z').toLocaleDateString('es-ES',
    {day:'numeric', month:'long',year:'numeric',timeZone:'UTC'});
  const valid = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  const read = () => {
    try {
      const obj = JSON.parse(localStorage.getItem(key) || '{}');
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
    } catch (_) {}
    return null;
  };
  const nav = (el,task) => el.querySelectorAll('[data-task]').forEach(button =>
    button.setAttribute('aria-pressed',String(button.dataset.task === task)));
  if (index) {
    index.querySelector('.fn-nav').hidden = false;
    function select(task) {
      nav(index,task);
      index.querySelectorAll('.fn-grid a').forEach((a,i) => {
        a.href = list[i].path+'#fn-'+task;
        a.setAttribute('aria-label',list[i].name+' · '+actions[task]);
      });
    }
    index.addEventListener('click',e=>{ if(e.target.dataset.task) select(e.target.dataset.task); });
    select('solicitud');
    return;
  }
  if (panel) {
    function familyRows() {
      const records = read() || {};
      const rows = [];
      for(const t of list) {
        for(const [task,title] of Object.entries(actions)) {
          const value = records[t.family+'/'+task]?.date;
          if (valid(value)) rows.push({t,task,title,value});
        }
      }
      return rows;
    }
    window.pbFamilyDates = () => familyRows().map(({t,task,title,value}) => ({
      value, step:{
        key:'fn-'+t.family+'-'+task,
        name:'Familia numerosa · '+t.name+' · '+title,
        href:t.path+'#fn-'+task,
        calendarId:100+list.indexOf(t)*10+Object.keys(actions).indexOf(task)
      }
    }));
    function refresh() {
      panel.innerHTML = '<h2>Familia numerosa</h2>';
      const rows = familyRows();
      if (!rows.length) panel.insertAdjacentHTML('beforeend','<p>Consulta cómo solicitar o renovar el título, conseguir el carné y preparar la cita. Aquí aparecerán las fechas que guardes.</p>');
      for(const {t,task,title,value} of rows.sort((a,b)=>a.value.localeCompare(b.value))) {
        const p = document.createElement('p');
        p.innerHTML = '<strong>'+dateText(value)+'</strong> · <a href="'+t.path+'#fn-'+task+'">'+t.name+' · '+title+' →</a>';
        panel.append(p);
      }
      panel.insertAdjacentHTML('beforeend','<a href="/familias-numerosas-ayudas/#directorio-familias">Preparar una gestión o guardar una fecha →</a>');
      panel.hidden = false;
    }
    window.addEventListener('storage',refresh);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('ayudasBorradas',refresh);
    refresh();
    window.dispatchEvent(new Event('familiaLista'));
    return;
  }
  const root = document.getElementById('fn-guide');
  if (!root || !page) return;
  const canary = page.family==='canarias';
  const basque = page.family==='pais-vasco';
  const areas = info.areas || {};
  const tasks = Object.keys(actions).filter(k=>k!=='duplicado'||info.duplicate);
  root.innerHTML = `<h2>¿Qué necesitas hacer en ${page.name}?</h2>
    <div class="fn-nav" role="group" aria-label="Gestión">${tasks.map(k=>'<button type="button" data-task="'+k+'">'+actions[k]+'</button>').join('')}</div>
    <label id="fn-zone" hidden>${basque?'Territorio histórico':'Isla de residencia'}
      <select><option value="">Elige una opción</option>${Object.keys(areas).map(a=>'<option>'+a+'</option>').join('')}</select>
    </label>
    <div id="fn-content"></div>
    <p><a href="/familias-numerosas-ayudas/#directorio-familias">Ver los 19 territorios →</a></p>`;
  const zone = root.querySelector('select');
  const content = root.querySelector('#fn-content');
  const fromHash = () => location.hash.startsWith('#fn-') && tasks.includes(location.hash.slice(4)) ? location.hash.slice(4) : '';
  let task = fromHash() || (basque?'renovacion':'solicitud');
  const recordId = () => page.family+'/'+task;
  function restoreArea() {
    const saved = read()?.[recordId()]?.area;
    if (Object.hasOwn(areas,saved)) zone.value=saved;
  }
  function opening(value) {
    // Tres meses naturales, ajustando al último día del mes de destino.
    const d = new Date(value+'T12:00:00Z');
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth()-3,1);
    const last = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(day,last));
    return d.toISOString().slice(0,10);
  }
  function show() {
    nav(root,task);
    const card = task==='carne';
    const renew = task==='renovacion';
    const change = task==='cambio';
    const duplicate = task==='duplicado';
    const needsArea = !!info.areas && !(basque && card);
    root.querySelector('#fn-zone').hidden = !needsArea;
    const area = needsArea && areas[zone.value];
    if (needsArea && !area) {
      content.innerHTML = '<p>Selecciona '+(basque?'la diputación':'el consell')+' de tu residencia para ver el canal y preparar la cita.</p>';
      return;
    }
    const gip = basque && needsArea && zone.value==='Gipuzkoa';
    const field = card?'card':duplicate?'duplicate':renew||change?'renew':'apply';
    const url = area ? (area[field] || area.url) : info[field];
    const office = basque && card ? 'Gobierno Vasco · neu' : info.office+(area?' · '+zone.value:'');
    let action = card?info.action:duplicate?'Consultar duplicado':change?'Consultar modificación':renew?'Consultar renovación':'Consultar primera solicitud';
    let note = card?info.how:duplicate?'Para reponer el documento colectivo en vigor, revisa la opción de duplicado.':
      change?'Comunica los cambios al órgano emisor sin esperar a la caducidad. Comprueba qué variaciones requieren modificar o renovar el título.':
      renew?'Consulta la fecha de caducidad del título colectivo y el periodo de renovación del organismo emisor.':'Comprueba los requisitos de reconocimiento antes de presentar la primera solicitud.';
    if (!card && !duplicate) note += ' '+info.tip;
    if (area?.note) note += ' '+area.note;
    if (area && !basque) action = 'Consultar '+zone.value;
    if (basque && zone.value==='Álava / Araba' && !card && !change) action = renew?'Pedir cita de renovación':'Pedir cita de primera solicitud';
    if (basque && !card && zone.value==='Bizkaia') note += ' Busca el procedimiento 122 en la sede foral.';
    if (gip) {
      action = 'Abrir trámite foral 1510';
      if (change) note = 'El procedimiento 1510 prevé renovar si cambia el número de miembros o si la discapacidad de un hijo afecta a la categoría. Consulta a la Diputación para otros cambios.';
    }
    const docs = card || duplicate ? ['Datos del título vigente y de la persona que solicita la acreditación.','Medio de identificación admitido por el organismo.'] :
      ['Identificación y, si actúas en nombre de otra persona, acreditación de la representación.',
       task==='solicitud'?'Libro de familia o certificados del Registro Civil que correspondan.':'Título anterior y justificantes de los cambios, si los hay.',
       'Si procede, acreditación de estudios, discapacidad, custodia o ingresos.'];
    if (gip && renew) docs[1]='Original del título anterior. Si la renovación es por estudios, prepara el justificante de matrícula.';
    if (page.family==='ceuta' && card) docs.push('Impreso de inscripción-renovación indicado en «Carnet individual».');
    if (task==='cambio' && basque && zone.value==='Álava / Araba') note += ' Busca el título de familia numerosa en el catálogo foral o consulta al IFBS antes de pedir cita.';
    if (canary) {
      action = ({solicitud:'2058 · Primera solicitud',renovacion:'2061 · Renovar',cambio:'2061 · Modificar',carne:'4072 · Carné individual',duplicado:'4071 · Duplicado colectivo'})[task];
      if (task==='solicitud') docs.push('Solicitud 2058 y, si hay separación, sentencia y anexo de acuerdo según el tipo de custodia.');
      if (renew || change) docs.push('Solicitud 2061, libro de familia y, si procede, matrícula del curso o resolución sobre alimentos.');
      if (duplicate) note = 'Utiliza el 4071 para recuperar el documento colectivo vigente. La ficha no enumera anexos específicos. Para un solo miembro, elige «Descarga o carné».';
    }
    const calc = gip && renew;
    content.innerHTML = `<div class="fn-detail">
      <h3>${actions[task]} · ${office}</h3><p>${note}</p>
      ${calc?`<label>Caducidad del título colectivo<input type="date" min="1900-01-01" max="9999-12-31" id="fn-expiry"></label>
      <p class="fn-small">La ficha 1510 permite renovar desde tres meses antes. Si el día no existe, usamos el último del mes como orientación. Confirma la fecha con la Diputación.</p>
      <p id="fn-window" aria-live="polite"></p><button type="button" id="fn-use" hidden>Usar la apertura como recordatorio</button>`:''}
      <a class="fn-go" href="${url}">${action} →</a>
      ${card && info.certificate?'<p><a href="'+info.certificate+'">Solicitar certificado oficial →</a></p>':''}
      ${card && !area && url!==info.apply?'<p><a href="'+info.apply+'">Información del título y organismo emisor →</a></p>':''}
      <details><summary>Qué tener a mano</summary><ul>${docs.map(d=>'<li>'+d+'</li>').join('')}</ul>
        <p>Lista orientativa. Comprueba en la ficha los anexos exigidos para tu caso.</p></details>
      <div class="fn-nav"><button type="button" id="fn-print">Imprimir hoja para la cita</button></div>
      </div>
      <form><label>Recordatorio personal para esta gestión<input type="date" required min="1900-01-01" max="9999-12-30" id="fn-remind"></label>
      <p class="fn-small">Se guarda una fecha por territorio y gestión en este navegador. Desde Mi Panel puedes añadirlo al calendario. No se envían avisos ni se reserva cita.</p>
      <div class="fn-nav"><button>Guardar fecha</button><button type="button" id="fn-remove">Quitar fecha</button><a href="/mi-panel/#fn-panel">Ver Mi Panel →</a></div>
      <p role="status"></p></form>`;
    const remind = content.querySelector('#fn-remind');
    const remove = content.querySelector('#fn-remove');
    const status = content.querySelector('[role=status]');
    const saved = read()?.[recordId()]?.date;
    if (valid(saved)) remind.value = saved;
    remove.hidden = !remind.value;
    function write(value) {
      try {
        const records = read();
        if (!records) throw Error();
        if (value) records[recordId()] = {date:value,area:area?zone.value:''};
        else delete records[recordId()];
        if (Object.keys(records).length) localStorage.setItem(key,JSON.stringify(records));
        else localStorage.removeItem(key);
        remind.value = value;
        remove.hidden = !value;
        status.textContent = value?'Fecha guardada en Mi Panel · '+dateText(value):'Fecha eliminada.';
      } catch (_) { status.textContent = 'No se pudo guardar el cambio. Puedes imprimir la hoja para la cita.'; }
    }
    content.querySelector('form').onsubmit = e=>{e.preventDefault(); if(valid(remind.value)) write(remind.value);};
    remove.onclick = ()=>write('');
    if (calc) {
      const expiry = content.querySelector('#fn-expiry');
      const use = content.querySelector('#fn-use');
      expiry.oninput = () => {
        const result = content.querySelector('#fn-window');
        result.textContent = '';
        use.hidden = true;
        if(!expiry.validity.valid || !valid(expiry.value)) return;
        const start = opening(expiry.value);
        const now = new Date();
        const today = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
        result.textContent = 'Apertura orientativa · '+dateText(start)+'. Vencimiento · '+dateText(expiry.value)+'. '+
          (today>expiry.value?'Título caducado. Consulta ahora la renovación con la Diputación.':today===expiry.value?'Vence hoy.':today>=start?'Ya estás en el periodo de renovación.':'El periodo aún no ha comenzado.');
        use.hidden = start<today;
        use.onclick = ()=>{remind.value=start; remind.focus(); status.textContent='Pulsa «Guardar fecha» para confirmar.';};
      };
    }
    content.querySelector('#fn-print').onclick = () => {
      const sheet=document.createElement('section');
      sheet.id='fn-sheet';
      sheet.innerHTML='<h1>Familia numerosa · '+page.name+'</h1><h2>'+actions[task]+' · '+office+'</h2><p>'+note+'</p>'+
        '<p>'+(content.querySelector('#fn-window')?.textContent || '')+'</p><p>Cita ____________________ Lugar ____________________</p>'+
        '<h3>Preparación orientativa</h3>'+docs.map(d=>'<p>□ '+d+'</p>').join('')+
        '<p>□ Confirmar requisitos y anexos en la sede oficial.</p><p>'+action+'<br><a href="'+url+'">'+url+'</a></p>'+
        '<p>Recordatorio personal · '+(valid(remind.value)?dateText(remind.value):'________________')+'</p>'+
        '<h3>Preguntas y próximo paso</h3><p>____________________________________________________</p><p>Esta hoja no acredita la cita ni la vigencia del título.</p>';
      document.getElementById('fn-sheet')?.remove();
      document.body.append(sheet);
      window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
      window.print();
    };
  }
  root.hidden=false;
  root.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{
    task=b.dataset.task;
    if (!zone.value) restoreArea();
    history.replaceState(history.state,'','#fn-'+task);
    show();
  });
  zone.onchange=show;
  function sync(){
    if (fromHash()) task=fromHash();
    restoreArea();
    show();
    if (fromHash()) root.scrollIntoView();
  }
  window.addEventListener('hashchange',sync);
  window.addEventListener('storage',e=>{if(!e.key||e.key===key) { restoreArea(); show(); }});
  window.addEventListener('pageshow',e=>{if(e.persisted) sync();});
  sync();
})();
