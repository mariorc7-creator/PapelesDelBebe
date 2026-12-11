const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

const window = {};
vm.runInNewContext(fs.readFileSync(require.resolve('../mi-panel/orientacion.js'), 'utf8'), {window});
const panel = window.PBGuidance;
const steps = ['registro','seguridad-social','tarjeta-sanitaria','padron','prestacion','deduccion','ayudas'].map(key => ({key}));
const nextKey = (state, profile = {}) => panel.recommend(steps,state,profile).next?.key;

test('Las marcas antiguas indican revisión y nunca se convierten en aprobaciones', () => {
  const state = {registro:true};
  assert.equal(panel.status(state,'registro'), 'revisado');
  assert.equal(panel.status(state,'padron'), 'pendiente');
  assert.equal(nextKey(state), 'seguridad-social');
  for (const [value, reviewed] of Object.entries({
    pendiente:false, tramite:false, espera:false, revisado:true, finalizado:true, 'no-aplica':true
  })) {
    const changed = panel.change(state,'registro',value);
    assert.equal(panel.status(changed,'registro'),value);
    assert.equal(changed.registro,reviewed);
  }
  assert.equal(state.registro,true);
});

test('El día de nacimiento y los cambios de hora se calculan por fechas locales', () => {
  const profile = {fechaNacimiento:'2026-03-28'};
  assert.equal(panel.summary(profile,new Date(2026,2,28,23,59)),'Nacimiento hoy');
  assert.equal(panel.summary(profile,new Date(2026,2,29,0,1)),'Nacimiento ayer');
  assert.match(panel.summary(profile,new Date(2026,2,30,0,1)), /2 días/);
  assert.match(panel.summary({fechaNacimiento:'2026-10-24'},new Date(2026,9,26,23,55)), /2 días/);
});

test('La familia puede adelantar el permiso o las ayudas sin saltarse la cobertura sanitaria', () => {
  const profile = {situacionLaboral:'autonomo',nacimientoMultiple:true};
  const state = {registro:true, 'seguridad-social':true};
  assert.equal(nextKey(state,profile),'tarjeta-sanitaria');
  assert.equal(nextKey(panel.change(state,'seguridad-social','espera'),profile),'prestacion');
  state['tarjeta-sanitaria'] = true;
  assert.equal(nextKey(state),'padron');
  assert.equal(nextKey(state,profile),'prestacion');
  assert.equal(nextKey(state,{discapacidadProgenitor:true}),'ayudas');
  assert.equal(nextKey({...state,prestacion:true},{monoparental:true}),'ayudas');
});

test('El panel solo se cierra cuando los siete pasos están revisados', () => {
  const options = ['pendiente','espera','finalizado'];
  for (let i=0; i < options.length ** steps.length; i++) {
    let n=i, state={};
    for (const {key} of steps) {
      state = panel.change(state,key,options[n % options.length]);
      n = Math.floor(n/options.length);
    }
    const next = nextKey(state);
    if (steps.every(step => state[step.key])) assert.equal(next,undefined);
    else assert.equal(state[next],false);
    if (panel.status(state,'seguridad-social') === 'espera' &&
        panel.status(state,'tarjeta-sanitaria') === 'pendiente') assert.notEqual(next,'tarjeta-sanitaria');
  }
});
