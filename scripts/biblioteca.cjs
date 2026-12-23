const {TERRITORIES,TERRITORY_BY_GUIDE} = require('./territories.cjs');
const aids = require('./aid-routes.json');
const families = require('./familia-numerosa.json');
const regions = TERRITORIES.map(({slug,name,family}) => {
  const routes = aids[slug].map(({name,apply,follow}) => ({name,apply,follow}));
  return {slug,name,routes,family:families[family].apply};
});
const regional = {...TERRITORY_BY_GUIDE};
for(const t of TERRITORIES) {
  regional['comunidades/'+t.slug]=t.slug;
  regional['titulo-familia-monoparental-'+t.family]=t.slug;
  for(const aid of t.aids) regional[aid.replace(/-2026$/,'')]=t.slug;
}
const office='https://administracion.gob.es/pagFront/atencionCiudadana/oficinas/encuentraOficina.htm';
const justice='https://sede.mjusticia.gob.es/es/tramites/cita-previa-registro-civil';
const ss='https://prestaciones.seg-social.es/';
const general='https://administracion.gob.es/';
const tax='https://sede.agenciatributaria.gob.es/';
const exclude=/^(?:gestoria|mi-panel|checklist|herramientas|contacto|aviso-legal|privacidad|cookies|metodologia|quienes-somos|observatorio|lista-nacimiento|lamina-|preparativos-bebe|pack-empadronamiento|preparador-|404|buscar)/;
module.exports = (html,rel)=>{
  if(rel==='herramientas/index.html')
    return html.replace('</head>',()=>'<script type="application/json" id="doc-data">'+JSON.stringify(regions).replace(/</g,'\\u003c')+'</script></head>');
  const slug=rel.replace(/\/index\.html$/,'');
  const ca=slug.startsWith('ca/');
  if(!rel.endsWith('/index.html') || exclude.test(slug) || !/<main\b/i.test(html) ||
     /http-equiv=["']refresh/i.test(html) || (slug.includes('/') && !ca && !regional[slug]))return html;
  const region=regions.find(r=>r.slug===(ca?'cataluna':regional[slug]));
  const local=region?'/'+region.slug:'';
  const hub=/^(comunidades|ca\/comunitats)\//.test(slug);
  const health=/tarjeta-sanitaria|targeta-sanitaria/.test(slug);
  const family=/familia-numerosa|familia-nombrosa/.test(slug);
  const permit=/^permiso-|^solicitar-permiso|riesgo-|^cume-/.test(slug);
  const hospital=/registro-civil|antes-del-parto|certificado-.*nacimiento/.test(slug);
  const census=/empadron/.test(slug);
  const identity=/^(dni-|pasaporte-)/.test(slug);
  const fiscal=/deduccion|irpf|modelo-145/.test(slug);
  const route=region && aids[region.slug].find(a=>TERRITORIES.find(t=>t.slug===region.slug).aids[a.guide||0]?.replace(/-2026$/,'')===slug.replace(/-2026$/,''));
  const official=[...html.split(/<main\b/i).pop().split(/<\/main>/i)[0].matchAll(/href="(https:\/\/[^"]+)"/g)]
    .map(m=>m[1]).find(url=>!/(papelesdelbebe|boe\.es|amazon|youtube|whatsapp|\.pdf\b|google\.)/i.test(url));
  const directory=/^(guias-|tramites-bebe$|documentos-tramites|familias-monoparentales-por|comunidades$|errores-)/.test(slug);
  const online=directory?general:slug==='tarjeta-sanitaria-bebe'?'/preparador-tarjeta-sanitaria/':family?region?.family:route?.apply || (hub?region.routes[0].apply:identity?'https://www.citapreviadnie.es/':hospital?'https://sede.mjusticia.gob.es/es/tramites/certificado-nacimiento':
    census?'/pack-empadronamiento/':official || (fiscal?tax:ss));
  const target=online||official||office;
  const model=hospital?'hospital':permit?'empresa':health||family||census||identity||/monoparental|document|clave-/.test(slug)?'cita':'consulta';
  const labels={hospital:'Preparar la salida del hospital',empresa:'Redactar un mensaje a la empresa',consulta:'Consultar una solicitud',cita:'Preparar la lista para la cita'};
  const where=health?'el centro de salud':family?'la oficina de familias de '+(region?.name||'tu comunidad'):census?'el padrón de tu ayuntamiento':identity?'la oficina de expedición':hospital?'el Registro Civil':fiscal?'la oficina tributaria competente':permit?'un centro del INSS para la prestación':'el organismo que gestiona tu expediente';
  const title=ca?'Tràmit en línia':hub?region.routes[0].name:directory?'Punto de Acceso General':hospital?'Certificado de nacimiento':census?'Buscar el trámite municipal':'Consultar el trámite en línea';
  const back=family?'#fn-panel':hub||route?'#mis-ayudas':health?'#seguimiento-tarjeta-sanitaria':census?'#seguimiento-padron':'';
  const lactancia=/^permiso-lactancia(?:-2026)?$/.test(slug);
  const calculator=lactancia && html.includes('id="lc-fields"');
  if (calculator) {
    html=html.replace('</head>', '<link rel="stylesheet" href="/herramientas/lactancia.css">\n<script defer src="/herramientas/lactancia.js"></script></head>');
  }
  const payment=slug==='cuando-paga-seguridad-social-prestacion-nacimiento';
  const block=payment || slug==='solicitar-permiso-nacimiento-online' ? `<div class="pb-guide-actions">
    <div class="pb-guide-links">
      <a class="pb-primary-action" href="${payment?'https://prestaciones.seg-social.es/servicio/consulta.html':'https://prestaciones.seg-social.es/servicio/prestacion-nacimiento-adopcion-cuidado-menor'}">${payment?'Consultar mi solicitud':'Iniciar solicitud en el INSS'}</a>
      <a href="${payment?'#sin-ingreso':'#steps-title'}">${payment?'Aprobada y sin ingreso':'Ver los seis pasos'}</a>
      <a href="${payment?'/como-saber-prestacion-nacimiento-aprobada/':'#after-title'}">${payment?'¿Está aprobada?':'Ya la he presentado'}</a>
    </div>
  </div>` : slug==='certificado-nacimiento-online'  ? `<div class="pb-guide-actions">
    <div class="pb-guide-links">
      <a class="pb-primary-action" href="#solicitud">Preparar la solicitud</a>
      <a href="#seguimiento">Ya lo he pedido</a>
      <a href="/mi-panel/">Mi panel</a>
    </div>
  </div>` : lactancia ? `<div class="pb-guide-actions">
    <div class="pb-guide-links">
      <a class="pb-primary-action" href="#solicitud">Preparar solicitud para RR. HH.</a>
      <a href="#calculo">${calculator?'Calcular jornadas':'Ver ejemplo de cálculo'}</a>
    </div>
    <details class="pb-stuck"><summary>Me he atascado</summary>
      <p>Comunica el permiso ordinario a tu empresa. Pide a Recursos Humanos el desglose de días y horas y contrástalo con tu convenio. Si hay discrepancias, consulta a tu representación laboral.</p>
      <a href="#solicitud">Ver modelo de solicitud →</a>
    </details></div>` : `<div class="pb-guide-actions">
    <div class="pb-guide-links">
      <a class="pb-primary-action" href="${target}">${ca?'Consulta en línia':hub?'Ver ayuda destacada':hospital?'Consultar certificado':directory?'Consultar servicios':census?'Buscar ayuntamiento':health?'Consultar sanidad':'Consultar requisitos'}</a>
      <a href="/herramientas/#modelo-${model}${local}"><span class="pb-long-label">${ca?'Documents (castellà)':labels[model]}</span><span class="pb-short-label">${ca?'Documents':'Documentos'}</span></a>
      <a href="/mi-panel/${back}">${ca?'El meu tauler':'Mi panel'}</a>
    </div>
    <details class="pb-stuck">
    <summary>${ca?'M’he encallat':'Me he atascado'}</summary>
    <p>${ca?'En línia, comprova els requisits i desa el justificant.':'En línea, comprueba los requisitos y guarda el justificante.'} <a href="${target}">${title} →</a></p>
    ${region?.slug==='galicia' && (family||hub||route)?'<p>Si la sede de la Xunta no responde, pide orientación en el 012 de Galicia.</p>':''}
    <p>${ca?'En persona, confirma amb l’organisme si cal cita i quins documents has de portar.':'En persona, consulta con '+where+' si ofrece atención presencial y exige cita. Lleva el justificante si ya hiciste la gestión.'} <a href="${hospital?justice:identity?target:office}">${ca?'Cercar oficines':hospital||identity?'Consultar cita previa':'Buscar oficinas'} →</a></p>
    <a href="/herramientas/#modelo-${model}${local}">${ca?(model==='cita'?'Preparar la cita (castellà)':'Consultar una sol·licitud (castellà)'):labels[model]} →</a>
    ${hub?`<a href="/herramientas/#biblioteca${local}">${ca?'Tots els documents (castellà)':'Todos los documentos editables'} →</a>`:''}
  </details></div>`;
  html=html.replace('</head>','<link rel="stylesheet" href="/herramientas/atasco.css"></head>');
  const intro=/<\/h1>\s*<p(?:\s[^>]*)?>[\s\S]*?<\/p>/i;
  if (intro.test(html)) return html.replace(intro,match=>match+block);
  return html.replace(/<\/h1>/i,match=>match+block);
};
