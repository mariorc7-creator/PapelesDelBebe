const routes = require('./aid-routes.json');

// Los fragmentos funcionan también sin JavaScript y no seleccionan territorio.
function addAidRoutes(html, territory, esc, ca = false) {
  const rows = routes[ca ? 'ca' : territory.slug];
  if (!rows) throw new Error("Falta recorrido de " + territory.slug);
  const tr = (es, cat) => ca ? cat : es;
  const panel = rows[0].tax ? 'deduccion' : 'ayudas';
  const actions = rows.map(({name, prepare, apply, channel, follow, guide = 0, anchor, label, officialOnly}) => {
    const slug = ca ? 'ca/ajut-naixement-catalunya' : territory.aids[guide].replace(/-2026$/, '');
    const path = '/' + slug + '/';
    return {
      before: `<p><strong>${esc(name)}</strong> · ${esc(prepare)}
        ${officialOnly ? '' : `<a href="${path}">${tr('Requisitos y documentos', 'Requisits i documents')}</a> ·`}
        <a href="${esc(apply)}">${officialOnly ? 'Requisitos, documentos y solicitud oficial' : tr('Solicitud y plazo oficial', 'Sol·licitud i termini oficial')}</a></p>`,
      after: `<p><strong>${esc(name)}</strong> · ${esc(channel)}
        <a href="${anchor ? path + '#' + anchor : esc(follow)}">${esc(label)}</a></p>`
    };
  });
  const box = `<div class="pb-aid">
    <strong>${tr('¿Ya has pedido la ayuda?', 'Ja has demanat l’ajut?')}</strong>
    <div><a href="#preparar-ayuda">${tr('Aún no la he pedido', 'Encara no l’he demanat')}</a>
    <a href="#seguir-ayuda">${tr('Ya la presenté', 'Ja l’he presentat')}</a></div>
    <div id="preparar-ayuda" tabindex="-1">${actions.map(a => a.before).join('')}</div>
    <div id="seguir-ayuda" tabindex="-1">${actions.map(a => a.after).join('')}
      <div class="pb-aid-panel">
        <a href="/mi-panel/#seguimiento-${panel}">${tr('Abrir Mi Panel', 'Obre el meu tauler')} <span aria-hidden="true">→</span></a>
        <p>${tr('Anota «En trámite» o «Esperando respuesta». Puedes guardar una fecha personal opcional. No es un plazo oficial.',
          'Anota «En tràmit» o «Esperant resposta» al tauler en castellà. Pots desar una data personal opcional. No és un termini oficial.')}</p>
      </div>
    </div>
  </div>`;
  return html.replace('</head>', `<style>
    .pb-aid{margin:1rem auto;line-height:1.5;color:#263458}
    .pb-aid a{color:#424ca4;font-weight:700;text-decoration:underline}
    .pb-aid>div:first-of-type{display:flex;flex-wrap:wrap;gap:.45rem;margin-top:.35rem}
    .pb-aid>div:first-of-type a{display:flex;align-items:center;min-height:44px;background:#eff1ff;padding:0 .6rem;border-radius:10px;font-size:.9rem}
    .pb-aid>div[id]{scroll-margin-top:7rem}
    .pb-aid>div[id]:not(:target){display:none}
    .pb-aid p{margin:.5rem 0}
    .pb-aid-panel{display:flex;align-items:center;gap:1rem;margin-top:1rem;padding:1rem;background:#f2f3ff;border-radius:12px}
    .pb-aid .pb-aid-panel a{display:flex;flex:none;align-items:center;justify-content:center;gap:.6rem;min-height:48px;padding:0 1rem;border-radius:10px;background:#4645ad;color:#fff!important;text-decoration:none}
    .pb-aid .pb-aid-panel a:hover{background:#323184}
    .pb-aid-panel a:focus-visible{outline:3px solid #252452;outline-offset:3px}
    .pb-aid .pb-aid-panel p{margin:0!important;font-size:.95rem;line-height:1.45}
    @media(max-width:650px){.pb-aid-panel{flex-direction:column;align-items:stretch;gap:.6rem}}
  </style></head>`).replace('<!-- pb-territorial-links -->', box + '<!-- pb-territorial-links -->');
}
module.exports = {addAidRoutes};
