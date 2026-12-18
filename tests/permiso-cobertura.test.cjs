const test = require('node:test');
const assert = require('node:assert/strict');
const {parse, add, confirmedDays, familyScenarios} = require('../herramientas/calculadora-permiso-nacimiento/planificador-familiar.js');

const birth = parse('2026-12-01');
const plan = overrides => familyScenarios({
  birth, nursery: add(birth, 56), mono: false, weeksA: 1, weeksB: 1,
  vacation: 0, lactation: 0, ...overrides
});

test('alternar cubre hasta la víspera de guardería; juntos queda una semana sin cubrir', () => {
  const [together, staggered] = plan();
  assert.equal(together.uncovered, 7);
  assert.deepEqual(together.periods.at(-1), {start: add(birth, 49), end: add(birth, 56), people: 0});
  assert.equal(staggered.uncovered, 0);
  assert.deepEqual(staggered.periods.map(p => p.people), [3, 1, 2]);
});

test('un inicio ajustado del segundo bloque muestra el hueco real', () => {
  const [, staggered] = plan({nursery: add(birth, 63), secondStart: add(birth, 56)});
  assert.equal(staggered.uncovered, 7);
  assert.deepEqual(staggered.periods.find(p => p.people === 0), {start: add(birth, 49), end: add(birth, 56), people: 0});
});

test('la coincidencia cuenta una sola vez cuando la guardería empieza durante el permiso', () => {
  for (const result of plan({nursery: add(birth, 14)})) {
    assert.equal(result.uncovered, 0);
    assert.deepEqual(result.periods, [{start: birth, end: add(birth, 14), people: 3}]);
  }
});

test('una familia monoparental tiene un solo calendario', () => {
  const results = plan({mono: true});
  assert.equal(results.length, 1);
  assert.deepEqual(results[0].periods.map(p => p.people), [1, 0]);
  assert.equal(results[0].uncovered, 7);
});

test('el segundo bloque voluntario debe caber dentro del primer año', () => {
  const [together, staggered] = plan({secondStart: parse('2026-11-30')});
  assert.equal(together.uncovered, 7);
  assert.equal(staggered, null);
  assert.equal(plan({secondStart: parse('2027-11-28')})[1], null);
});

test('#184: cuatro días laborables dejan la vuelta en lunes 18/01/2027', () => {
  const {returnDate} = confirmedDays(add(birth, 42), 4, 0);
  assert.deepEqual(returnDate, parse('2027-01-18'));
  assert.equal(returnDate.getUTCDay(), 1);
});


const {regionalDays}=require('../herramientas/calculadora-permiso-nacimiento/planificador-familiar.js');
const catalog=require('../scripts/fiestas-laborales.json');
const example=overrides=>plan({birth:parse('2027-07-05'),nursery:parse('2027-09-06'),weeksA:0,weeksB:0,...overrides});
test('16 agosto–5 septiembre 2027: 21 naturales, 15 jornadas, 10 sin apoyo',()=>{
 const [a]=example({});
 assert.deepEqual([a.uncovered,a.jobs,a.missing.length],[21,15,15]);
 assert.equal(a.missing.at(-1),'2027-09-03');
 const support=new Set([16,17,18,19,20].map(d=>'2027-08-'+d));
 const [b]=example({support});
 assert.deepEqual([b.jobs,b.supported,b.missing.length],[15,5,10]);
});
test('todos los territorios y excepciones de Arán y Tenerife',()=>{
 assert.equal(Object.keys(catalog).length,19);
 for(const id of Object.keys(catalog)){
  const days=regionalDays(catalog,id,'Tenerife');
  assert.equal(days.size,id==='cataluna'||id==='comunidad-valenciana'?37:36,id);
  for(const date of days)assert.ok(parse(date),date);
  assert.equal(example({holidays:days})[0].missing.length,days.has('2027-08-16')?14:15);
 }
 assert.ok(regionalDays(catalog,'canarias','Tenerife').has('2027-02-02'));
 assert.ok(!regionalDays(catalog,'cataluna','Arán').has('2027-03-29'));
 assert.ok(regionalDays(catalog,'cataluna','Arán').has('2027-06-17'));
});
test('el apoyo repetido o en festivo no se descuenta dos veces',()=>{
 const [a]=example({holidays:new Set(['2027-08-16']),support:new Set(['2027-08-16','2027-08-17','2027-08-17','2027-09-06'])});
 assert.deepEqual([a.jobs,a.supported,a.missing.length],[14,1,13]);
});
test('turnos de fin de semana, solapamiento y ausencia de huecos',()=>{
 const [a,b]=example({weeksA:2,weeksB:1,work:[0,6],care:[0,6]});
 assert.deepEqual([a.jobs,a.missing.length,b.missing.length],[2,2,0]);
 assert.equal(example({mono:true,weeksA:3,weeksB:0})[0].missing.length,0);
});
test('un festivo no consume vacaciones',()=>{
 assert.deepEqual(confirmedDays(parse('2027-08-16'),5,0,[1,2,3,4,5],new Set(['2027-08-16'])).returnDate,parse('2027-08-24'));
});
test('POST sin fechas en enlaces y aviso especial',()=>{
 let html;
 require('../api/calcular-permiso.js')({method:'POST',body:'fecha=2026-12-01&tipo=mono&objetivo=volver&hospitalizacion=1'},{setHeader(){},status(){return this},send(v){html=v}});
 assert.match(html,/Confirma la duración y la forma de disfrute/);
 assert.doesNotMatch(html,/href="[^"]*fecha=|Primer día orientativo tras disfrutar seguidas/);
 assert.match(html,/#pb-familia-plan/);
});
