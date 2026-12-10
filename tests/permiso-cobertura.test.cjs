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

test('el resultado de reincorporación abre el planificador con los datos del formulario', () => {
  const handler = require('../api/calcular-permiso.js');
  const render = query => {
    let html;
    handler({query}, {setHeader(){}, status(){return this;}, send(value){html = value;}});
    return html;
  };
  const query = {fecha: '2026-12-01', tipo: 'mono', objetivo: 'volver'};
  assert.match(render(query), /\?tipo=mono&amp;fecha=2026-12-01&amp;plan=1#pb-familia-plan/);
  const special = render({...query, hospitalizacion: '1'});
  assert.match(special, /&amp;hospitalizacion=1&amp;plan=1#pb-familia-plan/);
  assert.match(special, /Confirma la duración y la forma de disfrute/);
  assert.doesNotMatch(special, /Primer día orientativo tras disfrutar seguidas/);
});
