const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../plan-familiar.js'),'utf8'),
    {window, localStorage:storage, sessionStorage:storage});
  return {plan:window.PBPlan, values};
}

test('El cuestionario anterior conserva previsiones, resultados y otros campos', () => {
  const {plan, values} = setup();
  values.set(plan.answersKey, JSON.stringify({comunidad:'Galicia', anterior:1, nacimientoMultiple:true}));
  assert.ok(plan.updateFamily({familia:'numerosa', fechaPrevista:'2024-02-29'}, 'Permit','Resumen'));
  plan.saveAnswers({...plan.answers(), situacionLaboral:'autonomo'});
  assert.equal(plan.answers().fechaNacimiento,'');
  assert.equal(plan.family().fechaPrevista,'2024-02-29');
  assert.equal(plan.family().familia,'numerosa');
  assert.equal(plan.results().Permit,'Resumen');
  assert.equal(plan.answers().nacimientoMultiple,true);
  assert.equal(JSON.parse(values.get(plan.answersKey)).anterior,1);
  plan.updateFamily({fechaNacimiento:'2024-03-01'});
  assert.equal(plan.family().fechaPrevista,'');
  assert.equal(plan.family().fechaNacimiento,'2024-03-01');
});

test('El borrado del panel limpia el perfil y mantiene opciones ajenas al plan', () => {
  const {plan, values} = setup();
  const key = 'papelesbebe_workspace_v1';
  const path = '/herramientas/calculadora-permiso-nacimiento/';
  values.set(key,JSON.stringify({tools:{[path]:{fields:{fecha:'2025-01-01',objetivo:'volver'}}}}));
  plan.updateFamily({fechaPrevista:'2025-02-29'},'Aid','Lista');
  assert.equal(plan.family().fechaPrevista,'');
  assert.ok(plan.clear({includeDocuments:true}));
  assert.deepEqual(JSON.parse(values.get(key)).tools[path].fields,{objetivo:'volver'});
  assert.equal(plan.hasAnswers(),false);
  assert.equal(plan.results().Aid,undefined);
});

test('No se anuncia un guardado si se ha bloqueado el almacenamiento', () => {
  const {plan, values} = setup();
  values.set = () => { throw Error('quota'); };
  assert.equal(plan.updateFamily({familia:'general'}),false);
});
