/* Simulación de cuidados. Solo se conserva el resumen elegido mediante Añadir a Mi Panel. */
(() => {
 const DAY=86400000;
 function parse(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;let [y,m,d]=s.split('-').map(Number);let a=new Date(Date.UTC(y,m-1,d,12));return a.getUTCFullYear()===y&&a.getUTCMonth()===m-1&&a.getUTCDate()===d?a:null;}
 function add(d,n){return new Date(d.getTime()+n*DAY);}
 const iso = d => d.toISOString().slice(0,10);
 const format = d => new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(d);
 const weekdays = [1,2,3,4,5];
 const obligatoryDays = 42;
 const works = (date,days,holidays) => days.includes(date.getUTCDay()) && !holidays.has(iso(date));
 function confirmedDays(start,vacation,lactation,days=weekdays,holidays=new Set()){
   if(!days.length) throw Error('Elige al menos una jornada de trabajo.');
   let left=vacation+lactation, current=start;
   while(left>0){
     if(works(current,days,holidays)) left--;
     current=add(current,1);
   }
   const end=current;
   while(!works(current,days,holidays)) current=add(current,1);
   return {end,returnDate:current};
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
 function familyScenarios({birth,nursery,mono,weeksA,weeksB,vacation,lactation,secondStart,
   work=weekdays,care=weekdays,holidays=new Set(),support=new Set()}){
   const mandatoryEnd=add(birth,obligatoryDays);
   const oneEnd=add(mandatoryEnd,weeksA*7);
   const extra=confirmedDays(oneEnd,vacation,lactation,work,holidays);
   const first=[[birth,extra.end]];
   const deadline=new Date(birth);
   deadline.setUTCFullYear(deadline.getUTCFullYear()+1);
   const lastStart=add(deadline,-weeksB*7);
   const alternate=secondStart||new Date(Math.min(extra.end,lastStart));
   function simulate(start){
     const secondEnd=add(start,weeksB*7);
     const second=mono?[]:[[birth,mandatoryEnd]];
     if(!mono && weeksB) second.push([start,secondEnd]);
     const result=coverage(birth,nursery,first,second);
     const days=[];
     for(const {start,end,people} of result.periods){
       for(let d=start; d<end; d=add(d,1)){
         const date=iso(d), holiday=holidays.has(date), job=work.includes(d.getUTCDay());
         const need=care.includes(d.getUTCDay());
         const state=people ? ['','P1','P2','Ambos'][people] :
           !need?'Libre':holiday?'Festivo':support.has(date)?'Apoyo':'Falta';
         days.push({date,state,people,job,need,holiday});
       }
     }
     return {...result,days,oneEnd,firstReturn:extra.returnDate,secondStart:start,secondEnd,
       secondReturn:confirmedDays(weeksB?secondEnd:mandatoryEnd,0,0,work,holidays).returnDate,
       jobs:days.filter(d=>!d.people&&d.job&&!d.holiday).length,
       supported:days.filter(d=>d.state==='Apoyo').length,
       missing:days.filter(d=>d.state==='Falta').map(d=>d.date)};
   }
   const together=simulate(mandatoryEnd);
   if(mono)return [together];
   return [together,weeksB&&(alternate<mandatoryEnd||alternate>lastStart)?null:simulate(alternate)];
 }
 const islands={
   'El Hierro':['07-05','09-24','09-24'],'Fuerteventura':['09-19','09-18','09-17'],
   'Gran Canaria':['09-08','09-08','09-08'],'La Gomera':['10-06','10-05','10-04'],
   'La Palma':['08-05','08-05','08-05'],'Lanzarote y La Graciosa':['09-15','09-15','09-15'],
   'Tenerife':['02-03','02-02','02-02']
 };
 function regionalDays(catalog,region,area){
   const dates=new Set(catalog[region]?.days||[]);
   if(region==='canarias' && Object.hasOwn(islands,area))
     islands[area].forEach((value,i)=>dates.add((2025+i)+'-'+value));
   if(region==='cataluna'&&area==='Arán'){
     for(const date of ['2025-12-26','2026-12-26','2027-03-29']){
       dates.delete(date);
       dates.add(date.slice(0,4)+'-06-17');
     }
   }
   return dates;
 }
 if(typeof module==='object'&&module.exports){
   module.exports={parse,add,confirmedDays,familyScenarios,regionalDays};
   return;
 }
 const key='pb_guarderia_v1';
 const byId=id=>document.getElementById(id);
 const path='/herramientas/calculadora-permiso-nacimiento/';
 const labels=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
 const names=['A la vez','Por turnos'];
 function saved(){
   try{
     const v=JSON.parse(localStorage.getItem(key));
     if(v && typeof v.title==='string' && typeof v.summary==='string' && Array.isArray(v.drafts) &&
       v.drafts.every(x=>typeof x==='string') && typeof v.gaps==='string') return v;
   }catch(_){}
 }
 function draftBox(container,text){
   const details=document.createElement('details');
   const summary=document.createElement('summary');
   summary.textContent='Borrador para la empresa · '+text.split('\n')[0];
   const box=document.createElement('textarea');
   box.rows=9;
   box.setAttribute('aria-label',summary.textContent);
   box.value=text.slice(text.indexOf('\n')+1);
   const button=document.createElement('button');
   button.type='button';
   button.textContent='Copiar borrador';
   button.onclick=async()=>{
     try{await navigator.clipboard.writeText(box.value);button.textContent='Copiado';}
     catch(_){box.focus();box.select();button.textContent='Texto seleccionado para copiar';}
   };
   details.append(summary,box,button);
   container.append(details);
 }
 const panel=byId('pb-guarderia-panel');
 if(panel){
   function refresh(){
     const v=saved();
     panel.innerHTML='<h2>¿Llegamos a la guardería?</h2>';
     if(!v) panel.insertAdjacentHTML('beforeend','<p>Compara los permisos, las vacaciones y los apoyos hasta el primer día completo de escuela. Guarda un escenario para ver aquí los días pendientes y los borradores para la empresa.</p>');
     if(v){
       for(const text of [v.title,v.summary,v.gaps]){
         const line=document.createElement('p');
         line.textContent=text;
         panel.append(line);
       }
       v.drafts.forEach(d=>draftBox(panel,d));
       const clear=document.createElement('button');
       clear.type='button';
       clear.textContent='Eliminar escenario';
       clear.onclick=()=>{
         try{localStorage.removeItem(key);refresh();window.dispatchEvent(new Event('guarderiaActualizada'));}
         catch(_){clear.textContent='No se pudo borrar el escenario';}
       };
       panel.append(clear);
     }
     panel.insertAdjacentHTML('beforeend','<p><a href="'+path+'#pb-familia-plan">Comparar permisos y días de cuidado →</a></p>');
   }
   window.addEventListener('storage',refresh);
   window.addEventListener('pageshow',refresh);
   window.addEventListener('ayudasBorradas',refresh);
   refresh();
   return;
 }
 const catalog=JSON.parse(byId('pb-holidays').textContent);
 const s=byId('pb-familia-plan');
 const options=(values)=>values.map(name=>'<option>'+name+'</option>').join('');
 const checks=(id,title)=>'<fieldset><legend>'+title+'</legend><div class="gc-week">'+[1,2,3,4,5,6,0].map(n=>
   '<label><input type="checkbox" name="'+id+'" value="'+n+'" '+(n>0&&n<6?'checked':'')+' aria-label="'+labels[n]+'">'+labels[n].slice(0,2)+'</label>').join('')+'</div></fieldset>';
 s.innerHTML=`
 <span class="perm-badge">PLANIFICACIÓN FAMILIAR</span>
 <h2>¿Llegamos a la guardería?</h2>
 <p>Compara los permisos hasta la víspera del primer día completo. Si hay adaptación, indica cuándo empieza el horario que necesitas. Deja la fecha de escuela en blanco para estimar solo la vuelta.</p>
 <div class="gc-pair">
 <label>Nacimiento o fecha prevista<input id="gc-birth" type="date" min="2025-07-31"></label>
 <label>Primer día a jornada completa<input id="gc-school" type="date"></label>
 <label>Situación familiar<select id="gc-kind"><option value="general">Dos progenitores</option><option value="mono">Familia monoparental</option></select></label>
 <label>Calendario laboral<select id="gc-region"><option value="">Sin festivos automáticos</option>${Object.entries(catalog).map(([id,t])=>'<option value="'+id+'">'+t.name+'</option>').join('')}</select></label>
 <label id="gc-area-label" hidden>Zona del calendario<select id="gc-area"></select></label>
 </div>
 <p id="gc-info"></p>
 <label class="gc-line"><input id="gc-official" type="checkbox" checked> Descontar los festivos del BOE que no trabajo</label>
 <details><summary>Qué festivos se aplican</summary>
 <p>Calendarios laborales de <a href="https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-21316">2025</a>, <a href="https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-21667">2026</a> y <a href="https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254">2027</a>. Confirma las fiestas recuperables, los turnos y el calendario del centro. Añade abajo las fiestas locales. Si trabajas algún festivo puedes volver a contarlo.</p>
 <p id="gc-days"></p></details>
 <h3>Cómo repartir el permiso</h3>
 <p>Contamos seis semanas iniciales obligatorias desde el nacimiento. Después, cada persona elige su propio bloque de semanas completas.</p>
 <div class="gc-pair">
 <label>Semanas voluntarias · P1<input id="pb-parent-a" type="number" min="0" max="11" value="11"><small id="gc-max"></small></label>
 <label id="pb-second-parent">Semanas voluntarias · P2<input id="pb-parent-b" type="number" min="0" max="11" value="11"><small>De 0 a 11 semanas.</small></label>
 <label>Vacaciones de P1 · jornadas<input type="number" min="0" max="90" value="0" id="pb-vac"></label>
 <label>Lactancia acumulada de P1 · jornadas<input type="number" min="0" max="90" value="0" id="pb-lac"></label>
 </div>
 <p><a href="/permiso-lactancia/#calculo">Estima la lactancia acumulada</a>. Introduce solo jornadas confirmadas. Se añaden al final del bloque de P1, primero las vacaciones y después la lactancia.</p>
 <label id="gc-delay">Inicio del bloque de P2 por turnos (opcional)<input type="date" id="gc-start"><small>Por defecto, al terminar P1 o antes si lo exige el límite del primer año. Puedes adelantarlo o retrasarlo.</small></label>
 ${checks('work','Jornadas de trabajo habituales')}
 ${checks('care','Días que necesitan cuidados')}
 <p>Usamos un calendario laboral común para estimar la vuelta. Los días de cuidado pueden ser distintos, incluidos fines de semana.</p>
 <details id="gc-extras"><summary>Apoyos confirmados, festivos locales y excepciones</summary>
 <label>Tipo de ajuste<select id="gc-mode"><option value="support">Apoyo o día ya cubierto</option><option value="holiday">Festivo o día sin trabajo</option><option value="working">Festivo que sí trabajo</option></select></label>
 <div class="gc-pair"><label>Desde<input id="gc-first" type="date"></label><label>Hasta, incluido (opcional)<input id="gc-last" type="date"></label></div>
 <button type="button" id="gc-add">Añadir días</button><div id="gc-adjustments"></div><p role="status" id="gc-msg"></p>
 </details>
 <p class="gc-note">Escenario general desde el 31 de julio de 2025. No incluye las semanas reservadas hasta los ocho años, ampliaciones especiales ni tiempo parcial. Comprueba tu caso y el preaviso con la empresa y la <a href="https://prestaciones.seg-social.es/servicio/prestacion-nacimiento-adopcion-cuidado-menor">Seguridad Social</a>.</p>
 <button type="button" class="gc-primary" id="pb-calc-family">Comparar cobertura</button>
 <p id="gc-error" role="alert"></p>
 <div id="pb-family-result" tabindex="-1"></div>`;
 const field=id=>byId('gc-'+id);
 const value=id=>field(id).value;
 const out=byId('pb-family-result'), trigger=byId('pbPermitAdvancedButton');
 const region=field('region'),kind=field('kind'),birthField=field('birth');
 const params=new URLSearchParams(location.search);
 const hashRegion=location.hash.split('/')[1];
 region.value=[hashRegion,window.PBPlan?.getRegion()].find(k=>Object.hasOwn(catalog,k))||'';
 function open(show=true){
   s.classList.toggle('pb-permit-open',show);
   trigger.setAttribute('aria-expanded',String(show));
   trigger.textContent=show?'Cerrar planificación':'¿Llegamos a la guardería? →';
   if(show) requestAnimationFrame(()=>s.scrollIntoView({block:'start'}));
 }
 trigger.onclick=()=>open(!s.classList.contains('pb-permit-open'));
 function jump(){
   if(location.hash.split('/')[0]==='#pb-familia-plan')open();
 }
 window.addEventListener('hashchange',jump);
 function reset(){
   out.replaceChildren();
   field('error').textContent='';
 }
 function updateKind(){
   const mono=kind.value==='mono';
   const a=byId('pb-parent-a');
   a.max=mono?22:11;
   if(+a.value>+a.max) a.value=a.max;
   field('max').textContent='De 0 a '+a.max+' semanas.';
   byId('pb-second-parent').hidden=field('delay').hidden=mono;
   if(mono)byId('pb-parent-b').value=0;
   else if(kind.dataset.previous==='mono')byId('pb-parent-b').value=11;
   kind.dataset.previous=kind.value;
   byId('tipo').value=kind.value;
   reset();
 }
 function displayDays(){
   const dates=regionalDays(catalog,region.value,value('area'));
   field('days').textContent=[...dates].sort().map(x=>format(parse(x))).join(' · ')||'Sin calendario seleccionado.';
 }
 function updateRegion(){
   const id=region.value;
   const areas=id==='canarias'?Object.keys(islands):id==='cataluna'?['Cataluña excepto Arán','Arán']:[];
   field('area-label').hidden=!areas.length;
   field('area').innerHTML=(id==='canarias'?'<option value="">Elige isla</option>':'')+options(areas);
   field('official').disabled=!id;
   field('info').innerHTML=id?'<a href="/comunidades/'+id+'/">Consultar la guía de '+catalog[id].name+' →</a> Cambiar el calendario aquí no modifica tu plan.':'Puedes calcular sin festivos o elegir uno de los 19 territorios.';
   displayDays();
   reset();
 }
 const adjustments=[];
 function showAdjustments(){
   reset();
   field('adjustments').replaceChildren();
   adjustments.forEach((range,i)=>{
     const button=document.createElement('button');
     button.type='button';
     button.textContent=range.label+' · '+format(range.start)+(range.end>range.start?' – '+format(range.end):'')+' · Quitar';
     button.onclick=()=>{adjustments.splice(i,1);showAdjustments();};
     field('adjustments').append(button);
   });
 }
 field('add').onclick=()=>{
   const start=parse(value('first')),end=parse(value('last')||value('first'));
   if(!start||!end||end<start||end-start>1096*DAY){
     field('msg').textContent='Revisa el intervalo. El último día debe ser igual o posterior al primero, con un máximo de tres años.';
     return;
   }
   adjustments.push({start,end,mode:value('mode'),label:field('mode').selectedOptions[0].textContent});
   field('first').value=field('last').value='';
   field('msg').textContent='Intervalo añadido. Las fechas repetidas se cuentan una sola vez.';
   showAdjustments();
 };
 const topBirth=byId('fecha'),topKind=byId('tipo');
 if(params.get('plan')==='1'){
   if(parse(params.get('fecha')))topBirth.value=params.get('fecha');
   topKind.value=params.get('tipo')==='mono'?'mono':'general';
   for(const box of byId('pbPermitWizard').querySelectorAll('fieldset input'))box.checked=params.get(box.name)==='1';
   history.replaceState(history.state,'',path+'#pb-familia-plan');
 }
 birthField.value=topBirth.value;
 kind.value=topKind.value;
 topBirth.oninput=()=>{birthField.value=topBirth.value;reset();};
 birthField.oninput=()=>{topBirth.value=birthField.value;};
 topKind.onchange=()=>{kind.value=topKind.value;updateKind();};
 kind.onchange=updateKind;
 region.onchange=updateRegion;
 field('area').onchange=displayDays;
 s.addEventListener('input',e=>{if(!out.contains(e.target))reset();});
 const wizard=byId('pbPermitWizard');
 wizard.addEventListener('change',reset);
 wizard.addEventListener('submit',e=>{
   if(byId('objetivo').value!=='guarderia')return;
   e.preventDefault();
   birthField.value=topBirth.value;
   kind.value=topKind.value;
   updateKind();
   open();
   field('school').focus({preventScroll:true});
 });
 updateRegion();updateKind();jump();
 function ranges(dates){
   const groups=[];
   for(const date of dates){
     const day=parse(date),last=groups.at(-1);
     if(last && day-last.end===DAY) last.end=day;
     else groups.push({start:day,end:day});
   }
   return groups.map(g=>format(g.start)+(g.end>g.start?' – '+format(g.end):'')).join(', ');
 }
 function calendar(plans){
   const months=[...new Set(plans[0].days.map(d=>d.date.slice(0,7)))];
   const box=document.createElement('section');
   box.innerHTML='<h3>Calendario de cuidados</h3><label>Mes<select>'+months.map(m=>'<option value="'+m+'">'+parse(m+'-01').toLocaleDateString('es-ES',{month:'long',year:'numeric',timeZone:'UTC'})+'</option>').join('')+'</select></label>'+
     '<p>'+(plans.length===2?'Primera fila de cada día · A la vez. Segunda · Por turnos. P1 y P2 indican quién está en casa. ':'P1 indica el permiso o descanso. ')+'«Libre» indica que no se necesitan cuidados.</p><div class="gc-month"></div>';
   const select=box.querySelector('select');
   const firstGap=plans.flatMap(r=>r.missing).sort()[0];
   select.value=firstGap?.slice(0,7)||months.at(-1);
   function paint(){
     const grid=box.querySelector('.gc-month');
     grid.innerHTML=['L','M','X','J','V','S','D'].map(x=>'<b>'+x+'</b>').join('');
     let first=true;
     plans[0].days.forEach(({date},i)=>{
       if(!date.startsWith(select.value))return;
       const d=parse(date);
       const cell=document.createElement('div');
       if(first)cell.style.gridColumnStart=(d.getUTCDay()+6)%7+1;
       first=false;
       cell.innerHTML='<strong>'+d.getUTCDate()+'</strong>'+plans.map(r=>{
         const state=r.days[i].state;
         return '<span data-state="'+state+'">'+({Ambos:'1+2',Festivo:'Fest.',Apoyo:'Ayuda'}[state]||state)+'</span>';
       }).join('');
       cell.setAttribute('aria-label',format(d)+'. '+plans.map((r,j)=>(plans.length===2?names[j]+' ':'')+r.days[i].state).join('. '));
       grid.append(cell);
     });
   }
   select.onchange=paint;
   paint();
   return box;
 }
 function draft(plan,n,cfg){
   const weeks=n===1?cfg.weeksA:cfg.weeksB;
   const start=n===1?add(cfg.birth,42):plan.secondStart;
   const end=n===1?plan.oneEnd:plan.secondEnd;
   const lines=['P'+n,'Asunto: Propuesta de organización del permiso y reincorporación','','Hola,','Quisiera revisar este calendario orientativo con el equipo:'];
   if(weeks) lines.push('• Bloque voluntario de '+weeks+' semanas del '+format(start)+' al '+format(add(end,-1))+', ambos incluidos.');
   if(n===1 && cfg.vacation)lines.push('• Vacaciones a continuación del permiso: '+cfg.vacation+' jornadas.');
   if(n===1 && cfg.lactation)lines.push('• Lactancia acumulada: '+cfg.lactation+' jornadas.');
   if(n===2 && weeks && start>add(cfg.birth,42))lines.push('• Entre el bloque inicial y el voluntario me reincorporaría según mi calendario de trabajo.');
   lines.push('• Vuelta estimada tras el último bloque: '+format(n===1?plan.firstReturn:plan.secondReturn)+'.',
     '¿Podéis confirmar las fechas, el preaviso aplicable y la documentación necesaria?','','Gracias.');
   return lines.join('\n');
 }
 function showPlan(plan,index,cfg){
   const box=document.createElement('article');
   box.className='gc-result';
   const title=cfg.mono?'Un progenitor':names[index];
   const missing=plan.missing.length;
   const count=missing===0?'Todos los días cubiertos':missing===1?'1 día sin cubrir':missing+' días sin cubrir';
   const school=cfg.school?'Inicio a jornada completa · '+format(cfg.nursery):'Solo estimación de la vuelta';
   const returns='Vuelta estimada de P1 · '+format(plan.firstReturn)+(cfg.mono?'':'. Vuelta de P2 tras el último bloque · '+format(plan.secondReturn));
   const schedule='Semanas voluntarias de P1 · '+cfg.weeksA+'. Vacaciones · '+cfg.vacation+' jornadas. Lactancia · '+cfg.lactation+' jornadas.'+
     (cfg.mono?'':' Semanas voluntarias de P2 · '+cfg.weeksB+(cfg.weeksB?' desde el '+format(plan.secondStart):'')+'.');
   const summary=school+'. '+schedule+' '+returns+(cfg.school?'. '+count+'. Apoyos efectivos · '+plan.supported:'');
   const gaps=missing?'Días pendientes · '+ranges(plan.missing):'';
   box.innerHTML='<h3>'+title+'</h3>'+(cfg.school?'<strong class="gc-count">'+count+'</strong>'+
     '<p>Sin permiso, vacaciones ni lactancia hasta la víspera de la escuela</p><dl><dt>Días naturales</dt><dd>'+plan.uncovered+'</dd><dt>Jornadas de trabajo</dt><dd>'+plan.jobs+'</dd><dt>Cuidados cubiertos por apoyos</dt><dd>'+plan.supported+'</dd></dl>':'')+
     '<p>'+returns+'</p>'+
     (!cfg.mono&&cfg.weeksB?'<p>Bloque voluntario de P2 · '+format(plan.secondStart)+' – '+format(add(plan.secondEnd,-1))+'</p>':'')+
     (gaps?'<details><summary>Ver días pendientes</summary><p>'+gaps+'</p></details>':'');
   const drafts=Array.from({length:cfg.mono?1:2},(_,i)=>draft(plan,i+1,cfg));
   drafts.forEach(d=>draftBox(box,d));
   const save=document.createElement('button');
   save.type='button';
   save.textContent='Añadir a Mi Panel';
   save.className='gc-save';
   save.setAttribute('aria-label','Añadir a Mi Panel · '+title);
   save.onclick=()=>{
     const state=byId('gc-saved');
     const v={title:title+(region.value?' · '+catalog[region.value].name:''),summary,gaps,
       drafts:[...box.querySelectorAll('textarea')].map((t,i)=>'P'+(i+1)+'\n'+t.value)};
     if(saved()&&!confirm('¿Sustituir el escenario de guardería que tienes en Mi Panel?'))return;
     try{
       localStorage.setItem(key,JSON.stringify(v));
       state.innerHTML='Guardado · '+title+'. <a href="/mi-panel/#pb-guarderia-panel">Abrir Mi Panel →</a>';
       state.focus();
     }catch(_){state.textContent='No se ha podido guardar. Puedes copiar el borrador.';}
   };
   box.append(save);
   return box;
 }
 const selected=name=>[...s.querySelectorAll('input[name="'+name+'"]:checked')].map(el=>+el.value);
 function calculate(){
   reset();
   const fail=text=>{field('error').textContent=text;};
   const birth=parse(birthField.value),school=parse(value('school')),mono=kind.value==='mono';
   const max=new Date();max.setFullYear(max.getFullYear()+2);max.setHours(23,59,59);
   if(!birth || birthField.value<'2025-07-31'||birth>max)return fail('Elige un nacimiento desde el 31 de julio de 2025 y hasta dos años en el futuro.');
   if(!field('school').validity.valid|| (school && (school<=birth || school>add(birth,1096))))return fail('Indica el primer día completo después del nacimiento y dentro de los tres primeros años.');
   if(field('first').value||field('last').value)return fail('Pulsa «Añadir días» para aplicar el intervalo o borra las fechas del ajuste.');
   const fields=['pb-parent-a','pb-parent-b','pb-vac','pb-lac'].map(byId);
   if(fields.some(el=>!el.value||!el.checkValidity()))return fail('Revisa los números de semanas y jornadas. Usa valores enteros dentro de los límites.');
   const [weeksA,weeksB,vacation,lactation]=fields.map(el=>+el.value);
   const care=selected('care'),work=selected('work');
   if(!care.length||!work.length)return fail('Selecciona al menos un día de trabajo y uno de cuidados.');
   const automatic=region.value && field('official').checked;
   if(automatic && region.value==='canarias'&&!value('area'))return fail('Elige la isla para incluir su festivo.');
   const holidays=automatic?regionalDays(catalog,region.value,value('area')):new Set();
   const support=new Set();
   for(const {start,end,mode} of adjustments){
     for(let day=start;day<=end;day=add(day,1)){
       if(mode==='support')support.add(iso(day));
       else if(mode==='holiday')holidays.add(iso(day));
       else holidays.delete(iso(day));
     }
   }
   const nursery=school||add(birth,42);
   const cfg={birth,nursery,school,mono,weeksA,weeksB,vacation,lactation,care,work,holidays,support,
     secondStart:mono?null:parse(value('start'))};
   const results=familyScenarios(cfg);
   const plans=results.filter(Boolean);
   const special=wizard.querySelector('fieldset input:checked');
   const warn=[];
   if(special)warn.push('Hay circunstancias especiales. Confirma la duración y la forma de disfrute con la Seguridad Social. Mostramos solo el caso general.');
   if(!plans[1]&&!mono)warn.push('El bloque por turnos de P2 debe empezar tras las seis semanas obligatorias y terminar antes del primer cumpleaños. Corrige el inicio para comparar.');
   if(!school)warn.push('Introduce el primer día completo para calcular cuántos días quedan por cubrir.');
   if([nursery,...plans.flatMap(p=>[p.firstReturn,p.secondReturn])].some(d=>d.getUTCFullYear()>2027))
     warn.push('A partir de 2028 añade los festivos manualmente. El calendario automático termina en diciembre de 2027.');
   if(birth>new Date())warn.push('Nacimiento previsto. Revisa las fechas cuando nazca el bebé.');
   if(automatic && school){
     const discount=[...holidays].filter(d=>d>=birthField.value&&d<value('school')).sort();
     warn.push('Festivos considerados antes del inicio · '+(discount.map(x=>format(parse(x))).join(', ')||'ninguno')+'.');
   }
   const comparison=plans.map((r,i)=>'<div><strong>'+r.missing.length+'</strong><span>'+(mono?'Un progenitor':names[i])+'</span></div>').join('');
   out.innerHTML='<h2>'+(school?'Días sin cubrir':'Tu vuelta al trabajo')+'</h2>'+
     (school?'<div class="gc-summary">'+comparison+'</div>':'')+warn.map(w=>'<p class="gc-note">'+w+'</p>').join('')+
     '<p>Último día obligatorio · '+format(add(birth,41))+'. Semanas voluntarias del primer año sin colocar · P1: '+((mono?22:11)-weeksA)+(mono?'':', P2: '+(11-weeksB))+'.</p>'+
     (school?'<p>La escuela empieza el <strong>'+format(school)+'</strong>. Ese día queda fuera. Los apoyos se descuentan solo en días de cuidado pendientes. Los solapamientos cuentan una vez.</p>':'')+
     '<p class="gc-note">Elige un escenario para guardar su resumen, fechas pendientes y borradores actuales solo en este navegador. Revisa los textos antes de compartirlos. No incluyas datos sensibles. No enviamos nada a la empresa.</p>';
   const cards=document.createElement('div');
   cards.className='gc-pair';
   plans.forEach((plan,i)=>cards.append(showPlan(plan,i,cfg)));
   out.append(cards);
   out.insertAdjacentHTML('beforeend','<p role="status" id="gc-saved" tabindex="-1"></p>');
   if(school)out.append(calendar(plans));
   out.focus();
   out.scrollIntoView({block:'start'});
 }
 byId('pb-calc-family').onclick=calculate;
})();
