const {TERRITORIES} = require('./territories.cjs');
const sources = require('./familia-numerosa.json');
const list = TERRITORIES.map(({name,family}) => ({name, family, path:'/titulo-familia-numerosa-'+family+'/'}));
if (new Set(list.map(t=>t.family)).size !== 19 || list.some(t=>!sources[t.family])) throw Error('Directorio incompleto');
const actions = {solicitud:'Solicitud',renovacion:'Renovación',cambio:'Modificar datos',carne:'Descarga o carné',duplicado:'Duplicado colectivo'};
module.exports = function family(html, slug) {
  const page = list.find(t=>t.path === '/'+slug+'/');
  const index = slug === 'familias-numerosas-ayudas';
  if (!(index || page || slug === 'mi-panel') || html.includes('id="fn-data"')) return html;
  const data = {actions,list};
  if (index) {
    html = html.replace('<!-- directorio-fn -->',`<section class="fn-box" id="directorio-familias">
      <h2>Familia numerosa por territorio</h2>
      <p>Elige la gestión y después tu comunidad o ciudad autónoma. Si ya tienes un título vigente, elige «Descarga o carné» para acreditarlo.</p>
      <div class="fn-nav" role="group" aria-label="Gestión del título" hidden>${Object.entries(actions).filter(([k])=>k!=='duplicado').map(([k,v])=>`<button type="button" data-task="${k}">${v}</button>`).join('')}</div>
      <div class="fn-grid">${list.map(t=>`<a href="${t.path}">${t.name} <span aria-hidden="true">→</span></a>`).join('')}</div></section>`);
  } else if (page) {
    data.page = page;
    data.info = sources[page.family];
    const start = html.indexOf('<h1');
    const end = html.indexOf(page.family==='melilla' ? '</p>' : '</section>', start);
    if(start<0 || end<0) throw Error('Falta cabecera en '+slug);
    const pos = end + (page.family==='melilla' ? 4 : 10);
    html = html.slice(0,pos)+'<section id="fn-guide" class="fn-box" hidden></section>'+html.slice(pos);
  } else {
    html = html.replace('<section class="carpeta" id="carpetaPanel"', '<section id="fn-panel" class="fn-box" hidden></section><section class="carpeta" id="carpetaPanel"');
  }
  return html.replace('</head>','<link rel="stylesheet" href="/mi-panel/familia.css"></head>')
    .replace('</body>', '<script type="application/json" id="fn-data">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script><script defer src="/mi-panel/familia.js?v=2"></script></body>');
};
