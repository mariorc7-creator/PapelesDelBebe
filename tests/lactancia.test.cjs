const test = require('node:test');
const assert = require('node:assert/strict');
const estimate = require('../herramientas/lactancia.js');
const run = changes => estimate({birth:'2026-01-01', start:'2026-06-11',
  weekdays:[1,2,3,4,5], babies:1, minutes:480, ...changes});

test('80 días, sin festivos, vuelta tras diez jornadas', () => {
  const r = run();
  assert.deepEqual([r.span,r.days,r.hours,r.full,r.rest,r.back], [112,80,80,10,0,Date.parse('2026-06-25')]);
});
test('fin de mes, año nuevo y año bisiesto', () => {
  for (const [year, last] of [[2026,28],[2027,29]]) {
    const r = run({birth:year+'-05-31',start:year+'-12-30'});
    assert.equal(r.limit, Date.parse((year+1)+'-02-'+last));
  }
});
test('límite excluido', () => {
  for (const start of ['2026-10-01','2026-10-02']) assert.equal(run({start}).hours,0);
  assert.equal(run({start:'2026-09-30'}).hours,1);
});
test('vacaciones, fin de semana y festivo solapado', () => {
  const r = run({exclusions:[['2026-06-11'],['2026-06-11','2026-06-15'],['2026-06-16']]});
  assert.deepEqual([r.days,r.full,r.rest,r.back],[76,9,240,undefined]);
});
test('parcial, minutos, variable, manual y parto múltiple', () => {
  assert.equal(run({minutes:240}).full,20);
  assert.equal(run({minutes:450}).rest,300);
  assert.equal(run({manual:80}).back,undefined);
  assert.equal(run({minutes:null}).full,undefined);
  assert.equal(run({babies:2}).hours,160);
});
test('entradas inválidas', () => {
  for (const data of [{birth:'2026-02-29'},{start:'2025-12-31'},{minutes:0},{weekdays:[]},
    {manual:113},{manual:1.2},{exclusions:[['2026-06-13','2026-06-12']]},{babies:0}])
    assert.throws(()=>run(data));
});
