(() => {
  const byId = id => document.getElementById(id);
  const regions = JSON.parse(byId('doc-data').textContent);
  const editor = byId('editor-documento');
  const zone = byId('doc-zone');
  const field = byId('doc-text');
  const notice = byId('doc-notice');
  const result = byId('doc-result');
  const save = byId('doc-save');
  const models = {
    hospital: `Salida del hospital · Registro Civil

□ Preguntar si el hospital ha comunicado el nacimiento.
□ Identificar qué me han entregado y pedir una copia.
□ Confirmar cómo recibiré el certificado de nacimiento.
□ Si no se ha comunicado, preguntar dónde acudir, con qué documentos y en qué plazo.

Papel que tengo [parte médico, justificante de envío o certificado literal]
Respuesta del hospital [anotar]
Próximo paso [gestión y fecha]

El parte médico y el justificante de envío no acreditan por sí solos la inscripción.`,
    cita: `Lista para la cita

Gestión [trámite]
Lugar y hora [oficina, fecha y hora]

Antes de ir
□ Confirmar la cita y quién tiene que acudir.
□ Revisar la ficha oficial y los formularios vigentes.
□ Comprobar qué originales, copias y autorizaciones piden.
□ Preparar el justificante de la cita y la referencia si ya hay expediente.

Documentos específicos [añadir]
Preguntas [anotar]

Antes de salir
□ Pedir un justificante si se ha presentado la solicitud.
□ Preguntar cómo consultar la respuesta y si queda algún plazo pendiente.`,
    empresa: `Asunto · Comunicación de nacimiento y próximos pasos

Hola, [persona o equipo de Recursos Humanos].

Os comunico el nacimiento de mi hijo/a el [fecha]. Quisiera coordinar el permiso por nacimiento y cuidado del menor.

¿Podéis indicarme cómo comunicar los periodos de disfrute, qué documentación necesitáis y por qué canal seguro debo facilitarla?

Agradecería que me confirmarais cuándo se envía el certificado de empresa al INSS, si corresponde.

Muchas gracias.
[Nombre]`,
    consulta: `Asunto · Consulta sobre una solicitud presentada

A la atención de [organismo o unidad]:

El [fecha] presenté la solicitud de [trámite] por [canal]. La referencia del justificante es [referencia, solo si el canal es seguro].

¿Podrían indicarme en qué estado se encuentra y dónde puedo consultar las notificaciones?

Si falta algún documento, agradecería que me confirmaran qué debo aportar, por qué vía y en qué plazo.

Gracias por su atención.
[Nombre]`
  };
  const drafts = new Map();
  let current;
  for (const r of regions) zone.add(new Option(r.name,r.slug));

  function context() {
    const r = regions.find(item=>item.slug===zone.value);
    const links = byId('doc-links');
    links.replaceChildren();
    function link(name,url) {
      const a = document.createElement('a');
      a.textContent = name+' →';
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      links.append(a);
    }
    if (current==='hospital') {
      link('Identificar el documento','/registro-civil-bebe/#salida');
      link('Certificado oficial de nacimiento','https://sede.mjusticia.gob.es/es/tramites/certificado-nacimiento');
    } else if (current==='empresa') {
      link('Permiso por nacimiento','/permiso-nacimiento-cuidado-menor/');
      link('Solicitud oficial de la prestación','https://prestaciones.seg-social.es/servicio/prestacion-nacimiento-adopcion-cuidado-menor');
    } else if (current==='consulta' && r) {
      for (const route of r.routes) {
        link('Consultar · '+route.name,route.follow);
        link('Ficha oficial · '+route.name,route.apply);
      }
    } else if (current==='cita') {
      link('Revisar mi carpeta','/documentos-tramites-bebe/#prepara');
      if (r) link('Familia numerosa · trámite oficial',r.family);
    } else link('Seguimiento de ayudas','/mi-panel/#mis-ayudas');
    link(r?'Guía de '+r.name:'Guías por territorio',r?'/comunidades/'+r.slug+'/':'/comunidades/');
    if (r?.slug==='galicia' && ['cita','consulta'].includes(current)) {
      links.append('Si la sede de la Xunta no responde, consulta al 012 de Galicia.');
    }
    const local = r ? '/'+r.slug : '';
    editor.querySelector('.doc-top a').hash = 'biblioteca'+local;
    for (const a of document.querySelectorAll('[data-group="modelos"] article a')) {
      a.hash = a.hash.split('/')[0]+local;
    }
    save.hidden = !r || PBPlan.getRegion()===zone.value;
    notice.textContent = '';
    if (r && save.hidden) notice.textContent = 'Comunidad de Mi Panel.';
    if (r && !save.hidden) notice.textContent = 'Esta elección solo se aplica aquí hasta que la guardes.';
  }
  zone.onchange = context;
  save.onclick = () => {
    const ok = PBPlan.setRegion(zone.value);
    context();
    notice.textContent = ok?'Comunidad guardada en Mi Panel.':'No se pudo guardar. Puedes seguir preparando el documento.';
  };
  function openDocument() {
    const [,id,slug] = location.hash.match(/^#modelo-([a-z]+)(?:\/([a-z-]+))?$/)||[];
    if (current) drafts.set(current,field.value);
    current = Object.hasOwn(models,id)?id:null;
    editor.hidden = !current;
    if (!current) {
      const area = location.hash.match(/^#biblioteca\/([a-z-]+)$/)?.[1];
      if (regions.some(r=>r.slug===area)) {
        zone.value=area;
        context();
      }
      return;
    }
    byId('doc-title').textContent = document.querySelector('[data-tool="modelo-'+id+'"] h4').textContent;
    zone.value = regions.some(r=>r.slug===slug)?slug:PBPlan.getRegion();
    context();
    field.value = drafts.get(id) ?? models[id];
    result.textContent = '';
    try {
      const key='papelesbebe_workspace_v1';
      const state=JSON.parse(localStorage.getItem(key))||{};
      state.last={path:'/herramientas/#modelo-'+id,label:byId('doc-title').textContent,updatedAt:new Date().toISOString(),reason:'document'};
      localStorage.setItem(key,JSON.stringify(state));
      document.dispatchEvent(new Event('pb-documento'));
    } catch { /* La edición funciona sin almacenamiento. */ }
    byId('doc-title').focus({preventScroll:true});
    editor.scrollIntoView();
  }
  field.oninput = () => { result.textContent=''; };
  byId('doc-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      result.textContent='Texto copiado.';
    } catch {
      field.focus();
      field.select();
      result.textContent='Texto seleccionado. Usa la opción Copiar de tu dispositivo.';
    }
  };
  const sheet = document.createElement('article');
  sheet.id = 'doc-sheet';
  document.body.append(sheet);
  function preparePrint() {
    if (!current) return;
    sheet.textContent = field.value+'\n\nBorrador orientativo · Papeles del Bebé';
    document.body.classList.add('doc-printing');
  }
  window.addEventListener('beforeprint',preparePrint);
  window.addEventListener('afterprint',()=>{
    document.body.classList.remove('doc-printing');
    sheet.textContent='';
  });
  byId('doc-print').onclick = () => window.print();
  window.addEventListener('hashchange',openDocument);
  window.addEventListener('storage',()=>{ if (current) context(); });
  openDocument();
})();
