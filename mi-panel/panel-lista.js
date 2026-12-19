(() => {
  const KEY = PBPlan.progressKey;
  const byId = id => document.getElementById(id);
  const guidance = PBGuidance;
  const clearPlan = document.getElementById('pbClearPlan');
  const selectRegion=document.getElementById('pbPanelRegion');
  const healthByRegion={"andalucia":"/tarjeta-sanitaria-bebe-andalucia/?ruta=1","aragon":"/tarjeta-sanitaria-bebe-aragon/?ruta=1","asturias":"/tarjeta-sanitaria-bebe-asturias/?ruta=1","canarias":"/tarjeta-sanitaria-bebe-canarias/?ruta=1","cantabria":"/tarjeta-sanitaria-bebe-cantabria/?ruta=1","castilla-la-mancha":"/tarjeta-sanitaria-bebe-castilla-la-mancha/?ruta=1","castilla-y-leon":"/tarjeta-sanitaria-bebe-castilla-y-leon/?ruta=1","cataluna":"/tarjeta-sanitaria-bebe-cataluna/?ruta=1","ceuta":"/comunidades/ceuta/#tarjeta-sanitaria","comunidad-de-madrid":"/tarjeta-sanitaria-bebe-madrid/?ruta=1","comunidad-valenciana":"/tarjeta-sanitaria-bebe-comunitat-valenciana/?ruta=1","extremadura":"/tarjeta-sanitaria-bebe-extremadura/?ruta=1","galicia":"/tarjeta-sanitaria-bebe-galicia/?ruta=1","islas-baleares":"/tarjeta-sanitaria-bebe-baleares/?ruta=1","la-rioja":"/tarjeta-sanitaria-bebe-la-rioja/?ruta=1","melilla":"/comunidades/melilla/#tarjeta-sanitaria","navarra":"/tarjeta-sanitaria-bebe-navarra/?ruta=1","pais-vasco":"/tarjeta-sanitaria-bebe-pais-vasco/?ruta=1","region-de-murcia":"/tarjeta-sanitaria-bebe-murcia/?ruta=1"};
  const steps = guidance.steps;
  function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}}

  const publicHref = path => {
    const url=new URL(path,'https://www.papelesdelbebe.es');
    url.searchParams.delete('desde');url.searchParams.delete('ruta');
    return url.href;
  };
  function guideHref(step) {
    const region=selectRegion.value;
    if (step.key === 'tarjeta-sanitaria' && Object.hasOwn(healthByRegion,region)) {
      const url=new URL(healthByRegion[region],location.origin);
      url.searchParams.delete('ruta');
      url.searchParams.set('desde','panel');
      return url.pathname+url.search+url.hash;
    }
    if (step.key === 'ayudas' && Object.hasOwn(healthByRegion,region)) return '/comunidades/'+region+'/?desde=panel';
    return step.href.replace('?ruta=1','?desde=panel');
  }
  function hasDocumentSelection(){
    try { return (JSON.parse(localStorage.getItem('papelesbebe_prepara_tramites_v1'))?.length || 0)>0; } catch (_) { return false; }
  }
  function restoreRegion(){ selectRegion.value=PBPlan.getRegion(); }
  function saveState(updated){
    try {
      localStorage.setItem(KEY,JSON.stringify(updated));
      byId('saveError').hidden=true;
      window.dispatchEvent(new CustomEvent('papelesbebe:progress',{detail:updated}));
    } catch (_) {
      render();
      byId('saveError').textContent='No se ha podido guardar el cambio en este navegador.';
      byId('saveError').hidden=false;
    }
  }
  function changeStatus(step,value){
    const updated=guidance.change(read(),step.key,value);
    if(step.key==='ayudas' && (value==='pendiente' || updated.ayudas)) delete updated.ayudasParciales;
    saveState(updated);
  }
  const dates = PBRecordatorios;
  const reminders = byId('pbReminders');
  const dialog = byId('pbDateDialog');
  const content = byId('pbDateContent');
  const dateStatus = byId('pbDateStatus');
  const firstDate = byId('pbFirstDate');
  const addDate = byId('pbAddDate');
  const dateList = byId('pbDatesList');
  const activeDate = step => dates.closed(state, step.key) ? '' : dates.stored(state, step.key);
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  byId('pbDateClose').addEventListener('click', () => dialog.close());
  function openDialog(title, ...children) {
    dateStatus.textContent = '';
    byId('pbDateDialogTitle').textContent = title;
    content.replaceChildren(...children);
    dialog.showModal();
  }
  function editorFor(step) {
    return dates.editor(step, message => {
      dialog.close();
      dateStatus.textContent = message;
      const focus = reminders.hidden ? firstDate : byId('pbDatesTitle');
      focus.focus();
      focus.scrollIntoView({block:'nearest'});
    });
  }
  function edit(step) {
    openDialog('Cambiar o quitar fecha', el('p', step.name, 'pbr-name'), editorFor(step));
    content.querySelector('input').focus();
  }
  function add() {
    const available = steps.filter(step => !dates.closed(state,step.key) && !activeDate(step));
    if (!available.length) return;
    const label = el('label','Trámite');
    const select = el('select');
    for (const step of available) select.add(new Option(step.name,step.key));
    label.append(select);
    const holder = el('div');
    const update = () => holder.replaceChildren(editorFor(available[select.selectedIndex]));
    select.addEventListener('change', update);
    update();
    openDialog('Añadir recordatorio', label, holder);
    select.focus();
  }
  firstDate.addEventListener('click', add);
  addDate.addEventListener('click', add);

  // Si vuelve con el navegador, enfocar la misma fila que el enlace de la guía.
  function rememberRow(link, step) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      history.replaceState({...history.state, pbReturnRow:step.key}, '');
    });
  }

  function reminderItem({step, value, past}, featured) {
    const item = el('div', '', 'pbr-item');
    item.dataset.step = step.key;
    item.classList.toggle('pbr-featured', featured);
    item.classList.toggle('pbr-past', past);
    const tile = el('div', '', 'pbr-tile');
    tile.setAttribute('aria-hidden','true');
    tile.append(el('span', dates.format(value,{month:'short'}).replace('.','')), el('strong',String(+value.slice(-2))));
    const info = el('div', '', 'pbr-info');
    const today = dates.today();
    const relative = past ? 'Revisar fecha' : value === today ? 'Hoy' :
      value === dates.nextDay(today) ? 'Mañana' : dates.format(value,{weekday:'long'});
    const time = el('time', dates.format(value));
    time.dateTime = value;
    const when = el('div', '', 'pbr-when');
    when.append(el('span',relative),' · ',time);
    const name = el('h3',step.name);
    const links = el('div','','pbr-links');
    const guide = el('a','Abrir guía →');
    guide.href = guideHref(step);
    if (!step.calendarId) rememberRow(guide,step);
    guide.setAttribute('aria-label','Abrir guía de '+step.name);
    const changeDate = dates.button('Cambiar o quitar fecha');
    changeDate.setAttribute('aria-label','Cambiar o quitar fecha de '+step.name);
    changeDate.addEventListener('click', () => edit(step));
    if (step.calendarId) {
      guide.textContent = 'Cambiar o quitar fecha →';
      guide.setAttribute('aria-label','Cambiar o quitar fecha de '+step.name);
      links.append(guide);
    } else links.append(guide,changeDate);
    info.append(when,name,links);
    item.append(tile,info);
    if (!past) {
      const calendar = dates.button('Añadir al calendario');
      calendar.className = featured ? 'pbr-primary' : 'pbr-add';
      calendar.setAttribute('aria-label','Añadir al calendario · '+step.name);
      calendar.setAttribute('aria-haspopup','dialog');
      calendar.addEventListener('click', () => {
        openDialog('Añadir al calendario',el('p',step.name,'pbr-name'),
          el('p',dates.format(value)),dates.calendars(step.calendarId || step.key,value));
      });
      item.append(calendar);
    }
    return item;
  }

  window.addEventListener('familiaLista', renderReminders);
  let previousList;
  function renderReminders() {
    const today = dates.today();
    const list = steps.map(step => ({step,value:activeDate(step)}))
      .concat(window.pbFamilyDates?.() || [])
      .filter(entry => entry.value)
      .map(entry => ({...entry, past:entry.value < today}))
      .sort((a,b) => a.value.localeCompare(b.value));
    const canAdd = steps.some(step => !dates.closed(state,step.key) && !activeDate(step));
    reminders.hidden = !list.length;
    firstDate.hidden = !!list.length || !canAdd;
    addDate.hidden = !canAdd;
    const signature = JSON.stringify([today,selectRegion.value,list]);
    if (previousList === signature) return;
    previousList = signature;
    dateStatus.textContent = '';
    const expanded = dateList.querySelector('details')?.open;
    dateList.replaceChildren();
    const upcoming = list.filter(entry => !entry.past);
    const upcomingLink=byId('pbUpcoming');
    upcomingLink.hidden=!upcoming.length;
    upcomingLink.textContent=upcoming.length?'Próximo recordatorio · '+dates.format(upcoming[0].value,{month:'short'})+' →':'';
    if (upcoming.length) dateList.append(reminderItem(upcoming[0],true));
    if (upcoming.length > 1) {
      const rest = el('details');
      rest.open = !!expanded;
      const more = upcoming.length === 2 ? 'Ver otro recordatorio' : 'Ver '+(upcoming.length-1)+' recordatorios más';
      const summary = el('summary',more);
      rest.append(summary);
      rest.addEventListener('toggle', () => {
        summary.textContent = rest.open ? 'Ocultar otros recordatorios' : more;
      });
      for (const entry of upcoming.slice(1)) rest.append(reminderItem(entry,false));
      dateList.append(rest);
    }
    for (const entry of list.filter(entry => entry.past)) dateList.append(reminderItem(entry,false));
  }

  let state=read();
  const rows=steps.map(step=>{
    const row=document.createElement('div');row.className='panel-item';row.id='seguimiento-'+step.key;row.tabIndex=-1;
    const box=document.createElement('input');box.type='checkbox';box.id='panel-step-'+step.key;
    box.addEventListener('change',()=>changeStatus(step,box.checked?'revisado':'pendiente'));
    const label=document.createElement('label');label.htmlFor=box.id;label.textContent=step.name;
    const select=document.createElement('select');select.id='status-'+step.key;select.setAttribute('aria-label','Estado de '+step.name);
    for(const [value,name] of Object.entries(guidance.labels)) select.add(new Option(name,value));
    select.addEventListener('change',()=>changeStatus(step,select.value));
    const guide=document.createElement('a');guide.className='pb-row-link';guide.textContent='Abrir guía →';guide.setAttribute('aria-label','Abrir guía de '+step.name);
    rememberRow(guide,step);
    const date=dates.button('');
    date.className='pb-row-date';
    date.addEventListener('click',()=>edit(step));
    row.append(box,label,select,guide,date);byId('allTasks').append(row);
    return {row,box,label,select,guide,date,step};
  });
  function renderPrint(done){
    document.getElementById('pbPrintDate').textContent = 'Generado el '+new Date().toLocaleDateString('es-ES',{day:'2-digit',month:'long',year:'numeric'})+' · '+done+' de 7 apartados revisados';
    document.getElementById('pbPrintList').replaceChildren(...steps.map((step,index)=>{
      const row=document.createElement('div');row.className='pb-print-item';
      const heading=document.createElement('strong');heading.textContent=(index+1)+'. '+step.name+' — '+guidance.labels[guidance.status(state,step.key)];
      const note=document.createElement('p');note.textContent=step.desc;
      const link=document.createElement('p');link.append('Guía: ');
      const guide=document.createElement('a');guide.href=publicHref(guideHref(step));guide.textContent=guide.href;link.append(guide);
      const value=activeDate(step);
      if (value) note.append(' '+(value<dates.today()?'Revisar fecha':'Recordatorio personal')+' · '+dates.format(value)+'.');
      row.append(heading,note,link);
      return row;
    }));
  }

  window.addEventListener('guarderiaActualizada',()=>render());
  function hasSchoolPlan(){
    try { return !!localStorage.getItem('pb_guarderia_v1'); } catch (_) { return false; }
  }
  function hasFamilyDate(){
    try { return Object.keys(JSON.parse(localStorage.getItem('pb_familia_numerosa_v1') || '{}')).length > 0; }
    catch (_) { return false; }
  }
  function hasTrackedAid(){
    try { return Object.keys(JSON.parse(localStorage.getItem(PBPlan.trackingKey) || '{}')).length > 0; }
    catch (_) { return false; }
  }
  window.addEventListener('ayudasActualizadas', () => render());
  function render(){
    state=read();
    const profile=PBPlan.family();
    const total=steps.filter(s=>state[s.key]===true).length;
    const {next,waiting}=guidance.recommend(steps,state,profile);
    const today = new Date();
    byId('pbFamilySummary').textContent=guidance.summary(profile,today);
    const pending = waiting.length;
    byId('pbWaiting').textContent=' · '+(steps.length-total-pending)+' pendientes'+(pending?' · '+pending+' en curso':'');
    const follow = next && waiting.includes(next);
    byId('pbNextLabel').textContent=!next?'Resumen del plan':follow?'En seguimiento':'Siguiente paso';
    byId('pbNextTitle').textContent=next?.name || 'Has revisado los 7 trámites';
    byId('pbNextHint').textContent=next?guidance.describe(next,profile,guidance.status(state,next.key),today):
      'Comprueba tus justificantes y revisa si tienes alguna solicitud pendiente de respuesta.';
    const action=byId('pbNextAction');
    action.href=next?guideHref(next):'#mis-ayudas';
    action.textContent=!next?'Revisar mis ayudas →':follow?'Consultar la guía →':'Ver cómo hacerlo →';
    byId('progressText').textContent=total+' de 7 pasos revisados';
    byId('progressTrack').setAttribute('aria-valuenow',String(total));
    byId('progressFill').style.width=(total/steps.length*100)+'%';
    byId('pbPanelRegionHint').textContent=selectRegion.value?'La tarjeta sanitaria y las ayudas muestran opciones de tu comunidad.':'Es opcional. Si no eliges ninguna, verás las guías generales.';
    for(const {row,box,label,select,guide,date,step} of rows){
      const status=guidance.status(state,step.key);
      box.checked=state[step.key]===true;
      box.indeterminate=step.key==='ayudas'&&!box.checked&&(hasTrackedAid() || (Array.isArray(state.ayudasParciales)&&!!state.ayudasParciales.length));
      label.textContent=step.name+(box.indeterminate?' · Revisión parcial':'');
      select.value=status;guide.href=guideHref(step);
      row.classList.toggle('is-current',step===next);
      const value=activeDate(step);
      date.hidden=!value;
      date.textContent=value?'Recordatorio · '+dates.format(value):'';
      date.setAttribute('aria-label','Editar recordatorio de '+step.name+' · '+date.textContent);
    }
    renderReminders();
    clearPlan.hidden=!PBPlan.hasAnswers()&&!selectRegion.value&&!Object.keys(state).length&&!PBDocuments.hasMarks()&&!hasDocumentSelection()&&!hasTrackedAid()&&!hasFamilyDate()&&!hasSchoolPlan();
    renderPrint(total);
    byId('printNext').textContent=next?'Siguiente gestión · '+next.name:'';
  }
  clearPlan.addEventListener('click',()=>{
    if(!window.confirm('¿Borrar la comunidad, las respuestas, las fechas, el escenario de guardería, los resultados de herramientas, las ayudas guardadas, los estados y las marcas de documentos guardados en este navegador?'))return;
    if(!PBPlan.clear({includeDocuments:true})){
      byId('saveError').textContent='No se ha podido borrar el plan en este navegador.';byId('saveError').hidden=false;return;
    }
    window.dispatchEvent(new Event('ayudasBorradas'));
    byId('saveError').hidden=true;restoreRegion();render();byId('pbPanelTitle').focus();
  });
  selectRegion.disabled=false;
  selectRegion.addEventListener('change',()=>{
    const saved=PBPlan.setRegion(selectRegion.value);
    byId('pbRegionError').hidden=saved;
    if(!saved)restoreRegion();
    render();
  });
  function focusLinkedRow(){
    const {pbReturnRow, ...rest} = history.state || {};
    const row = rows.find(x => pbReturnRow ? x.step.key === pbReturnRow : '#'+x.row.id===location.hash)?.row;
    if (pbReturnRow) history.replaceState(rest, '');
    if (row) {
      row.focus({preventScroll:true});
      row.scrollIntoView({block:'center'});
    }
  }
  window.addEventListener('hashchange',focusLinkedRow);
  window.addEventListener('storage',event=>{
    if (dialog.open && (event.key===KEY || event.key===null)) {
      dialog.close();
      restoreRegion();render();
      dateStatus.textContent='El plan ha cambiado en otra pestaña. Revisa las fechas antes de continuar.';
      return;
    }
    restoreRegion();render();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){restoreRegion();render();}});
  function refreshAtMidnight(){
    const tomorrow=new Date();
    tomorrow.setHours(24,0,0,0);
    setTimeout(()=>{if(dialog.open)dialog.close();render();refreshAtMidnight();},tomorrow.getTime()-Date.now()+100);
  }
  refreshAtMidnight();
  window.addEventListener('pageshow',()=>{restoreRegion();render();focusLinkedRow();});
  window.addEventListener('papelesbebe:progress',render);
  window.addEventListener('familiaActualizada', render);
  restoreRegion();render();
})();

(() => {
  const form = document.getElementById('pbFamilyForm');
  const fields = form.elements;
  const message = form.querySelector('[role=status]');
  function restore() {
    const profile = PBPlan.family();
    fields.familia.value = profile.familia;
    fields.situacionLaboral.value = profile.situacionLaboral;
    fields.tipo.value = profile.fechaPrevista ? 'fechaPrevista' : 'fechaNacimiento';
    fields.fecha.value = profile[fields.tipo.value];
    const results = PBPlan.results();
    for (const id of ['Aid','Permit','Calendar']) {
      const summary = results[id]?.text || results[id];
      document.getElementById('pb'+id+'Summary').textContent =
        typeof summary === 'string' ? 'Último resultado · '+summary : '';
    }
    const links = document.getElementById('pbAidLinks');
    links.replaceChildren();
    const guides = results.Aid?.guias;
    if (Array.isArray(guides)) {
      for (const guide of guides) {
        if (typeof guide?.titulo !== 'string' || typeof guide.href !== 'string') continue;
        let url;
        try { url = new URL(guide.href, location.origin); } catch { continue; }
        if (url.origin !== location.origin && url.protocol !== 'https:') continue;
        const link = document.createElement('a');
        link.href = url.href;
        link.textContent = guide.titulo;
        links.append(link);
      }
    }
    links.parentElement.hidden = !links.childElementCount;
    message.textContent = '';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const date = fields.fecha.value;
    if (fields.tipo.value === 'fechaNacimiento' && new Date(date+'T00:00:00') > new Date()) {
      message.textContent = 'Para una fecha futura elige «Parto previsto».';
      return;
    }
    const ok = PBPlan.updateFamily({
      familia: fields.familia.value, situacionLaboral: fields.situacionLaboral.value,
      fechaNacimiento: '', fechaPrevista: '', [fields.tipo.value]: date
    });
    if (ok) window.dispatchEvent(new Event('familiaActualizada'));
    message.textContent = ok ? 'Datos guardados.' : 'No se han podido guardar los datos.';
  });
  window.addEventListener('ayudasBorradas', restore);
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', e => {
    if (!e.key || e.key === PBPlan.answersKey) restore();
  });
  restore();
})();
