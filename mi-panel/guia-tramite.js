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
    const main=document.querySelector('main');
    const root=el('details');root.id='preparar-tramite';root.className='pb-prepare-tools';
    const title=el('summary','Prepara este trámite');title.className='pb-prepare-trigger';root.append(title);
    const body=el('div');body.className='pb-prepare-body';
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
    const controls=el('style');controls.textContent=[
      '#preparar-tramite{max-width:48rem;margin:14px auto 18px;padding:0 12px;border:0;background:transparent;box-shadow:none;scroll-margin-top:100px}',
      '#preparar-tramite>summary{display:flex!important;align-items:center;justify-content:center;gap:8px;width:fit-content;max-width:100%;margin:auto;min-height:44px;padding:7px 13px;border:1px solid #c9b9e2;border-radius:10px;background:#f5f0fa;color:#50377a;cursor:pointer;font-size:.92rem;font-weight:750}',
      '#preparar-tramite>summary::-webkit-details-marker{display:none}',
      '#preparar-tramite>summary::after{content:"＋";position:static;margin:0}',
      '#preparar-tramite[open]>summary::after{content:"−"}',
      '#preparar-tramite summary:focus-visible{outline:3px solid #794dab;outline-offset:3px}',
      '#preparar-tramite .pb-prepare-body{margin-top:10px;padding:4px 14px 10px;background:white;border:1px solid #e6deed;border-radius:12px}',
      '#preparar-tramite details{padding:2px 0;border:0;border-bottom:1px solid #e8e1ef;background:transparent}',
      '#preparar-tramite details>summary{cursor:pointer;min-height:44px;font-weight:720;display:list-item;padding:9px 0}',
      '#preparar-tramite form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '#preparar-tramite form button,#preparar-tramite form input{min-height:44px;padding:5px 8px}',
      '#preparar-tramite [hidden]{display:none!important}'
    ].join('');
    document.head.append(controls);body.append(docs,aid,remind,status,back);root.append(body);
    const heading=main.querySelector('h1');
    const intro=heading?.closest('section, header, .seo-hero, .article-hero, .pb-hub-hero');
    if(intro && main.contains(intro))intro.after(root);
    else if(heading)heading.after(root);
    else main.prepend(root);
    if(location.hash==='#preparar-tramite')root.open=true;
  })().catch(()=>{});
})();
