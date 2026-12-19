/* node scripts/build-static.cjs && node scripts/qa-herramientas-regresion.cjs */
const { strict: assert } = require('node:assert');
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const staticRoot = path.resolve(__dirname, '../dist');
const apis = new Map([
  ['/api/calcular-permiso', require('../api/calcular-permiso.js')],
  ['/api/calendario-90-dias', require('../api/calendario-90-dias.js')],
  ['/api/preparar-tarjeta-sanitaria', require('../api/preparar-tarjeta-sanitaria.js')],
]);
const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };
const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const handler = apis.get(url.pathname);
  if (handler) {
    req.query = Object.fromEntries(url.searchParams);
    if (req.method === 'POST') {
      req.body = '';
      for await (const chunk of req) req.body += chunk;
    }
    res.status = code => { res.statusCode = code; return res; };
    res.send = html => res.end(html);
    return handler(req, res);
  }
  const file = path.resolve(staticRoot, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(staticRoot + path.sep)) return res.writeHead(404).end();
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
const permit = '/herramientas/calculadora-permiso-nacimiento/';
const aid = '/herramientas/buscador-ayudas/';
const calendar = '/api/calendario-90-dias?fecha=2026-12-01';
const health = '/api/preparar-tarjeta-sanitaria?comunidad=cataluna&cobertura=sns&registro=si&inss=no&padron=si';
const result = '/api/calcular-permiso?tipo=general&fecha=2026-12-01&objetivo=volver';
(async () => {
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + app.address().port;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  let browser;
  try {
    browser = await chromium.launch(executablePath ? { executablePath } : {});
    for (const viewport of [{ width:1366,height:768 },{ width:390,height:844 }]) {
      const expected = viewport.width > 1024 ? '0.85' : '1';
      const page = await browser.newPage({ viewport });
      await page.addInitScript(()=>localStorage.setItem('papelesbebe_analytics_consent','rejected'));
      await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
      const open = async u => assert.equal((await page.goto(origin+u)).status(), 200, u);
      for (const u of [permit, aid, calendar, health, result]) {
        await open(u);
        assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).zoom), expected, u);
      }
      const resultText = await page.locator('.perm-stage.now').innerText();
      assert.match(resultText, /Último día del bloque obligatorio: 11 de enero de 2027/);
      assert.match(resultText, /Primer día tras el bloque: 12 de enero de 2027/);
      assert.match(await page.locator('#sharePermiso').getAttribute('data-share'), /11 de enero.*Primer día tras el bloque: 12 de enero/);
      await open(permit);
      if (viewport.width > 1024) assert.ok((await page.locator('#pbPermitNext').boundingBox()).y < viewport.height - 44);
      await page.locator('#pbPermitNext').click();
      await page.locator('#fecha').fill('2026-12-01');
      await page.locator('#pbPermitAdvancedButton').click();
      for (const parent of ['a','b']) await page.locator('#pb-parent-'+parent).fill('0');
      for (const [vac,lac,date] of [[3,0,15],[4,0,18],[5,0,19],[3,1,18],[4,1,19]]) {
        await page.locator('#pb-vac').fill(String(vac));
        await page.locator('#pb-lac').fill(String(lac));
        await page.locator('#pb-calc-family').click();
        assert.match(await page.locator('#pb-family-result').innerText(), new RegExp('Vuelta estimada de P1 · '+date+' ene 2027'), [vac,lac]);
      }
      await open('/herramientas/');
      const search = page.locator('#pbToolSearch');
      for (const [query,tool] of [['¿Cómo pedir la tarjeta sanitaria?','sanitaria'],['cuánto me corresponde de baja','permiso'],['baja por paternidad','permiso'],['collage','fotos']]) {
        await search.fill(query);
        assert.ok(await page.locator('[data-tool="'+tool+'"]').isVisible(), query);
      }
      await search.fill('');
      await page.getByRole('button',{name:'Regalos y recuerdos',exact:true}).click();
      assert.equal(await page.locator('.catalogue-card:visible').count(),5);
      await page.getByRole('button',{name:'Todas',exact:true}).click();
      assert.equal(await page.locator('.catalogue-card:visible').count(),await page.locator('.catalogue-card').count());
      await page.locator('[data-tool="sanitaria"] button').click();
      await page.reload();
      await page.getByRole('button',{name:/^Favoritas/}).click();
      assert.equal(await page.locator('.catalogue-card:visible').count(),1);
      await open(aid);
      await page.getByRole('link',{name:/Buscar una ayuda o guía por nombre/}).click();
      assert.equal(await page.locator('#pbSiteSearchInput').isVisible(),true);
      await page.locator('#pbSiteSearchInput').fill('deducción nacimiento La Rioja');
      await page.locator('#pbSiteSearchResults a[href="/deduccion-nacimiento-la-rioja/"]').waitFor({state:'visible'});
      await open('/mi-panel/');
      await page.evaluate(() => {
        localStorage.setItem(PBPlan.answersKey, JSON.stringify({comunidad:'Galicia', legado:42}));
        localStorage.setItem(PBPlan.progressKey, JSON.stringify({registro:true, estados:{registro:'finalizado'}}));
        localStorage.setItem('papelesbebe_document_checklist_v1', JSON.stringify({ss:['0']}));
      });
      await page.reload();
      await page.locator('#pbFamily summary').click();
      const family = page.locator('#pbFamilyForm');
      await family.locator('[name=familia]').selectOption('monoparental');
      await family.locator('[name=situacionLaboral]').selectOption('autonomo');
      await family.locator('[name=tipo]').selectOption('fechaPrevista');
      await family.locator('[name=fecha]').fill('2026-01-01');
      await family.locator('button').click();
      assert.equal(await page.evaluate(() => PBPlan.answers().fechaNacimiento), '');
      await open(permit);
      assert.equal(await page.inputValue('#fecha'), '2026-01-01');
      await open('/herramientas/calendario-primeros-90-dias/');
      assert.equal(await page.inputValue('#fecha'), '');
      await page.fill('#fecha','2025-12-01');
      await page.click('form[action="/api/calendario-90-dias"] button[type=submit]');
      await page.getByRole('button',{name:'Guardar en Mi Panel',exact:true}).click();
      assert.equal(new URL(page.url()).search, '');
      await page.click('#pbTasks input[data-key="seguridad-social"]');
      await open(permit);
      assert.equal(await page.inputValue('#fecha'), '2025-12-01');
      assert.equal(await page.inputValue('#tipo'), 'mono');
      assert.equal(await page.inputValue('#gc-birth'), '2025-12-01');
      await page.click('#pbPermitNext');
      await page.click('#pbPermitNext');
      await page.click('#pbPermitSubmit');
      await page.click('#pbSavePermit button');
      await open(aid);
      assert.equal(await page.inputValue('#comunidad'), 'Galicia');
      assert.equal(await page.inputValue('#familia'), 'monoparental');
      assert.equal(await page.inputValue('#laboral'), 'autonomo');
      await page.selectOption('#comunidad','Aragón');
      for (let i=0;i<3;i++) await page.click('.pb-wizard-next');
      await page.check('#ninguna');
      await page.click('#simuladorForm button[type=submit]');
      await page.waitForSelector('#pbSaveAid button');
      assert.equal(await page.evaluate(() => PBPlan.answers().comunidad), 'Galicia');
      await page.click('#pbSaveAid button');
      await open('/mi-panel/');
      assert.equal(await page.inputValue('#pbPanelRegion'), 'aragon');
      await open('/preparador-tarjeta-sanitaria/');
      assert.equal(await page.inputValue('#comunidad'), 'aragon');
      assert.deepEqual(await page.evaluate(() => Array.from(document.querySelector('#comunidad').options)
        .slice(1).map(o=>PBPlan.regionName(o.text)).sort()), await page.evaluate(()=>PBPlan.regions.slice().sort()));
      await open('/mi-panel/');
      assert.equal(await page.isChecked('#panel-step-seguridad-social'),true);
      assert.match(await page.innerText('#pbPermitSummary'), /32 semanas/);
      assert.match(await page.innerText('#pbCalendarSummary'), /01.12.2025/);
      assert.match(await page.innerText('#pbAidSummary'), /Aragón/);
      assert.ok(await page.locator('#pbAidLinks a').count() > 0);
      assert.match(await page.textContent('#carpetaPanel'), /por preparar/);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(PBPlan.answersKey)).legado),42);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(PBPlan.progressKey)).estados.registro),'finalizado');
      assert.deepEqual(await page.evaluate(() => PBDocuments.checked('ss')),['0']);
      await page.locator('#pbFamily summary').click();
      await page.setViewportSize({width:320,height:720});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      page.once('dialog', d=>d.accept());
      await page.click('#pbClearPlan');
      assert.deepEqual(await page.evaluate(() => PBPlan.results()), {});
      await open(permit);
      assert.equal(await page.inputValue('#fecha'), '');
      await page.close();
      console.log('Herramientas OK:',viewport.width);
    }
  } finally { if(browser) await browser.close(); app.close(); }
})().catch(err=>{ console.error(err); process.exitCode=1; });
