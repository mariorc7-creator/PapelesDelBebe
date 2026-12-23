'use strict';

// Un hijo, un único beneficiario. El gasto llega ya neto, en euros.
function estimateCustody({ months, net, center, eligibility, capi }) {
  if (!center || !eligibility || !capi)
    throw Error('Confirma primero los requisitos con la AEAT y la autorización con el centro.');
  if (!Number.isInteger(months) || months < 0 || months > 12)
    throw Error('Indica entre 0 y 12 meses completos.');
  if (!Number.isFinite(net) || net < 0)
    throw Error('Revisa el gasto neto anual.');
  const limit = Math.round(100000 * months / 12) / 100;
  return { limit, amount: Math.min(limit, net) };
}

if (typeof module !== 'undefined') module.exports = estimateCustody;

if (typeof document !== 'undefined') {
  const form = document.querySelector('#custodia');
  const result = form.querySelector('[role=status]');
  const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
  form.addEventListener('input', () => { result.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = form.elements;
    try {
      const { limit, amount } = estimateCustody({
        months: fields.months.valueAsNumber,
        net: fields.net.valueAsNumber,
        center: fields.center.checked,
        eligibility: fields.eligibility.checked,
        capi: fields.capi.checked
      });
      result.textContent = 'Incremento orientativo: ' + euros.format(amount) +
        '. Tope por meses: ' + euros.format(limit) + '. Verifícalo en la Renta.';
    } catch (error) {
      result.textContent = error.message;
    }
  });
  form.hidden = false;
}
