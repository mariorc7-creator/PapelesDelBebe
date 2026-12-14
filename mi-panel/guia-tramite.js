(() => {
  const page = location.pathname.replace(/\/$/,'');
  const fromPanel = new URLSearchParams(location.search).get('desde') === 'panel';
  const hub = page.startsWith('/comunidades/');
  if (hub && !fromPanel) return;
  const health = /^\/tarjeta-sanitaria-bebe(?:-.+)?$/.test(page);
  const key = health ? 'tarjeta-sanitaria' : hub ? (
    location.hash === '#tarjeta-sanitaria' ? 'tarjeta-sanitaria' : 'ayudas'
  ) : ({
    '/registro-civil-bebe':'registro',
    '/incluir-bebe-beneficiario-seguridad-social':'seguridad-social',
    '/alta-bebe-seguridad-social':'seguridad-social',
    '/empadronar-bebe':'padron',
    '/permiso-nacimiento-cuidado-menor':'prestacion',
    '/deduccion-maternidad':'deduccion',
    '/ayudas-nacimiento':'ayudas'
  })[page];
  if (!key || !document.querySelector('main')) return;
  const load = src => new Promise((ok,fail)=>{
    const existing = document.querySelector('script[src="'+src+'"]');
    if(existing){existing.addEventListener('load',ok,{once:true});existing.addEventListener('error',fail,{once:true});return;}
    const script=document.createElement('script');script.src=src;script.onload=ok;script.onerror=fail;document.head.append(script);
  });
  (async () => {
    if(!window.PBPlan)await load('/plan-familiar.js');
    if(!window.PBDocuments)await load('/documentos-tramites-bebe/documentos.js');
    if(!window.PBGuidance)await load('/mi-panel/orientacion.js');
    const storageKey=PBPlan.progressKey;
    const getState=()=>{try{return JSON.parse(localStorage.getItem(storageKey))||{};}catch(_){return {};}};
    const docsKey=({'seguridad-social':'ss','tarjeta-sanitaria':'sanitaria'})[key]||key;
    const region=PBPlan.getRegion();
    const territoryUrl=hub?page+'/':region?'/comunidades/'+region+'/':'/comunidades/';
    const el=(tag,copy)=>{const node=document.createElement(tag);if(copy)node.textContent=copy;return node;};
    const anchor=(href,label)=>{const a=el('a',label);a.href=href;return a;};
    const root=el('section');root.id='preparar-tramite';root.className='contenido-informativo seo-article';
    root.setAttribute('aria-labelledby','preparar-tramite-titulo');
    const title=el('h2','Prepara este trámite');title.id='preparar-tramite-titulo';root.append(title);
    const status=el('p');status.setAttribute('role','status');
    const detail=(name)=>{const d=el('details');d.append(el('summary',name));return d;};
    const docs=detail('Qué documentos necesitas');
    const existingDocs=PBDocuments.checked(docsKey);
    const docFields=[];
    for(const [id,label] of PBDocuments.items(docsKey)){
      const line=el('p'),wrap=el('label'),check=el('input');check.type='checkbox';check.checked=existingDocs.includes(id);
      wrap.append(check,' '+label);line.append(wrap);docs.append(line);docFields.push({id,check});
      check.addEventListener('change',()=>{
        if(PBDocuments.save(docsKey,docFields.filter(x=>x.check.checked).map(x=>x.id)))status.textContent='Marca guardada en este navegador.';
        else{check.checked=!check.checked;status.textContent='No se ha podido guardar la marca.';}
      });
    }
    docs.append(el('p',PBDocuments.data[docsKey].extra));
    const aid=detail('Ayudas y orientación');
    const helpLinks=el('ul');
    const related = [[hub?'/ayudas-nacimiento/':territoryUrl,hub?'Ayudas estatales por nacimiento':'Ayudas por comunidad'], ...PBGuidance.problems[key].map(([label,href])=>[href,label])];
    for(const [href,label] of related){
      if(new URL(href,location.origin).pathname.replace(/\/$/,'')===page)continue;
      const item=el('li');item.append(anchor(href,label));helpLinks.append(item);
    }
    aid.append(helpLinks);
    const remind=detail('Guardar un recordatorio');
    remind.append(el('p','Es una fecha personal, no un plazo oficial. Guardarla aquí no envía avisos.'));
    const form=el('form'),date=el('input'),label=el('label','Fecha ');
    date.type='date';date.required=true;label.append(date);
    const dateString=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    date.value=getState().fechas?.[key]||'';
    const save=el('button','Guardar fecha');save.type='submit';
    const remove=el('button','Quitar fecha');remove.type='button';remove.hidden=!date.value;
    const calendar=anchor('#','Abrir en Google Calendar →');calendar.hidden=true;
    function calendarFor(){
      const start=new Date(date.value+'T10:00:00');
      if(!date.value||date.value<dateString(new Date())||Number.isNaN(start.getTime())){calendar.hidden=true;return;}
      const stamp=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
      const end=new Date(start.getTime()+30*60000);
      calendar.href='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'Revisar: '+PBDocuments.data[docsKey].title,dates:stamp(start)+'/'+stamp(end),details:'Fecha personal, no plazo oficial. Guía: '+location.origin+page+'/'});
      calendar.target='_blank';calendar.rel='noopener noreferrer';calendar.hidden=false;
    }
    const showStatus=copy=>{status.textContent=copy;};
    function writeDate(value){
      const state=getState();state.fechas={...state.fechas};
      if(value)state.fechas[key]=value;else delete state.fechas[key];
      if(!Object.keys(state.fechas).length)delete state.fechas;
      try{localStorage.setItem(storageKey,JSON.stringify(state));window.dispatchEvent(new CustomEvent('papelesbebe:progress',{detail:state}));return true;}catch(_){showStatus('No se ha podido guardar el cambio.');return false;}
    }
    form.addEventListener('submit',e=>{e.preventDefault();if(date.value<dateString(new Date())){showStatus('Elige una fecha de hoy en adelante.');return;}if(writeDate(date.value)){remove.hidden=false;calendarFor();showStatus('Fecha guardada en Mi Panel.');}});
    remove.addEventListener('click',()=>{if(writeDate('')){date.value='';remove.hidden=true;calendar.hidden=true;showStatus('Fecha eliminada.');}});
    date.addEventListener('input',calendarFor);calendarFor();form.append(label,save,remove,calendar);remind.append(form);
    const back=el('p');back.append(anchor('/mi-panel/#seguimiento-'+key,'Volver a Mis trámites →'));
    const controls=el('style');controls.textContent='#preparar-tramite details{padding:10px 0;border-top:1px solid #e8e1ef} #preparar-tramite summary{cursor:pointer;min-height:44px;font-weight:720;display:list-item;padding:9px 0} #preparar-tramite form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#preparar-tramite form button,#preparar-tramite form input{min-height:44px;padding:5px 8px}#preparar-tramite [hidden]{display:none!important}';
    document.head.append(controls);root.append(docs,aid,remind,status,back);document.querySelector('main').append(root);
  })().catch(()=>{});
})();
