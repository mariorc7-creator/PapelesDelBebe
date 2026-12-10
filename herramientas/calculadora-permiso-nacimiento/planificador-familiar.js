/* Planificación opcional y orientativa; no altera el cálculo oficial ni persiste datos. */
(() => {
 const DAY=86400000;
 function parse(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;let [y,m,d]=s.split('-').map(Number);let a=new Date(Date.UTC(y,m-1,d,12));return a.getUTCFullYear()===y&&a.getUTCMonth()===m-1&&a.getUTCDate()===d?a:null;}
 function add(d,n){return new Date(d.getTime()+n*DAY);}
 function nextWorkday(d){let next=add(d,1);while([0,6].includes(next.getUTCDay()))next=add(next,1);return next;}
 function workdays(d,n){let cur=new Date(d),days=0;while(days<n){let w=cur.getUTCDay();if(w!==0&&w!==6)days++;if(days<n)cur=add(cur,1);}return cur;}
 function format(d){return new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d);}
 const obligatoryDays=42;
 function confirmedDays(start,vacation,lactation){
  const returnFromVacation=vacation?nextWorkday(workdays(start,vacation)):start;
  const lastDay=lactation?workdays(returnFromVacation,lactation):vacation?workdays(start,vacation):null;
  return {end:lastDay?add(lastDay,1):start,returnDate:lastDay?nextWorkday(lastDay):start};
 }
 function coverage(birth,nursery,first,second){
  const edges=[birth,nursery];
  for(const [start,end] of [...first,...second]){
   if(start>birth&&start<nursery)edges.push(start);
   if(end>birth&&end<nursery)edges.push(end);
  }
  edges.sort((a,b)=>a-b);
  const periods=[];
  for(let i=1;i<edges.length;i++){
   const start=edges[i-1],end=edges[i];
   if(+start===+end)continue;
   const atHome=ranges=>ranges.some(([from,to])=>start>=from&&start<to);
   const people=Number(atHome(first))+2*Number(atHome(second));
   const previous=periods.at(-1);
   if(previous?.people===people)previous.end=end;
   else periods.push({start,end,people});
  }
  const uncovered=periods.reduce((sum,{start,end,people})=>sum+(people?0:(end-start)/DAY),0);
  return {periods,uncovered};
 }
 function familyScenarios({birth,nursery,mono,weeksA,weeksB,vacation,lactation,secondStart}){
  const mandatoryEnd=add(birth,obligatoryDays);
  const firstEnd=confirmedDays(add(mandatoryEnd,weeksA*7),vacation,lactation).end;
  const first=[[birth,firstEnd]];
  if(mono)return [coverage(birth,nursery,first,[])];

  const deadline=new Date(birth);
  deadline.setUTCFullYear(deadline.getUTCFullYear()+1);
  const lastStart=add(deadline,-weeksB*7);
  const staggeredStart=secondStart||new Date(Math.min(firstEnd,lastStart));
  const together=coverage(birth,nursery,first,[[birth,add(mandatoryEnd,weeksB*7)]]);
  if(weeksB&&(staggeredStart<mandatoryEnd||staggeredStart>lastStart))return [together,null];

  const second=weeksB?[[birth,mandatoryEnd],[staggeredStart,add(staggeredStart,weeksB*7)]]:[[birth,mandatoryEnd]];
  return [together,coverage(birth,nursery,first,second)];
 }
 if(typeof module==='object'&&module.exports){
  module.exports={parse,add,confirmedDays,familyScenarios};
  return;
 }
 if (!/^\/herramientas\/calculadora-permiso-nacimiento\/?$/.test(location.pathname)) return;

 function timeline(title,result,mono){
  const labels=['Sin cubrir',mono?'En casa':'Progenitor 1 en casa','Progenitor 2 en casa','Ambos en casa'];
  if(!result)return '<section class="pb-family-output"><h4>'+title+'</h4><p>El segundo bloque debe comenzar después de las seis semanas obligatorias y terminar antes del primer cumpleaños. Ajusta la fecha o reduce las semanas.</p></section>';
  const periods=result.periods.map(({start,end,people})=>{
   const range=end-start===DAY?format(start):format(start)+' – '+format(add(end,-1));
   return '<li data-people="'+people+'"><strong>'+labels[people]+'</strong><span>'+range+'</span></li>';
  });
  const calendar=periods.length?'<ol class="pb-coverage-periods">'+periods.join('')+'</ol>':'<p>La guardería empieza el día del nacimiento.</p>';
  const headline=result.uncovered===1?'Os queda 1 día sin cubrir':'Os quedan '+result.uncovered+' días sin cubrir';
  return '<section class="pb-family-output"><h4>'+title+'</h4><p><strong>'+headline+'</strong></p>'+calendar+'</section>';
 }
 function init(){
  const input=document.getElementById('fecha'),tipo=document.getElementById('tipo'),main=document.querySelector('.perm-grid');
  if(!input||!tipo||!main||document.getElementById('pb-familia-plan'))return;
  const s=document.createElement('section');s.id='pb-familia-plan';s.className='tool-panel';s.setAttribute('aria-labelledby','pb-family-title');
  s.style.cssText='margin-top:18px;max-width:100%';
  s.innerHTML='<span class="perm-badge">NUEVO · OPCIONAL</span><h2 id="pb-family-title">Planifica la vuelta al trabajo en familia</h2><p>Explora escenarios después de las seis primeras semanas. No estamos asignando automáticamente tus semanas: tú eliges cuántas disfrutar seguidas. Los dos progenitores pueden planificar por separado.</p><div class="pb-family-grid"><div><label for="pb-parent-a">Semanas voluntarias · progenitor 1</label><input type="number" id="pb-parent-a" min="0" max="11" value="11" step="1"><small>De 0 a 11 semanas dentro del primer año, en el escenario general.</small></div><div id="pb-second-parent"><label for="pb-parent-b">Semanas voluntarias · progenitor 2</label><input type="number" id="pb-parent-b" min="0" max="11" value="11" step="1"><small>Derecho individual: no se ceden semanas entre progenitores.</small></div></div><div class="pb-family-grid"><div><label for="pb-vac">Vacaciones confirmadas (días laborables)</label><input type="number" id="pb-vac" min="0" max="90" value="0" step="1"><small>Solo progenitor 1; Se cuentan de lunes a viernes; no se descuentan festivos.</small></div><div><label for="pb-lac">Lactancia acumulada acordada (días laborables)</label><input type="number" id="pb-lac" min="0" max="90" value="0" step="1"><small>Introduce días confirmados. No existe un número fijo universal.</small></div></div><div class="pb-family-grid"><div><label for="pb-nursery">Fecha prevista de inicio de guardería</label><input type="date" id="pb-nursery"><small>Opcional. Completa la fecha para comparar la cobertura.</small></div><div id="pb-staggered"><label for="pb-second-start">Inicio del bloque voluntario del progenitor 2 al alternar</label><input type="date" id="pb-second-start"><small>Si lo dejas vacío, se propone empezar tras el bloque del progenitor 1 o antes si lo exige el límite del primer año.</small></div></div><button type="button" id="pb-calc-family"  class="tool-cta">Calcular planificación →</button><div id="pb-family-result" role="status" aria-live="polite" style="margin-top:14px"></div><p style="font-size:.83rem;line-height:1.55;color:#656b7d;margin:14px 0 0">Simulación ilustrativa, no calendario definitivo. Las vacaciones pueden requerir acuerdo; la lactancia depende de calendario laboral y circunstancias individuales. La parte voluntaria puede disfrutarse por periodos semanales, no necesariamente justo después de las seis semanas. Las semanas reservadas hasta los 8 años quedan fuera de esta simulación: su duración depende del régimen aplicable a la fecha de nacimiento. Los cálculos no incluyen festivos autonómicos, locales, vacaciones del segundo progenitor, ampliaciones especiales ni modalidades a tiempo parcial. No guardamos estos escenarios.</p><div class="tool-links"><a href="https://prestaciones.seg-social.es/servicio/prestacion-nacimiento-adopcion-cuidado-menor" target="_blank" rel="noopener noreferrer">Seguridad Social: duración y reparto ↗</a><a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430" target="_blank" rel="noopener noreferrer">BOE: vacaciones y lactancia ↗</a></div>';
  const style=document.createElement('style');style.textContent='.pb-family-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:13px 0}.pb-family-grid>div{min-width:0}.pb-family-grid label{display:block;font-weight:800;margin-bottom:6px}.pb-family-grid input{display:block;width:100%;max-width:220px;padding:10px;border:1px solid #cdd2e7;border-radius:10px;font:inherit}.pb-family-grid small{display:block;color:#677084;line-height:1.45;margin-top:5px}.pb-family-output{padding:15px;border-radius:15px;background:#f1f3ff;border:1px solid #d9dcfb}.pb-family-output h3{margin:0 0 10px}.pb-family-output p{margin:8px 0}@media(max-width:640px){.pb-family-grid{grid-template-columns:1fr}}';style.textContent+='.pb-coverage-periods{display:grid;gap:6px;list-style:none;padding:0;margin:10px 0 0}.pb-coverage-periods li{display:grid;gap:2px;border-radius:8px;padding:8px 10px;background:#fff;border-inline-start:4px solid #6259bd}.pb-coverage-periods [data-people="3"]{border-color:#187267}.pb-coverage-periods [data-people="0"]{border-color:#ad4e25;background:#fff4ec}.pb-family-result-note{margin-top:14px}.pb-coverage-grid{align-items:start}.pb-coverage-grid>section{min-width:0}';
  document.head.appendChild(style);
  main.insertAdjacentElement('afterend',s);
  const advanced=document.createElement('div');
  advanced.className='tool-panel pb-permit-advanced';
  advanced.innerHTML='<strong>¿Quieres planificar la vuelta al trabajo?</strong><p>Opcional: combina semanas de permiso, vacaciones y lactancia para explorar una fecha orientativa.</p><button type="button" id="pbPermitAdvancedButton" class="tool-cta" aria-expanded="false" aria-controls="pb-familia-plan">Abrir planificación avanzada →</button>';
  s.insertAdjacentElement('beforebegin',advanced);
  advanced.querySelector('button').addEventListener('click',()=>{
    const open=s.classList.toggle('pb-permit-open');
    advanced.querySelector('button').setAttribute('aria-expanded',String(open));
    advanced.querySelector('button').textContent=open?'Cerrar planificación avanzada':'Abrir planificación avanzada →';
    if(open)s.scrollIntoView({block:'start',behavior:'auto'});
  });
  // Reabrir el planificador desde el resultado, reutilizando fecha y tipo de familia.
  const params=new URLSearchParams(location.search);
  if(params.get('plan')==='1'){
    if(params.get('tipo')==='mono'||params.get('tipo')==='general') tipo.value=params.get('tipo');
    if(/^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha')||'')) input.value=params.get('fecha');
    for(const checkbox of input.form.querySelectorAll('input[type="checkbox"]')){
      if(params.get(checkbox.name)==='1')checkbox.checked=true;
    }
    s.classList.add('pb-permit-open');
    const trigger=advanced.querySelector('button');
    trigger.setAttribute('aria-expanded','true');
    trigger.textContent='Cerrar planificación avanzada';
    requestAnimationFrame(()=>s.scrollIntoView({block:'start',behavior:'auto'}));
  }
  const second=document.getElementById('pb-second-parent');
  const staggered=document.getElementById('pb-staggered');
  const nurseryInput=document.getElementById('pb-nursery');
  const secondStartInput=document.getElementById('pb-second-start');
  const out=document.getElementById('pb-family-result');
  const firstWeeks=document.getElementById('pb-parent-a');
  const update=()=>{
    const mono=tipo.value==='mono';
    second.hidden=staggered.hidden=mono;
    const max=mono?22:11;
    firstWeeks.max=max;
    firstWeeks.previousElementSibling.textContent=mono?'Semanas voluntarias':'Semanas voluntarias · progenitor 1';
    firstWeeks.nextElementSibling.textContent='De 0 a '+max+' semanas voluntarias durante el primer año.';
    if(+firstWeeks.value>max)firstWeeks.value=max;
  };
  tipo.addEventListener('change',update);
  update();
  const clear=()=>out.replaceChildren();
  s.addEventListener('input',clear);
  input.form.addEventListener('change',clear);
  document.getElementById('pb-calc-family').addEventListener('click',()=>{
    const birth=parse(input.value),mono=tipo.value==='mono',limit=mono?22:11;
    const raw=['pb-parent-a','pb-parent-b','pb-vac','pb-lac'].map(id=>document.getElementById(id).value);
    if(mono)raw[1]='0';
    const v=raw.map(Number),max=[limit,11,90,90];
    if(!birth){out.textContent='Introduce primero una fecha válida de nacimiento o prevista en la calculadora superior.';return;}
    if(input.value<'2025-07-31'){out.textContent='Consulta el régimen transitorio en Seguridad Social: esta simulación no cubre esa fecha.';return;}
    if(input.form.querySelector('input[type="checkbox"]:checked')){
      out.textContent='Esta planificación no cubre los casos especiales marcados. Confirma la duración y la forma de disfrute con la Seguridad Social.';
      return;
    }
    if(v.some((x,i)=>!Number.isInteger(x)||x<0||x>max[i]||raw[i]==='')){out.textContent='Revisa los números: las semanas y días deben ser enteros dentro de los límites indicados.';return;}
    const nursery=parse(nurseryInput.value);
    const secondStart=mono?null:parse(secondStartInput.value);
    if(nurseryInput.validity.badInput||(nurseryInput.value&&!nursery)||(nursery&&nursery<birth)){
      out.textContent='Introduce una fecha de guardería igual o posterior al nacimiento previsto.';
      return;
    }
    if(nursery&&!mono&&(secondStartInput.validity.badInput||(secondStartInput.value&&!secondStart))){
      out.textContent='Introduce una fecha válida para el bloque del progenitor 2.';
      return;
    }
    const start=add(birth,obligatoryDays),oneEnd=add(start,v[0]*7),twoEnd=add(start,v[1]*7);
    const afterLac=confirmedDays(oneEnd,v[2],v[3]).returnDate;
    let comparison='';
    if(nursery){
      const [together,staggeredResult]=familyScenarios({
        birth,nursery,mono,weeksA:v[0],weeksB:v[1],vacation:v[2],lactation:v[3],secondStart
      });
      const calendars=mono?timeline('Tu calendario',together,true):
        timeline('Más tiempo juntos al principio',together,false)+timeline('Alargar el cuidado en casa',staggeredResult,false);
      comparison='<h3>Cuidados hasta el inicio de la guardería</h3>'+
        '<div class="'+(mono?'':'pb-family-grid pb-coverage-grid')+'">'+calendars+'</div>'+
        '<p class="pb-family-result-note">Se cuentan días naturales desde el nacimiento hasta la víspera de la guardería. Cada día de coincidencia cuenta una sola vez. Las vacaciones y la lactancia confirmadas se colocan seguidas tras el permiso, de lunes a viernes, sin descontar festivos. El calendario incluye los fines de semana entre esos días y termina el último día confirmado. Los demás días figuran como hueco si ningún progenitor tiene un bloque previsto.</p>';
    }
    const chunks=['<h3>Fechas orientativas con los bloques seguidos</h3>','<p><strong>Tras seis semanas obligatorias:</strong> '+format(start)+'</p>',
     '<p><strong>Progenitor 1:</strong> '+v[0]+' semanas voluntarias seguidas · vuelta estimada antes de vacaciones y lactancia: '+format(oneEnd)+'</p>'];
    if(!mono)chunks.push('<p><strong>Progenitor 2:</strong> '+v[1]+' semanas voluntarias seguidas · vuelta estimada: '+format(twoEnd)+'</p>');
    if(v[2]||v[3])chunks.push('<p><strong>Progenitor 1 tras '+v[2]+' días de vacaciones y '+v[3]+' de lactancia acumulada:</strong> '+format(afterLac)+' (solo lunes a viernes; sin festivos)</p>');
    chunks.push('<p><strong>Semanas voluntarias del primer año sin colocar:</strong> '+(limit-v[0])+(mono?'': ' para progenitor 1; '+(11-v[1])+' para progenitor 2')+'. No se han planificado las semanas reservadas hasta los 8 años.</p>');
    out.innerHTML=comparison+'<div class="pb-family-output">'+chunks.join('')+'</div>';
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();