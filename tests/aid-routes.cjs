const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const routes = require('../scripts/aid-routes.json');
const {TERRITORY_BY_SLUG} = require('../scripts/territories.cjs');

async function run(browser, width) {
  const page = await browser.newPage({reducedMotion:'reduce',viewport:{width,height:844},baseURL:'http://127.0.0.1:3000'});
  page.setDefaultTimeout(4000);
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:3000/') ? route.continue() : route.abort());
  await page.goto('/mi-panel/');
  const initial = await page.evaluate(() => {
    localStorage.setItem(PBPlan.regionKey,'aragon');
    localStorage.setItem(PBPlan.progressKey,JSON.stringify({padron:true,ayudasParciales:['test'],fechas:{padron:'2030-01-01'}}));
    return [PBPlan.regionKey,PBPlan.progressKey].map(k=>[k, localStorage.getItem(k)]);
  });
  for (const [slug,rows] of Object.entries(routes)) {
    const ca = slug === 'ca';
    const hub = ca ? '/ca/comunitats/catalunya/' : '/comunidades/'+slug+'/';
    const territory = TERRITORY_BY_SLUG[ca?'cataluna':slug];
    await page.goto(hub);
    const box = page.locator('.pb-aid');
    for (const id of ['preparar-ayuda','seguir-ayuda']) {
      const button = box.locator('[href="#'+id+'"]');
      await button.click();
      await page.locator('#'+id).waitFor();
      assert(await button.evaluate(el=>el.getBoundingClientRect().right<=innerWidth && el.offsetHeight>=44));
      for (const [i,row] of rows.entries()) {
        const p = box.locator('#'+id+' p').nth(i);
        assert.equal(await p.locator('strong').innerText(),row.name);
        const guide = ca ? '/ca/ajut-naixement-catalunya/' : '/'+territory.aids[row.guide||0].replace(/-2026$/,'')+'/';
        const expected = id==='preparar-ayuda' ? (row.officialOnly ? [row.apply] : [guide,row.apply]) : [row.anchor?guide+'#'+row.anchor:row.follow];
        assert.deepEqual(await p.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),expected);
        for (const url of expected.filter(u=>u.startsWith('/'))) {
          assert.equal((await page.goto(url)).status(),200);
          if(url.includes('#')) await page.locator('#'+url.split('#')[1]).waitFor();
          await page.goto(hub+'#'+id);
        }
      }
    }
    await box.locator('a[href^="/mi-panel/"]').click();
    await page.waitForURL('**/mi-panel/#*');
    await page.waitForFunction(t=>document.querySelector('#nextTitle').textContent===t,rows[0].tax?'Deducciones familiares':'Ayudas por nacimiento');
    assert(await page.evaluate(pairs=>pairs.every(([k,v])=>localStorage.getItem(k)===v),initial));
    console.log(width,slug);
  }
  for(const key of ['ayudas','deduccion']){
    await page.goto('/mi-panel/#seguimiento-'+key);
    await page.waitForFunction(k=>document.querySelector('#nextTitle').textContent.startsWith(k==='ayudas'?'Ayudas':'Deducciones'),key);
    for(const value of ['tramite','espera']){
      await page.selectOption('#currentStatus',value);
      await page.locator('#pbReminderChoice:not([open]) summary').click();
      await page.fill('#pbReminderDate','2031-02-01');
      await page.click('#saveDate');
      await page.reload();
      const state=await page.evaluate(()=>JSON.parse(localStorage.getItem(PBPlan.progressKey)));
      assert.equal(state.estados[key],value);
      assert.equal(state.fechas[key],'2031-02-01');
      assert.equal(state.fechas.padron,'2030-01-01');
      assert.equal(state.padron,true);
      assert.deepEqual(state.ayudasParciales,['test']);
    }
  }
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try { for(const width of [390,1366]) await run(browser,width); }
  finally {await browser.close();}
})();
