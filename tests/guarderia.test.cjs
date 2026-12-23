const test = require('node:test');
const assert = require('node:assert/strict');
const estimate = require('../herramientas/guarderia.js');
const confirmed = { center: true, eligibility: true, capi: true };
for (const [months, net, expected] of [
  [0, 900, 0], [1, 200, 83.33], [6, 750, 500], [6, 250, 250],
  [12, 1500, 1000], [12, 0, 0], [2, 200, 166.67]
]) {
  test(months + ' meses, neto ' + net, () => {
    assert.equal(estimate({ ...confirmed, months, net }).amount, expected);
  });
}
test('El mes parcial solo suma gasto. Subvención y especie exenta ya descontadas', () => {
  const net = 600 + 50 - 300 - 100;
  assert.deepEqual(estimate({ ...confirmed, months: 6, net }), { limit: 500, amount: 250 });
});
for (const invalid of [{ months: -1 }, { months: 13 }, { months: 1.5 },
  { net: -1 }, { net: NaN }, { capi: false }, { center: false }, { eligibility: false }]) {
  test('Revisar ' + JSON.stringify(invalid), () => {
    assert.throws(() => estimate({ ...confirmed, months: 6, net: 900, ...invalid }));
  });
}
