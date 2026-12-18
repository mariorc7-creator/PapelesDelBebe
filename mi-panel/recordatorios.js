// Mis fechas y las guías usan el mismo estado. Una fecha nunca cambia el progreso.
window.PBRecordatorios = (() => {
  const title = 'Revisar trámite familiar';
  const notice = 'Fecha personal. Consulta los plazos en la sede oficial.';
  // Identificadores estables para que el archivo tampoco nombre el trámite en el UID.
  const eventIds = {registro:1, 'seguridad-social':2, 'tarjeta-sanitaria':3, padron:4, prestacion:5, deduccion:6, ayudas:7};
  const pad = number => String(number).padStart(2, '0');
  const today = () => {
    const now = new Date();
    return [now.getFullYear(), pad(now.getMonth()+1), pad(now.getDate())].join('-');
  };
  const dateOf = value => new Date(value + 'T00:00:00Z');
  function valid(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        value < '0001-01-01' || value > '9999-12-30') return false;
    const date = dateOf(value);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
  }
  const format = (value, options = {day:'numeric', month:'long', year:'numeric'}) =>
    dateOf(value).toLocaleDateString('es-ES', {...options, timeZone:'UTC'});
  const nextDay = value => new Date(dateOf(value).getTime()+86400000).toISOString().slice(0,10);
  const stored = (state, key) => valid(state.fechas?.[key]) ? state.fechas[key] : '';
  const closed = (state, key) => ['finalizado','no-aplica'].includes(PBGuidance.status(state, key));

  function read() {
    const state = JSON.parse(localStorage.getItem(PBPlan.progressKey) || '{}');
    if (!state || typeof state !== 'object' || Array.isArray(state)) throw Error('Plan inválido');
    return state;
  }
  function current(key) {
    try { return stored(read(), key); } catch { return ''; }
  }
  function change(key, value, previous) {
    // Conservar los cambios de otras pestañas, incluidos los de trámites distintos.
    try {
      const state = read();
      if (stored(state, key) !== previous) return 'changed';
      if (value && closed(state, key)) return 'closed';
      state.fechas = {...state.fechas};
      if (value) state.fechas[key] = value;
      else delete state.fechas[key];
      if (!Object.keys(state.fechas).length) delete state.fechas;
      if (Object.keys(state).length) localStorage.setItem(PBPlan.progressKey, JSON.stringify(state));
      else localStorage.removeItem(PBPlan.progressKey);
      window.dispatchEvent(new CustomEvent('papelesbebe:progress', {detail:state}));
      return 'ok';
    } catch { return 'blocked'; }
  }

  // Los eventos son días civiles completos. El final exclusivo evita desfases
  // al importarlos en otra zona horaria o durante un cambio de hora.
  const compact = value => value.replaceAll('-', '');
  function download(key, value) {
    const lines = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Papeles del Bebe//Mi Panel//ES',
      'CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:pb-'+(Number.isInteger(key) ? key : eventIds[key])+'-'+compact(value)+'@papelesdelbebe.es',
      'DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),
      'DTSTART;VALUE=DATE:'+compact(value),'DTEND;VALUE=DATE:'+compact(nextDay(value)),
      'SUMMARY:'+title,'DESCRIPTION:'+notice,'URL:https://www.papelesdelbebe.es/mi-panel/',
      'END:VEVENT','END:VCALENDAR',''
    ];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], {type:'text/calendar;charset=utf-8'}));
    link.download = 'recordatorio-'+value+'.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  function button(label, type = 'button') {
    const b = document.createElement('button');
    b.type = type;
    b.textContent = label;
    return b;
  }
  function calendars(key, value) {
    const box = document.createElement('div');
    box.className = 'pbr-exports';
    const caption = document.createElement('p');
    caption.textContent = 'Tu calendario mostrará «'+title+'» como evento de día completo.';
    const google = button('Abrir en Google Calendar');
    // La fecha solo sale del dispositivo cuando la familia elige Google.
    google.addEventListener('click', () => {
      const params = new URLSearchParams({
        action:'TEMPLATE', text:title, dates:compact(value)+'/'+compact(nextDay(value)),
        details:notice+'\nhttps://www.papelesdelbebe.es/mi-panel/'
      });
      window.open('https://calendar.google.com/calendar/render?'+params,'_blank','noopener,noreferrer');
    });
    const file = button('Descargar .ics');
    file.addEventListener('click', () => download(key, value));
    const help = document.createElement('p');
    help.textContent = 'Guarda el evento en Google o importa el archivo en Apple Calendar, Outlook u otro calendario. Activa los avisos y modifica el evento allí.';
    box.append(caption, google, file, help);
    return box;
  }

  // El mismo editor funciona en la guía y en el diálogo del panel.
  function editor(step, onSaved) {
    const {key, name} = step;
    let previous = current(key);
    const form = document.createElement('form');
    form.className = 'pbr-editor';
    form.noValidate = true;
    const label = document.createElement('label');
    label.textContent = 'Fecha del recordatorio';
    const input = document.createElement('input');
    input.type = 'date';
    input.required = true;
    input.min = today();
    input.max = '9999-12-30';
    input.value = previous;
    label.append(input);
    const info = document.createElement('p');
    info.textContent = 'Tú eliges la fecha. Guardarla aquí no envía avisos ni fija un plazo oficial.';
    const save = button('Guardar fecha', 'submit');
    save.className = 'pbr-primary';
    const remove = button('Quitar fecha');
    remove.className = 'pbr-remove';
    remove.hidden = !previous;
    const feedback = document.createElement('div');
    feedback.setAttribute('role','status');
    feedback.className = 'pbr-feedback';
    const extra = document.createElement('div');
    form.append(label, info, save, remove, feedback, extra);

    function showExports() {
      extra.replaceChildren();
      if (!onSaved && valid(input.value) && input.value >= today()) {
        extra.append(calendars(key, input.value));
      }
    }
    function fallback(value) {
      feedback.textContent = 'Este navegador no ha guardado el cambio. Puedes copiar el recordatorio antes de salir.';
      const text = document.createElement('textarea');
      text.readOnly = true;
      text.setAttribute('aria-label','Texto del recordatorio');
      text.value = name+' · '+format(value)+' · '+notice;
      const copy = button('Copiar recordatorio');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text.value);
          copy.textContent = 'Copiado';
        } catch {
          text.focus();
          text.select();
          feedback.textContent = 'Texto seleccionado. Usa la opción Copiar de tu dispositivo.';
        }
      });
      extra.replaceChildren(text, copy, calendars(key, value));
    }
    function write(value) {
      const result = change(key, value, previous);
      if (result === 'changed') {
        refresh();
        feedback.textContent = 'La fecha cambió en otra pestaña. Revisa la fecha actual antes de guardarla.';
        return;
      }
      if (result === 'closed') {
        feedback.textContent = 'Este trámite está finalizado o no te corresponde. Revisa su estado en Mi Panel.';
        return;
      }
      if (result === 'blocked') {
        if (value) fallback(value);
        else feedback.textContent = 'El navegador no ha permitido quitar la fecha.';
        return;
      }
      const changedDate = previous && value && previous !== value;
      previous = input.value = value;
      remove.hidden = !value;
      showExports();
      const message = value ? 'Fecha guardada en Mi Panel.' : 'Fecha eliminada de Mi Panel.';
      feedback.textContent = message + (changedDate ? ' Si ya la añadiste a tu calendario, cámbiala también allí.' : '');
      if (onSaved) onSaved(feedback.textContent);
    }
    function refresh() {
      previous = input.value = current(key);
      remove.hidden = !previous;
      input.min = today();
      feedback.textContent = '';
      showExports();
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!valid(input.value) || input.value < today()) {
        feedback.textContent = 'Elige una fecha válida de hoy en adelante.';
        input.focus();
        return;
      }
      write(input.value);
    });
    remove.addEventListener('click', () => {
      if (confirm('¿Quitar este recordatorio de Mi Panel? Si lo añadiste a tu calendario, tendrás que quitarlo también allí.')) write('');
    });
    input.addEventListener('input', () => {
      feedback.textContent = '';
      showExports();
    });
    if (!onSaved) {
      window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
      window.addEventListener('storage', event => {
        if ((event.key === PBPlan.progressKey || event.key === null) && current(key) !== previous) refresh();
      });
    }
    showExports();
    return form;
  }
  return {today, valid, nextDay, format, stored, closed, button, calendars, editor};
})();
