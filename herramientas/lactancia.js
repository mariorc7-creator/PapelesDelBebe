'use strict';

function estimate({ birth, start, weekdays, exclusions = [], manual, minutes, babies }) {
  const day = 86400000;
  function date(value) {
    const time = Date.parse(value + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value)
      throw Error('Revisa las fechas.');
    return time;
  }
  const born = new Date(date(birth));
  const first = date(start);
  if (first < born.getTime()) throw Error('La reincorporación debe ser igual o posterior al nacimiento.');
  const month = born.getUTCMonth() + 9;
  const year = born.getUTCFullYear();
  const limit = Math.min(Date.UTC(year, month, born.getUTCDate()), Date.UTC(year, month + 1, 0));
  const span = Math.max(0, (limit - first) / day);
  if (!Number.isInteger(babies) || babies < 1 || babies > 20 ||
      (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)))
    throw Error('Revisa la jornada y el número de lactantes.');
  if (!span) return { limit, span, days: 0, hours: 0 };

  const work = [];
  if (manual == null) {
    if (!weekdays.length) throw Error('Marca al menos un día de trabajo.');
    const ranges = exclusions.map(([from, to]) => {
      const a = date(from), b = date(to || from);
      if (b < a || a < first || b >= limit) throw Error('Revisa las exclusiones. Deben estar ordenadas dentro del periodo de cálculo.');
      return [a, b];
    });
    for (let t = first; t < limit; t += day) {
      if (weekdays.includes(new Date(t).getUTCDay()) && !ranges.some(([a,b]) => a <= t && t <= b))
        work.push(t);
    }
  } else if (!Number.isInteger(manual) || manual < 0 || manual > span) {
    throw Error('Introduce un número entero de días efectivos entre 0 y ' + span + '.');
  }
  const days = manual ?? work.length;
  const hours = days * babies;
  const result = { limit, span, days, hours };
  if (minutes === null) return result;
  const full = Math.floor(hours * 60 / minutes);
  const rest = hours * 60 % minutes;
  return { ...result, full, rest, back: full && !rest ? work[full] : undefined };
}

if (typeof module !== 'undefined') module.exports = estimate;
else {
  const get = id => document.getElementById(id);
  const panel = get('calculo');
  const output = get('lc-result');
  const format = time => new Date(time).toLocaleDateString('es-ES', {timeZone:'UTC'});
  const embedded = window.self !== window.top && location.hash === '#insertar-lactancia';
  if (embedded) {
    document.body.classList.add('lc-frame');
    document.body.prepend(panel);
  }
  function update() {
    get('lc-week').hidden = get('lc-mode').value === 'manual';
    get('lc-count').hidden = !get('lc-week').hidden;
    get('lc-fixed').hidden = get('lc-type').value === 'variable';
    output.textContent = '';
  }
  panel.addEventListener('input', update);
  get('lc-add').onclick = () => {
    const row = get('lc-range').content.firstElementChild.cloneNode(true);
    row.querySelector('button').onclick = () => {
      row.remove();
      update();
      get('lc-add').focus();
    };
    get('lc-ranges').append(row);
    row.querySelector('input').focus();
  };
  get('lc-run').onclick = () => {
    try {
      for (const field of panel.querySelectorAll('input')) {
        if (!field.closest('[hidden]') && !field.reportValidity()) return;
      }
      const babies = get('lc-babies').valueAsNumber;
      const minutes = get('lc-fixed').hidden ? null :
        get('lc-hours').valueAsNumber * 60 + get('lc-min').valueAsNumber;
      const r = estimate({
        birth: get('lc-birth').value, start: get('lc-start').value, babies, minutes,
        manual: get('lc-week').hidden ? get('lc-days').valueAsNumber : null,
        weekdays: [...panel.querySelectorAll('input:checked')].map(el => Number(el.value)),
        exclusions: [...get('lc-ranges').children].map(row => [...row.querySelectorAll('input')].map(el => el.value))
      });
      const lines = ['Nueve meses el ' + format(r.limit) + ' (día excluido).'];
      if (!r.span) lines.push('No quedan días antes del límite. 0 h de referencia.');
      else {
        lines.push(r.span + ' días naturales · ' + r.days + ' días de trabajo × ' + babies + ' h = ' + r.hours + ' h de referencia.');
        if (minutes === null) lines.push('Horario variable. Contrasta cada turno con RR. HH. para convertir las horas en jornadas.');
        else {
          lines.push('Jornadas completas estimadas: ' + r.full + '. Resto: ' + Math.floor(r.rest / 60) + ' h ' + r.rest % 60 + ' min.');
          lines.push(r.back ? 'Regreso estimado: ' + format(r.back) + ', si acumulas desde el primer día laborable previsto.' :
            'Sin fecha de regreso fiable. Confirma el calendario y el tratamiento del resto con RR. HH.');
        }
      }
      output.textContent = lines.join('\n');
    } catch (error) {
      output.textContent = error.message;
    }
    output.focus();
  };
  for (const button of document.querySelectorAll('[data-lc-copy]')) {
    button.hidden = false;
    button.onclick = async () => {
      const field = get(button.dataset.lcCopy);
      try {
        await navigator.clipboard.writeText(field.value);
        button.nextElementSibling.textContent = 'Copiado';
      } catch {
        field.select();
        button.nextElementSibling.textContent = 'Copia el texto seleccionado.';
      }
    };
  }
  update();
  get('lc-fields').hidden = false;
}
