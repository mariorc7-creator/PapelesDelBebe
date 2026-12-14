(() => {
  const KEY = PBPlan.progressKey;
  const byId = id => document.getElementById(id);
  const guidance = PBGuidance;
  const selectPlan = document.getElementById('pbOpenPlan');
  const clearPlan = document.getElementById('pbClearPlan');
  const selectRegion=document.getElementById('pbPanelRegion');
  const healthByRegion={"andalucia":"/tarjeta-sanitaria-bebe-andalucia/?ruta=1","aragon":"/tarjeta-sanitaria-bebe-aragon/?ruta=1","asturias":"/tarjeta-sanitaria-bebe-asturias/?ruta=1","canarias":"/tarjeta-sanitaria-bebe-canarias/?ruta=1","cantabria":"/tarjeta-sanitaria-bebe-cantabria/?ruta=1","castilla-la-mancha":"/tarjeta-sanitaria-bebe-castilla-la-mancha/?ruta=1","castilla-y-leon":"/tarjeta-sanitaria-bebe-castilla-y-leon/?ruta=1","cataluna":"/tarjeta-sanitaria-bebe-cataluna/?ruta=1","ceuta":"/comunidades/ceuta/#tarjeta-sanitaria","comunidad-de-madrid":"/tarjeta-sanitaria-bebe-madrid/?ruta=1","comunidad-valenciana":"/tarjeta-sanitaria-bebe-comunitat-valenciana/?ruta=1","extremadura":"/tarjeta-sanitaria-bebe-extremadura/?ruta=1","galicia":"/tarjeta-sanitaria-bebe-galicia/?ruta=1","islas-baleares":"/tarjeta-sanitaria-bebe-baleares/?ruta=1","la-rioja":"/tarjeta-sanitaria-bebe-la-rioja/?ruta=1","melilla":"/comunidades/melilla/#tarjeta-sanitaria","navarra":"/tarjeta-sanitaria-bebe-navarra/?ruta=1","pais-vasco":"/tarjeta-sanitaria-bebe-pais-vasco/?ruta=1","region-de-murcia":"/tarjeta-sanitaria-bebe-murcia/?ruta=1"};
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
  const formatDate=value=>value.split('-').reverse().join('/');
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
    const date=document.createElement('small');date.className='pb-row-date';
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
      row.append(heading,note,link);
      return row;
    }));
  }

  function render(){
    state=read();
    const profile=PBPlan.answers();
    const total=steps.filter(s=>state[s.key]===true).length;
    const {next}=guidance.recommend(steps,state,profile);
    byId('progressText').textContent=total+' de 7 pasos revisados';
    byId('progressTrack').setAttribute('aria-valuenow',String(total));
    byId('progressFill').style.width=(total/steps.length*100)+'%';
    byId('pbPanelRegionHint').textContent=selectRegion.value?'La tarjeta sanitaria y las ayudas muestran opciones de tu comunidad.':'Es opcional. Si no eliges ninguna, verás las guías generales.';
    for(const {row,box,label,select,guide,date,step} of rows){
      const status=guidance.status(state,step.key);
      box.checked=state[step.key]===true;
      box.indeterminate=step.key==='ayudas'&&!box.checked&&Array.isArray(state.ayudasParciales)&&!!state.ayudasParciales.length;
      label.textContent=step.name+(box.indeterminate?' · Revisión parcial':'');
      select.value=status;guide.href=guideHref(step);
      row.classList.toggle('is-current',step===next);
      const value=state.fechas?.[step.key];
      date.hidden=!/^\d{4}-\d{2}-\d{2}$/.test(value||'')||['finalizado','no-aplica'].includes(status);
      date.textContent=date.hidden?'':'Recordatorio: '+formatDate(value);
    }
    const started=PBPlan.hasAnswers(), planStep=PBPlan.nextStep(profile);
    selectPlan.href=planStep===7?'/checklist/completada/':'/checklist/';
    selectPlan.textContent=planStep===7?'Ver mi plan personalizado →':started?'Continuar el cuestionario →':'Personalizar con el cuestionario →';
    byId('preferWithoutId').checked=state.canal==='sin-certificado';
    clearPlan.hidden=!started&&!selectRegion.value&&!Object.keys(state).length&&!PBDocuments.hasMarks()&&!hasDocumentSelection();
    renderPrint(total);
    byId('printNext').textContent=next?'Siguiente gestión · '+next.name:'';
  }
  clearPlan.addEventListener('click',()=>{
    if(!window.confirm('¿Borrar la comunidad, las respuestas, las fechas, los estados y las marcas de documentos guardados en este navegador?'))return;
    if(!PBPlan.clear({includeDocuments:true})){
      byId('saveError').textContent='No se ha podido borrar el plan en este navegador.';byId('saveError').hidden=false;return;
    }
    byId('saveError').hidden=true;restoreRegion();render();byId('pbPanelTitle').focus();
  });
  selectRegion.disabled=false;
  selectRegion.addEventListener('change',()=>{
    const saved=PBPlan.setRegion(selectRegion.value);
    byId('pbRegionError').hidden=saved;
    if(!saved)restoreRegion();
    render();
  });
  byId('preferWithoutId').addEventListener('change',event=>{
    const updated=read();
    if(event.target.checked)updated.canal='sin-certificado';else delete updated.canal;
    saveState(updated);
  });
  byId('resetProgress').addEventListener('click',()=>{
    if(!window.confirm('¿Reiniciar los estados de los siete pasos? Conservarás tus marcas de documentos y tus respuestas.'))return;
    const updated=read();delete updated.estados;delete updated.ayudasParciales;
    steps.forEach(s=>{delete updated[s.key];});saveState(updated);
  });
  byId('pbDownloadPlan').addEventListener('click',()=>{render();window.print();});
  function focusLinkedRow(){
    const row=rows.find(x=>'#'+x.row.id===location.hash)?.row;
    if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
  }
  window.addEventListener('hashchange',focusLinkedRow);
  window.addEventListener('storage',()=>{restoreRegion();render();});
  window.addEventListener('pageshow',()=>{restoreRegion();render();focusLinkedRow();});
  window.addEventListener('papelesbebe:progress',render);
  restoreRegion();render();
})();
