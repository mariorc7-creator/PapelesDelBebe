(() => {
  'use strict';
  // Únicamente comunidad autónoma: no se guardan fechas ni información familiar.
  const KEY='papelesbebe_comunidad_v1';
  const panel=document.getElementById('pb-territory-panel');
  const simulator=document.getElementById('comunidad');
  const input=panel||simulator;
  if(!input)return;
  const options=Array.from(input.options).map(x=>x.value).filter(Boolean);
  const valid=x=>options.includes(x);
  function read(){
    try{const x=localStorage.getItem(KEY);return valid(x)?x:''}catch(_){return ''}
  }
  function save(value){
    try{if(valid(value))localStorage.setItem(KEY,value);else localStorage.removeItem(KEY)}catch(_){}
  }
  if (simulator && window.PBPlan) {
    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'pb-wizard-back';
    const note = document.createElement('p');
    note.setAttribute('role','status');
    simulator.after(apply, note);
    function refresh() {
      const current = PBPlan.regionName(PBPlan.getRegion());
      apply.hidden = !simulator.value || simulator.value === current;
      apply.textContent = 'Guardar ' + simulator.value + ' en Mi Panel';
      note.textContent = apply.hidden ? (current ? 'Comunidad de tu plan · ' + current : '') :
        'Puedes explorar sin cambiar tu plan.' + (current ? ' Comunidad guardada · ' + current : '');
    }
    simulator.addEventListener('change', refresh);
    apply.onclick = () => {
      if (PBPlan.setRegion(simulator.value)) refresh();
      else note.textContent = 'No se ha podido guardar la comunidad.';
    };
    const restore = () => {
      const name = PBPlan.regionName(PBPlan.getRegion());
      simulator.value = valid(name) ? name : '';
      refresh();
    };
    if (!simulator.value) restore(); else refresh();
    // La comunidad elegida aquí solo se usa en la simulación; no edita Mi panel.
    window.addEventListener('storage', e => {
      if (!e.key || e.key === PBPlan.regionKey || e.key === PBPlan.answersKey) restore();
    });
    window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
    return;
  }
  const stored=read();
  if(stored && !input.value)input.value=stored;
  input.addEventListener('change',()=>{
    // Guardar solo una elección explícita del usuario.
    save(input.value);
  });
  // Un envío de simulación siempre refleja lo realmente seleccionado.
  if(simulator){
    const form=document.getElementById('simuladorForm');
    if(form)form.addEventListener('submit',()=>{
      if(valid(simulator.value))save(simulator.value);
    });
  }
  window.addEventListener('storage',event=>{
    if(event.key===KEY){const selected=read();input.value=selected;}
  });
})();