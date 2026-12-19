// Las recomendaciones son orientativas. Solo una acción de la familia cambia un estado.
window.PBGuidance = (() => {
  const steps = [
    {key:'registro',name:'Inscripción del nacimiento',desc:'Comprueba que el nacimiento está inscrito en el Registro Civil.',href:'/registro-civil-bebe/?ruta=1'},
    {key:'seguridad-social',docs:'ss',name:'Alta del bebé en la Seguridad Social',desc:'Revisa el reconocimiento de asistencia sanitaria del bebé.',href:'/alta-bebe-seguridad-social/?ruta=1'},
    {key:'tarjeta-sanitaria',docs:'sanitaria',name:'Tarjeta sanitaria y pediatra',desc:'Solicita la tarjeta y comprueba la asignación del centro de salud.',href:'/tarjeta-sanitaria-bebe/?ruta=1'},
    {key:'padron',name:'Empadronamiento',desc:'Comprueba si el padrón se ha gestionado o requiere solicitud.',href:'/empadronar-bebe/?ruta=1'},
    {key:'prestacion',name:'Permiso y prestación por nacimiento',desc:'Consulta el permiso y la solicitud de prestación cuando corresponda.',href:'/permiso-nacimiento-cuidado-menor/?ruta=1'},
    {key:'deduccion',name:'Deducciones familiares',desc:'Comprueba si puedes acceder a la deducción por maternidad.',href:'/deduccion-maternidad/?ruta=1'},
    {key:'ayudas',name:'Ayudas por nacimiento',desc:'Revisa las ayudas y prestaciones que podrían encajar.',href:'/ayudas-nacimiento/?ruta=1'}
  ];
  const labels = {
    pendiente: 'Pendiente', tramite: 'En trámite', espera: 'Esperando respuesta',
    revisado: 'Revisado', finalizado: 'Finalizado', 'no-aplica': 'No me corresponde'
  };
  const reviewed = value => ['revisado','finalizado','no-aplica'].includes(value);
  function status(state, key) {
    const value = state.estados?.[key];
    // Las guías y las versiones anteriores guardan solo el indicador de revisión.
    const done = state[key] === true;
    if (typeof value === 'string' && Object.hasOwn(labels, value) && reviewed(value) === done) return value;
    return done ? 'revisado' : 'pendiente';
  }
  function change(state, key, value) {
    const estados = {...state.estados};
    if (value === 'revisado' || value === 'pendiente') delete estados[key];
    else estados[key] = value;
    return {...state, [key]: reviewed(value), estados};
  }

  function ageInDays(birth, today) {
    if (!birth) return null;
    // Diferencia de días civiles, también durante el cambio de hora.
    const midnight = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    return (midnight - Date.parse(birth)) / 86400000;
  }
  function summary(profile, today) {
    const days = ageInDays(profile.fechaNacimiento, today);
    let age = profile.fechaPrevista ? 'Parto previsto · '+profile.fechaPrevista.split('-').reverse().join('/') : '';
    if (days === 0) age = 'Nacimiento hoy';
    else if (days === 1) age = 'Nacimiento ayer';
    else if (days !== null && days < 0) age = 'Nacimiento previsto';
    else if (days !== null && days <= 90) age = 'Hace ' + days + ' días que nació tu bebé';
    else if (days > 90) age = 'Nacimiento en ' + new Date(profile.fechaNacimiento+'T12:00:00')
      .toLocaleDateString('es-ES', {month:'long',year:'numeric'});
    return [profile.comunidad,age].filter(Boolean).join(' · ') || 'Guarda tu progreso en este navegador, sin registrarte.';
  }

  const followUp = {
    registro: ['Comprobar la inscripción', '/registro-civil-bebe/#comprobar-inscripcion'],
    'seguridad-social': ['Consultar beneficiarios', '/alta-bebe-seguridad-social/#consultar-beneficiarios'],
    'tarjeta-sanitaria': ['Consultar mi servicio de salud', '/tarjeta-sanitaria-bebe/#comunidades'],
    padron: ['Comprobar el alta de oficio', '/empadronamiento-bebe-no-aparece-oficio/'],
    prestacion: ['Consultar la prestación', '/como-saber-prestacion-nacimiento-aprobada/'],
    deduccion: ['Consultar el Modelo 140', '/deduccion-maternidad/#consultar-modelo-140'],
    ayudas: ['Localizar el organismo de mi ayuda', '/ayudas-nacimiento/#tipos-ayudas']
  };
  const alternatives = {
    registro: ['Consulta al hospital o al Registro Civil', '/registro-civil-bebe/#comprobar-inscripcion'],
    'seguridad-social': ['Cómo hacerlo sin certificado digital', '/alta-bebe-seguridad-social/#sin-clave'],
    'tarjeta-sanitaria': ['Prepara la visita al centro de salud', '/preparador-tarjeta-sanitaria/'],
    padron: ['Consulta la vía presencial en tu ayuntamiento', '/empadronar-bebe/#solicitud'],
    prestacion: ['Cómo tramitarlo sin certificado digital', '/solicitar-permiso-nacimiento-online/#start-title'],
    deduccion: ['Cómo presentar el Modelo 140 sin Cl@ve', '/deduccion-maternidad/#modelo-140-sin-clave'],
    ayudas: ['Busca la vía de atención de cada convocatoria', '/herramientas/buscador-ayudas/']
  };
  const problems = {
    registro: [
      ['Me falta un documento', '/registro-civil-bebe/#documentos-registro-civil'],
      ['No llega el certificado', '/registro-civil-bebe/#no-llega-certificado'],
      ['Hay un error en los datos', '/registro-civil-bebe/#rectificar-datos']
    ],
    'seguridad-social': [
      ['El bebé no aparece como beneficiario', '/alta-bebe-seguridad-social/#si-no-aparece'],
      ['Me falta documentación', '/alta-bebe-seguridad-social/#documentos'],
      ['Necesito cita en el INSS', '/alta-bebe-seguridad-social/#cita-previa']
    ],
    'tarjeta-sanitaria': [
      ['No consta la cobertura del bebé', '/alta-bebe-seguridad-social/#si-no-aparece'],
      ['No sé qué llevar al centro de salud', '/preparador-tarjeta-sanitaria/'],
      ['Necesito localizar mi servicio de salud', '/tarjeta-sanitaria-bebe/#comunidades']
    ],
    padron: [
      ['El bebé no aparece en el padrón', '/empadronamiento-bebe-no-aparece-oficio/'],
      ['Me falta un documento', '/empadronar-bebe/#documentos'],
      ['Los progenitores viven en domicilios distintos', '/empadronar-bebe/#familia']
    ],
    prestacion: [
      ['Me falta un documento', '/documentacion-prestacion-nacimiento/'],
      ['Hay un problema con mi solicitud', '/solicitar-permiso-nacimiento-online/#issues-title'],
      ['No sé si me corresponde', '/permiso-nacimiento-cuidado-menor/']
    ],
    deduccion: [
      ['No sé si cumplo los requisitos', '/deduccion-maternidad/#requisitos'],
      ['Necesito preparar la solicitud', '/deduccion-maternidad/#solicitud'],
      ['Hay meses que no he cobrado', '/deduccion-maternidad/#meses-no-cobrados']
    ],
    ayudas: [
      ['No sé qué ayudas me corresponden', '/herramientas/buscador-ayudas/'],
      ['Me falta un documento para una ayuda', '/documentos-tramites-bebe/?tramite=ayudas'],
      ['Necesito consultar mi convocatoria', '/comunidades/']
    ]
  };

  function recommend(steps, state, profile) {
    const pending = steps.filter(s => status(state, s.key) === 'pendiente');
    const waiting = steps.filter(s => ['tramite','espera'].includes(status(state, s.key)));
    const inProgress = key => waiting.some(s => s.key === key);
    const order = ['registro','seguridad-social','tarjeta-sanitaria'];
    const family = profile.monoparental || profile.nacimientoMultiple;
    if (family || ['autonomo','asalariado','desempleado'].includes(profile.situacionLaboral)) order.push('prestacion');
    if (family || profile.discapacidadProgenitor) order.push('ayudas');
    order.push('padron','prestacion','deduccion','ayudas');
    const ready = pending.filter(s => {
      if (s.key === 'seguridad-social' && inProgress('registro')) return false;
      if (s.key === 'tarjeta-sanitaria' && (inProgress('seguridad-social') || !state['seguridad-social'])) return false;
      return true;
    });
    const first = order.map(key => ready.find(s => s.key === key)).find(Boolean);
    return {next: first || waiting[0] || pending[0], waiting};
  }

  function suggestions(profile, state, current) {
    const links = [];
    const open = key => status(state, key) === 'pendiente';
    if (open('prestacion')) {
      if (profile.situacionLaboral === 'autonomo') links.push(['Autónomos · Declaración de actividad y permiso', '/autonomos-permiso-nacimiento/']);
      if (profile.situacionLaboral === 'asalariado') links.push(['Comprueba el certificado de empresa', '/documentacion-prestacion-nacimiento/']);
      if (profile.monoparental) links.push(['Permiso en familias monoparentales', '/permiso-nacimiento-familia-monoparental/']);
      if (profile.nacimientoMultiple) links.push(['Ampliación del permiso por parto múltiple', '/permiso-nacimiento-parto-multiple/']);
    }
    if (open('ayudas')) {
      if (profile.nacimientoMultiple) links.push(['Prestación por parto múltiple', '/parto-multiple-prestacion-seguridad-social/']);
      if (profile.monoparental) links.push(['Ayudas para familias monoparentales', '/familias-monoparentales-ayudas/']);
      if (profile.discapacidadProgenitor) links.push(['Requisitos de ayudas por discapacidad de un progenitor', '/ayudas-discapacidad-progenitor-bebe/']);
    }
    if (open('deduccion')) {
      if (profile.situacionLaboral === 'desempleado') links.push(['Deducción por maternidad y desempleo', '/deduccion-maternidad-paro/']);
      if (current === 'deduccion' && profile.situacionLaboral === 'autonomo') links.push(['Deducción para autónomas', '/deduccion-maternidad-autonomas/']);
    }
    return links;
  }

  function describe(step, profile, value, today) {
    if (value === 'espera' || value === 'tramite') {
      return 'Si ya lo presentaste, guarda el justificante y consulta el expediente o las notificaciones antes de volver a solicitarlo.';
    }
    if (value === 'no-aplica') return 'Has indicado que este paso no te corresponde. Puedes cambiarlo si cambia tu situación.';
    if (value === 'finalizado') return 'Lo has marcado como finalizado. Conserva el justificante o la resolución del organismo.';
    if (value === 'revisado') return 'Ya lo revisaste. Si has presentado una solicitud, puedes marcarla como «Esperando respuesta».';
    switch (step.key) {
      case 'registro': {
        if (profile.fechaPrevista) return 'Prepara los documentos para la inscripción. Cuando nazca el bebé, confirma la fecha en Datos de mi familia y pregunta al hospital si ha comunicado el nacimiento.';
        const age = ageInDays(profile.fechaNacimiento, today);
        if (age !== null && age < 3) return 'Pregunta hoy en el hospital si han comunicado el nacimiento. Si no lo tramitan, consulta cuanto antes el plazo del Registro Civil.';
        if (age !== null) return 'Comprueba si ya consta la inscripción. Si el hospital no la ha comunicado, contacta cuanto antes con el Registro Civil para revisar el plazo.';
        return 'Pregunta al hospital si ha comunicado el nacimiento y comprueba la inscripción antes de presentar otra solicitud.';
      }
      case 'seguridad-social': return 'Comprueba si el bebé ya figura como beneficiario antes de solicitar el alta.';
      case 'tarjeta-sanitaria': return 'Confirma la cobertura y consulta cómo pedir la tarjeta y la asignación de pediatra' + (profile.comunidad ? ' en ' + profile.comunidad : ' en tu centro de salud') + '.';
      case 'prestacion':
        if (profile.situacionLaboral === 'autonomo') return 'Comprueba la cotización y si debes presentar la declaración de situación de actividad junto con tu solicitud.';
        if (profile.situacionLaboral === 'asalariado') return 'Confirma que tu empresa ha enviado el certificado y revisa cómo solicitar la prestación al INSS.';
        if (profile.situacionLaboral === 'desempleado') return 'Comprueba con el SEPE y el INSS cómo afecta el nacimiento a la prestación que recibes antes de hacer cambios.';
        break;
      case 'ayudas': return 'Comprueba el plazo, los requisitos y las compatibilidades de cada convocatoria antes de solicitarla.';
    }
    return step.desc;
  }
  return {steps, labels, status, change, summary, followUp, alternatives, problems, recommend, suggestions, describe};
})();
