(() => {
  const KEY = PBPlan.progressKey;
  const byId = id => document.getElementById(id);
  const guidance = PBGuidance;
  let viewing = null;
  let current = null;
  const selectPlan = document.getElementById('pbOpenPlan');
  const clearPlan = document.getElementById('pbClearPlan');
  const selectRegion=document.getElementById('pbPanelRegion');
  const healthByRegion={"andalucia":"/tarjeta-sanitaria-bebe-andalucia/?ruta=1","aragon":"/tarjeta-sanitaria-bebe-aragon/?ruta=1","asturias":"/tarjeta-sanitaria-bebe-asturias/?ruta=1","canarias":"/tarjeta-sanitaria-bebe-canarias/?ruta=1","cantabria":"/tarjeta-sanitaria-bebe-cantabria/?ruta=1","castilla-la-mancha":"/tarjeta-sanitaria-bebe-castilla-la-mancha/?ruta=1","castilla-y-leon":"/tarjeta-sanitaria-bebe-castilla-y-leon/?ruta=1","cataluna":"/tarjeta-sanitaria-bebe-cataluna/?ruta=1","ceuta":"/comunidades/ceuta/#tarjeta-sanitaria","comunidad-de-madrid":"/tarjeta-sanitaria-bebe-madrid/?ruta=1","comunidad-valenciana":"/tarjeta-sanitaria-bebe-comunitat-valenciana/?ruta=1","extremadura":"/tarjeta-sanitaria-bebe-extremadura/?ruta=1","galicia":"/tarjeta-sanitaria-bebe-galicia/?ruta=1","islas-baleares":"/tarjeta-sanitaria-bebe-baleares/?ruta=1","la-rioja":"/tarjeta-sanitaria-bebe-la-rioja/?ruta=1","melilla":"/comunidades/melilla/#tarjeta-sanitaria","navarra":"/tarjeta-sanitaria-bebe-navarra/?ruta=1","pais-vasco":"/tarjeta-sanitaria-bebe-pais-vasco/?ruta=1","region-de-murcia":"/tarjeta-sanitaria-bebe-murcia/?ruta=1"};
  function selectedRegion(){return Object.hasOwn(healthByRegion,selectRegion.value)?selectRegion.value:'';}
  function restoreRegion(){
    selectRegion.value=PBPlan.getRegion();
    document.getElementById('pbRegionError').hidden=true;
  }
  function renderPlan(){
    const answers=PBPlan.answers();
    const step=PBPlan.nextStep(answers);
    const started=PBPlan.hasAnswers();
    selectPlan.href=step===7?'/checklist/completada/':'/checklist/';
    selectPlan.textContent=step===7?'Ver mi plan personalizado →':
      started?'Continuar el cuestionario · Paso '+step+' de 6 →':'Personalizar con el cuestionario →';
    document.getElementById('pbPlanHint').textContent=step===7?
      'Puedes consultar y modificar tus respuestas. Las marcas de revisión se comparten con el panel.':
      'Cuestionario opcional. Tus respuestas se guardan en este navegador.';
    clearPlan.hidden=!started && !answers.comunidad && !Object.keys(state).length && !PBDocuments.hasMarks();
  }
  clearPlan.addEventListener('click',()=>{
    if(!window.confirm('¿Borrar tu comunidad, respuestas, preferencia de acceso, fechas, estados y marcas de documentos en este navegador?'))return;
    if(!PBPlan.clear({includeDocuments:true})){
      const error=document.getElementById('saveError');
      error.textContent='No se ha podido borrar el plan. Revisa los permisos del navegador.';
      error.hidden=false;
      return;
    }
    document.getElementById('saveError').hidden=true;
    viewing=null;
    restoreRegion();
    window.dispatchEvent(new CustomEvent('papelesbebe:progress',{detail:{}}));
    selectRegion.focus();
  });
  function primaryHref(step){return step.key==='tarjeta-sanitaria'&&selectedRegion()?healthByRegion[selectedRegion()]:step.href;}
  function supplementary(step){
    const region=selectedRegion();
    if(step.key!=='deduccion'&&step.key!=='ayudas')return null;
    if(!region)return step.key==='deduccion'?{href:'/ayudas-nacimiento/#deducciones-autonomicas-titulo',label:'Ver deducciones por territorio'}:{href:'/comunidades/',label:'Ver ayudas por territorio'};
    const hub='/comunidades/'+region+'/';
    const name=selectRegion.options[selectRegion.selectedIndex].textContent;
    return step.key==='deduccion'?{href:hub+(region==='aragon'?'#irpf-aragon':'#hub-economy-title'),label:'Fiscalidad de '+name}:{href:hub,label:'Ayudas de '+name};
  }
  function applySupplementary(el,step){
    const extra=step?supplementary(step):null;
    el.hidden=!extra;
    if(extra){el.href=extra.href;el.textContent=extra.label+' →';}
    else{el.removeAttribute('href');el.textContent='';}
  }
  function publicHref(path){const url=new URL(path,'https://www.papelesdelbebe.es');url.searchParams.delete('ruta');return url.href;}
  restoreRegion();
  selectRegion.addEventListener('change',()=>{
    document.getElementById('pbRegionError').hidden=PBPlan.setRegion(selectedRegion());
    render();
  });
  selectRegion.disabled=false;
  const steps = [
    {key:'registro',name:'Inscripción del nacimiento',desc:'Comprueba que el nacimiento está inscrito en el Registro Civil.',href:'/registro-civil-bebe/?ruta=1'},
    {key:'seguridad-social',docs:'ss',name:'Alta del bebé en la Seguridad Social',desc:'Revisa el reconocimiento de asistencia sanitaria del bebé.',href:'/incluir-bebe-beneficiario-seguridad-social/?ruta=1'},
    {key:'tarjeta-sanitaria',docs:'sanitaria',name:'Tarjeta sanitaria y pediatra',desc:'Solicita la tarjeta y comprueba la asignación del centro de salud.',href:'/tarjeta-sanitaria-bebe/?ruta=1'},
    {key:'padron',name:'Empadronamiento',desc:'Comprueba si el padrón se ha gestionado o requiere solicitud.',href:'/empadronar-bebe/?ruta=1'},
    {key:'prestacion',name:'Permiso y prestación por nacimiento',desc:'Consulta el permiso y la solicitud de prestación cuando corresponda.',href:'/permiso-nacimiento-cuidado-menor/?ruta=1'},
    {key:'deduccion',name:'Deducciones familiares',desc:'Comprueba si puedes acceder a la deducción por maternidad.',href:'/deduccion-maternidad/?ruta=1'},
    {key:'ayudas',name:'Ayudas por nacimiento',desc:'Revisa las ayudas y prestaciones que podrían encajar.',href:'/ayudas-nacimiento/?ruta=1'}
  ];
  function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch(_){return {};}}
  function write(v, returnToNext = false){
    if (v.ayudas) delete v.ayudasParciales;
    const error=document.getElementById('saveError');
    try {
      localStorage.setItem(KEY,JSON.stringify(v));
      error.hidden=true;
    } catch (_) {
      render();
      error.hidden=false;
      error.textContent='No se ha guardado el cambio. Permite que este sitio guarde datos en el navegador y vuelve a intentarlo.';
      error.scrollIntoView({block:'nearest'});
      return;
    }
    if (returnToNext) viewing = null;
    window.dispatchEvent(new CustomEvent('papelesbebe:progress',{detail:v}));
  }
  let state=read();
  const all=document.getElementById('allTasks');
  const reminder = document.getElementById('pbReminderChoice');
  const reminderDate = document.getElementById('pbReminderDate');
  const reminderLink = document.getElementById('pbReminderSave');
  const reminderStatus = document.getElementById('pbReminderStatus');
  const fmtLocalDate = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate()+7);
  reminderDate.value=fmtLocalDate(tomorrow);
  function renderOverview() {
    const ready = steps.reduce((sum, step) => sum + PBDocuments.checked(step.docs || step.key).length, 0);
    byId('planDocs').textContent = ready ? 'Documentos · ' + ready : 'Documentos';
    const dates = steps.filter(step => /^\d{4}-\d{2}-\d{2}$/.test(state.fechas?.[step.key]) &&
      !['finalizado','no-aplica'].includes(guidance.status(state,step.key)));
    const list = byId('planDates');
    list.replaceChildren();
    if (!dates.length) return;
    const heading = document.createElement('strong');
    heading.textContent = 'Mis fechas';
    list.append(heading);
    const today = fmtLocalDate(new Date());
    dates.sort((a,b) => state.fechas[a.key].localeCompare(state.fechas[b.key]));
    for (const step of dates) {
      const value = state.fechas[step.key];
      const date = value.split('-').reverse().join('/');
      const row = document.createElement('div');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Quitar';
      remove.setAttribute('aria-label','Quitar fecha de ' + step.name);
      remove.onclick = () => {
        const updated = read();
        if (updated.fechas) delete updated.fechas[step.key];
        write(updated);
      };
      row.append(stepButton(step, (value === today ? 'Hoy' : value < today ? 'Pasó · ' + date : date) + ' · ' + step.name),remove);
      list.append(row);
    }
  }
  byId('saveDate').onclick = () => {
    updateReminder(current);
    if (!current || !reminderLink.hasAttribute('href')) return;
    const updated = read();
    updated.fechas = {...updated.fechas, [current.key]:reminderDate.value};
    write(updated);
    if (byId('saveError').hidden) reminderStatus.textContent = 'Fecha guardada en Mi panel.';
  };
  function updateReminder(next){
    reminder.hidden=!next;
    reminderDate.min=fmtLocalDate(new Date());
    if(!next||!reminderDate.value||!reminderDate.validity.valid){
      reminderLink.removeAttribute('href');
      reminderLink.setAttribute('aria-disabled','true');
      reminderStatus.textContent=next?'Elige una fecha de hoy en adelante.':'';
      return;
    }
    const start = new Date(reminderDate.value+'T10:00:00');
    if(Number.isNaN(start.getTime()))return;
    const end = new Date(start.getTime()+30*60000);
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const params = new URLSearchParams({
      action:'TEMPLATE',text:'Revisar: '+next.name,dates:stamp(start)+'/'+stamp(end),
      details:'Recordatorio personal, no es un plazo legal. Guía: '+publicHref(primaryHref(next))
    });
    reminderLink.href='https://calendar.google.com/calendar/render?'+params;
    reminderLink.removeAttribute('aria-disabled');
    reminderStatus.textContent='';
  }
  reminderDate.addEventListener('input',()=>updateReminder(current));
  reminderDate.addEventListener('change',()=>updateReminder(current));
  function fillStatus(select) {
    for (const [value, label] of Object.entries(guidance.labels)) select.add(new Option(label,value));
  }
  function changeStatus(step, value) {
    const updated = guidance.change(read(), step.key, value);
    if (step.key === 'ayudas' && value === 'pendiente') delete updated.ayudasParciales;
    // Mantener a la vista el recordatorio del trámite que se acaba de anotar.
    const keepStep = viewing === step && location.hash === '#seguimiento-' + step.key
      && ['tramite', 'espera'].includes(value);
    write(updated, !keepStep);
  }
  const stepOptions = byId('pbStepOptions');
  const stepNavigation = byId('pbStepNavigation');
  const prevStep = byId('pbPrevStep');
  const nextStep = byId('pbNextStep');
  function browseStep(offset) {
    const index = steps.indexOf(current);
    if (index >= 0 && steps[index + offset]) openStep(steps[index + offset]);
  }
  prevStep?.addEventListener('click', () => browseStep(-1));
  nextStep?.addEventListener('click', () => browseStep(1));
  function openStep(step) {
    viewing = step;
    render();
    byId('nextTitle').focus({preventScroll:true});
    byId('stepCard').scrollIntoView({block:'start'});
  }
  function linkTo([label, href]) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    return a;
  }
  function stepButton(step, text, showDocs = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panel-text';
    button.textContent = text;
    button.setAttribute('aria-controls','stepCard');
    button.addEventListener('click', () => {
      openStep(step);
      if (showDocs) {
        if (stepOptions) stepOptions.open = true;
        byId('stepDocs').open = true;
      }
    });
    return button;
  }

  function taskRow(step) {
    const row = document.createElement('div');
    row.className = 'panel-item';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.id = 'panel-step-' + step.key;
    box.addEventListener('change', () => changeStatus(step, box.checked ? 'revisado' : 'pendiente'));
    const label = document.createElement('label');
    label.htmlFor = box.id;
    label.textContent = step.name;
    const select = document.createElement('select');
    select.id = 'status-' + step.key;
    select.setAttribute('aria-label', 'Estado de ' + step.name);
    fillStatus(select);
    select.addEventListener('change', () => changeStatus(step, select.value));
    const links = document.createElement('div');
    const button = stepButton(step, 'Documentos y ayuda', true);
    const docs = document.createElement('span');
    docs.textContent = 'Documentos y ';
    button.replaceChildren(docs, 'ayuda');
    button.setAttribute('aria-label','Documentos y ayuda de ' + step.name);
    const guide = linkTo(['Ver guía →',step.href]);
    guide.setAttribute('aria-label','Ver guía de ' + step.name);
    const extra = document.createElement('a');
    extra.className = 'pb-panel-regional-link';
    links.append(button,guide,extra);
    row.append(box,label,select,links);
    all.append(row);
    return () => {
      select.value = guidance.status(state,step.key);
      box.checked = state[step.key] === true;
      box.indeterminate = step.key === 'ayudas' && !box.checked && Array.isArray(state.ayudasParciales) && state.ayudasParciales.length > 0;
      label.textContent = step.name + (box.indeterminate ? ' · Revisión parcial' : '');
      row.classList.toggle('is-done',box.checked);
      row.classList.toggle('is-current',step === current);
      guide.href = primaryHref(step);
      if (step.key === 'tarjeta-sanitaria') guide.textContent = selectedRegion() ? 'Ver guía local →' : 'Ver guía →';
      applySupplementary(extra,step);
    };
  }
  const updateRows = steps.map(taskRow);
  fillStatus(byId('currentStatus'));
  byId('currentStatus').addEventListener('change', event => {
    const previous = current;
    changeStatus(previous,event.target.value);
    if (!byId('pbFinish').hidden) byId('pbFinishTitle').focus();
    else if (current !== previous) byId('nextTitle').focus();
  });
  byId('nextMarkReviewed').addEventListener('click', () => {
    changeStatus(current, 'revisado');
    if (!byId('saveError').hidden) return;
    if (byId('pbFinish').hidden) byId('nextTitle').focus();
    else byId('pbFinishTitle').focus();
  });
  byId('backToNext').addEventListener('click', () => {
    if (steps.every(step => state[step.key] === true)) {
      viewing = null;
      render();
      byId('pbFinishTitle').focus();
    } else openStep(null);
  });
  byId('preferWithoutId').addEventListener('change', event => {
    const updated = read();
    if (event.target.checked) updated.canal = 'sin-certificado';
    else delete updated.canal;
    write(updated);
  });

  function renderDocuments(step) {
    const id = step.docs || step.key;
    const container = byId('docsChoices');
    const items = PBDocuments.items(id);
    const checked = PBDocuments.checked(id);
    function count() {
      const ready = container.querySelectorAll('input:checked').length;
      byId('docsCount').textContent = ready + ' de ' + items.length;
    }
    container.replaceChildren(...items.map(([value, text]) => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = value;
      box.checked = checked.includes(value);
      box.addEventListener('change', () => {
        const marks = [...container.querySelectorAll('input:checked')].map(el => el.value);
        const error = byId('saveError');
        if (PBDocuments.save(id, marks)) {
          error.hidden = true;
          renderPlan();
          renderOverview();
        } else {
          box.checked = !box.checked;
          error.hidden = false;
          error.textContent = 'No se ha guardado la marca del documento. Revisa los permisos del navegador.';
          error.scrollIntoView({block:'nearest'});
        }
        count();
      });
      label.append(box,text);
      return label;
    }));
    count();
  }

  function renderCard(step, next, profile) {
    const key = step.key;
    const value = guidance.status(state, key);
    const following = value === 'tramite' || value === 'espera';
    const reviewing = step !== next;
    const pos = steps.indexOf(step);
    if (stepNavigation) {
      byId('nextLabel').textContent = 'Paso ' + (pos + 1) + ' de ' + steps.length + (reviewing ? '' : ' · recomendado');
      byId('pbStepStatus').textContent = '· ' + guidance.labels[value];
      prevStep.hidden = pos === 0;
      nextStep.hidden = pos === steps.length - 1;
      byId('pbNextStepName').textContent = steps[pos + 1]?.name || '';
      byId('pbStepSkipNote').hidden = nextStep.hidden;
      stepNavigation.hidden = prevStep.hidden && nextStep.hidden;
    } else {
      byId('nextLabel').textContent = following ? 'Seguimiento' : reviewing ? 'Tu trámite' : 'Tu siguiente paso';
    }
    byId('backToNext').hidden = !reviewing;
    byId('backToNext').textContent = next ? 'Volver a la recomendación' : 'Volver al resumen';
    byId('viewAll').hidden = !stepNavigation && reviewing;
    byId('nextTitle').textContent = step.name;
    byId('nextDescription').textContent = guidance.describe(step,profile,value,new Date());
    const guide = [key === 'tarjeta-sanitaria' && selectedRegion() ? 'Ver guía de mi territorio' : 'Ver guía paso a paso', primaryHref(step)];
    const inss = ['Consultar el alta en el INSS','https://sede.seg-social.gob.es/wps/portal/sede/sede/Ciudadanos/asistencia%20sanitaria/202043_tuss?changeLanguage=es'];
    const alternative = guidance.alternatives[key];
    const standard = key === 'seguridad-social' ? inss : guide;
    const renta = key === 'deduccion' && location.hash === '#seguimiento-deduccion';
    const notices = ['Notificaciones de la AEAT','https://sede.agenciatributaria.gob.es/Sede/notificaciones-cotejo-documentos/notificaciones.html'];
    const declaration = ['Declaraciones de Renta','https://sede.agenciatributaria.gob.es/Sede/procedimientoini/G229.shtml'];
    const main = renta ? notices : following ? guidance.followUp[key] : state.canal === 'sin-certificado' ? alternative : standard;
    const second = renta ? declaration : main === alternative ? guide : alternative;
    byId('nextAction').textContent = main[0] + ' →';
    byId('nextAction').href = main[1];
    byId('withoutId').textContent = second[0];
    byId('withoutId').href = second[1];
    applySupplementary(byId('nextRegional'),step);
    byId('currentStatus').value = value;
    byId('nextMarkReviewed').hidden = value !== 'pendiente';
    renderDocuments(step);
    const issues = renta ? [notices, declaration] : [
      ['No tengo certificado digital', alternative[1]],
      ...guidance.problems[key],
      ['No he recibido respuesta · ' + guidance.followUp[key][0], guidance.followUp[key][1]]
    ];
    byId('issueLinks').replaceChildren(...issues.map(linkTo));
  }
  function renderPrint(done){
    document.getElementById('pbPrintDate').textContent = 'Generado el '+new Date().toLocaleDateString('es-ES',{day:'2-digit',month:'long',year:'numeric'})+' · '+done+' de 7 apartados revisados';
    document.getElementById('pbPrintList').replaceChildren(...steps.map((step,index)=>{
      const row=document.createElement('div');row.className='pb-print-item';
      const heading=document.createElement('strong');heading.textContent=(index+1)+'. '+step.name+' — '+guidance.labels[guidance.status(state,step.key)];
      const note=document.createElement('p');note.textContent=step.desc;
      const link=document.createElement('p');link.append('Guía: ');
      const guide=document.createElement('a');guide.href=publicHref(primaryHref(step));guide.textContent=guide.href;link.append(guide);
      row.append(heading,note,link);
      const extra=supplementary(step);
      if(extra){const detail=document.createElement('p');const localGuide=document.createElement('a');localGuide.href=publicHref(extra.href);localGuide.textContent=extra.label;detail.append(localGuide);row.append(detail);}
      return row;
    }));
  }
  function render() {
    state = read();
    renderPlan();
    const profile = PBPlan.answers();
    const {next,waiting} = guidance.recommend(steps,state,profile);
    const done = steps.filter(s => state[s.key] === true).length;
    const finished = done === steps.length;
    const selected = viewing || next;
    if (selected !== current) {
      if (stepOptions) stepOptions.open = false;
      byId('stepDocs').open = false;
      byId('stepHelp').open = false;
    }
    if (current !== selected) reminder.open = false;
    current = selected;
    renderOverview();
    reminderDate.value = state.fechas?.[current?.key] || fmtLocalDate(tomorrow);
    byId('preferWithoutId').checked = state.canal === 'sin-certificado';
    byId('pbFamilySummary').textContent = guidance.summary(profile,new Date());
    byId('progressText').textContent = done + ' de 7 pasos revisados';
    byId('remainingText').textContent = finished ? 'Todo revisado' : waiting.length ? waiting.length + ' en curso' : (7-done) + ' por revisar';
    byId('progressTrack').setAttribute('aria-valuenow',String(done));
    byId('progressFill').style.width = (done/steps.length*100)+'%';
    byId('pbFinish').hidden = !finished || !!viewing;
    document.querySelector('.pb-simple').classList.toggle('is-finished',finished);
    byId('stepCard').hidden = !current;
    if (current) renderCard(current,next,profile);

    const other = waiting.filter(step => step !== current);
    byId('waitingList').hidden = !other.length;
    byId('waitingList').replaceChildren(...other.map(step => stepButton(step,
      step.name + ' · ' + guidance.labels[guidance.status(state,step.key)] + ' →')));
    const links = guidance.suggestions(profile,state,current?.key);
    byId('suggestions').hidden = !links.length;
    byId('suggestedLinks').replaceChildren(...links.map(linkTo));

    for (const update of updateRows) update();
    renderPrint(done);
    byId('printNext').textContent = next ? 'Siguiente gestión · ' + next.name : '';
    updateReminder(current);
    if (current) byId('reminderStep').textContent = current.name;
    document.getElementById('pbPanelRegionHint').textContent=selectedRegion()?'Mostramos enlaces de sanidad, fiscalidad y ayudas de '+selectRegion.options[selectRegion.selectedIndex].textContent+'. Puedes cambiarlo cuando quieras.':'Opcional. Verás enlaces locales de sanidad, deducciones y ayudas.';
  }
  document.getElementById('pbFinishPrint').addEventListener('click',()=>window.print());
  document.getElementById('pbDownloadPlan').addEventListener('click',()=>{render();window.print();});
  document.getElementById('resetProgress').addEventListener('click',()=>{
    if(!window.confirm('¿Reiniciar los estados de los siete pasos? Conservarás tus marcas de documentos y tus respuestas.'))return;
    const updated = read();
    delete updated.estados;
    delete updated.ayudasParciales;
    steps.forEach(s=>{updated[s.key]=false;});
    write(updated, true);
  });
  window.addEventListener('storage',e=>{
    if(!e.key||e.key===PBPlan.regionKey||e.key===PBPlan.answersKey)restoreRegion();
    if(!e.key||[KEY,PBDocuments.key,PBPlan.regionKey,PBPlan.answersKey].includes(e.key))render();
  });
  function openPanelLink(){
    const requested = steps.find(step => ['ayudas', 'deduccion'].includes(step.key)
      && location.hash === '#seguimiento-' + step.key);
    if (requested) {
      openStep(requested);
      if (stepOptions) stepOptions.open = true;
      return;
    }
    if(location.hash!=='#moreSteps')return;
    const details=document.getElementById('moreSteps');
    if(!details)return;
    requestAnimationFrame(()=>details.scrollIntoView({block:'start',behavior:'auto'}));
  }
  window.addEventListener('hashchange',openPanelLink);
  window.addEventListener('pageshow',openPanelLink);
  window.addEventListener('pageshow',e=>{if(e.persisted){restoreRegion();render();}});
  window.addEventListener('papelesbebe:progress',render);
  render();
  openPanelLink();
})();
