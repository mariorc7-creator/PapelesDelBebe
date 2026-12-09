const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out='qa-preparativos';fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8765';
const hub='/preparativos-bebe/';
const guides=['comparar-sillas-coche-bebe','comparar-cochecitos-bebe','elegir-cuna-bebe','comparar-sacaleches','comparar-tronas-bebe','comparar-cunas-viaje'];
const extra=['/antes-del-parto/','/lista-nacimiento/',hub+'que-comprar-antes-de-nacer/'];
(async()=>{const browser=await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : undefined);const results=[];
try{for(const width of [390,768,1440]){
const context=await browser.newContext({viewport:{width,height:900}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await context.addInitScript(()=>localStorage.setItem('papelesbebe_analytics_consent','rejected'));
const page=await context.newPage();
for(const path of [hub,...guides.map(s=>hub+s+'/'),...extra]){
const errors=[];const listener=e=>errors.push(e.message);page.on('pageerror',listener);
try{const response=await page.goto(base+path,{waitUntil:'load'});assert.equal(response.status(),200);
await page.screenshot({path:out+'/'+width+'-'+path.replace(/^\//,'').replace(/\//g,'-')+'.png',fullPage:true,animations:'disabled'});
assert.equal(await page.locator('h1').count(),1);
const size=await page.evaluate(()=>({w:document.documentElement.scrollWidth,c:document.documentElement.clientWidth}));assert(size.w<=size.c+2,'horizontal overflow '+JSON.stringify(size));
if(path===hub){assert.equal(await page.locator('.pb-category-art svg').count(),6);assert.equal(await page.locator('.pb-shop-primary').count(),6);assert.equal(await page.locator('a[data-prep-cta="hero-comparar"]').count(),1);
for(const slug of guides){const target=hub+slug+'/#comparar-modelos';assert.equal(await page.locator('.pb-shop-primary[href="'+target+'"]').count(),1);}
const affiliate=page.locator('#basicos-amazon a[data-affiliate-category]');
assert.equal(await affiliate.count(),9);
assert.equal(await page.locator('#basicos-amazon a[data-affiliate-category]:visible').count(),3);
const art=page.locator('.pb-prep-hero-visual img');
await art.evaluate(img=>img.decode());
assert(await art.evaluate(img=>img.naturalWidth>0));
await page.locator('[data-prep-cta="hero-basicos"]').click();
assert.equal(new URL(page.url()).hash,'#basicos-amazon');
assert(await page.locator('#basicos-amazon .pb-shop-hub-disclosure').isVisible());
await page.locator('#basicos-amazon summary').click();
assert.equal(await page.locator('#basicos-amazon a[data-affiliate-category]:visible').count(),9);
for(const link of await affiliate.all()){
  const url=new URL(await link.getAttribute('href'));
  assert.equal(url.origin,'https://www.amazon.es');
  assert.equal(url.pathname,'/s');
  assert(url.searchParams.get('k'));
  assert.equal(url.searchParams.get('tag'),'mariorc7-21');
  const rel=(await link.getAttribute('rel')).split(' ');
  for(const value of ['sponsored','nofollow','noopener'])assert(rel.includes(value));
}
if(width===390){
  await page.evaluate(()=>{window.gtag=()=>{throw new Error('Analítica sin consentimiento');};});
  const first=affiliate.first();
  await first.evaluate(link=>link.addEventListener('click',event=>event.preventDefault(),{once:true}));
  await first.click();
  await page.evaluate(()=>{
    localStorage.setItem('papelesbebe_analytics_consent','accepted');
    window.dataLayer=[];
    window.gtag=(...args)=>window.dataLayer.push(args);
  });
  await first.evaluate(link=>link.addEventListener('click',event=>event.preventDefault(),{once:true}));
  await first.click();
  const events=await page.evaluate(()=>window.dataLayer.filter(args=>args[1]==='affiliate_click'));
  assert.equal(events.length,1);
  assert.equal(events[0][2].affiliate_category,'preparativos-basicos-bodies');
  assert(!JSON.stringify(events).includes('amazon.es'));
}
await page.locator('#pbBudgetForm [name=descanso]').fill('250');await page.locator('#pbBudgetForm [name=coche]').fill('800');assert((await page.locator('#pbBudgetRemaining').textContent()).includes('Exceso'));await page.locator('#pbBudgetForm button[type=reset]').click();await page.waitForFunction(()=>document.getElementById('pbBudgetRemaining').textContent.includes('Disponible'));await page.locator('a[data-prep-cta="hero-comparar"]').click();assert.equal(new URL(page.url()).hash,'#comprar-bebe');}
else if(guides.some(s=>path===hub+s+'/')){assert.equal(await page.locator('#comparar-modelos').count(),1);const models=page.locator('.models .model');assert.equal(await models.count(),4);assert.equal(await page.locator('.models .product-photo').count(),4);assert.equal(await page.locator('.models .product-photo img').count(),4);const boxes=await Promise.all((await models.all()).map(m=>m.boundingBox()));if(width===1440){assert(boxes.every(b=>Math.abs(b.y-boxes[0].y)<2),'four models must share one row');assert(boxes.every(b=>Math.abs(b.height-boxes[0].height)<2),'card heights aligned');}const links=page.locator('a[data-affiliate-category][href*="amazon.es"]');assert.equal(await links.count(),path.includes('elegir-cuna-bebe')?6:4);for(const l of await links.all()){const href=new URL(await l.getAttribute('href'));assert.equal(href.hostname,'www.amazon.es');assert.equal(href.searchParams.get('tag'),'mariorc7-21');assert((await l.getAttribute('rel')).includes('sponsored'));assert(await l.isVisible());const hit=await l.boundingBox();const zoom=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).zoom)||1);assert(hit.height>=44*zoom-.5&&hit.height>=24&&hit.width>=24,'affiliate target too small '+JSON.stringify({hit,zoom}));}}
else{assert(await page.locator('.pb-prep-funnel').count()>0);}
assert.deepEqual(errors,[]);results.push({width,path,status:'pass'});
}catch(e){results.push({width,path,status:'fail',error:String(e)});}finally{page.off('pageerror',listener);}
}
await context.close();
}}finally{await browser.close();fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));assert.equal(results.filter(x=>x.status==='fail').length,0);
})().catch(e=>{console.error(e);process.exitCode=1;});
