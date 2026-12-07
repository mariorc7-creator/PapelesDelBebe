const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out='qa-desktop-layout';fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8765';
const hubs=fs.readdirSync('dist/comunidades',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync('dist/comunidades/'+d.name+'/index.html')).map(d=>'/comunidades/'+d.name+'/');
const paths=[...new Set(['/', '/tramites-bebe/','/guias-familias/','/ayudas-nacimiento/','/herramientas/','/preparativos-bebe/','/antes-del-parto/','/lista-nacimiento/','/ca/comunitats/catalunya/','/tarjeta-sanitaria-bebe-cataluna/','/deduccion-maternidad/','/preparativos-bebe/comparar-sillas-coche-bebe/',...hubs])];
const hubPaths = new Set([...hubs, '/ca/comunitats/catalunya/']);
const hubViewports = [{width:320,height:700},{width:768,height:1024}];

async function assertHubIntro(page, viewport) {
  const intro = page.locator('h1 + .pb-hub-intro');
  assert.equal(await intro.count(), 1, 'expected one introduction after the title');
  const box = await intro.boundingBox();
  assert.ok(box && box.y + box.height <= viewport.height, 'introduction extends below the first viewport');
  const gallery = page.locator('.pb-territorial-illustrations');
  if (await gallery.count()) {
    const galleryBox = await gallery.boundingBox();
    assert.ok(galleryBox && box.y + box.height <= galleryBox.y, 'illustrations precede the introduction');
  }
}

(async()=>{const browser=await chromium.launch();const results=[];
try{for(const viewport of [{width:1366,height:768},{width:1920,height:1080},{width:390,height:844},...hubViewports]){
const context=await browser.newContext({viewport});await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());await context.addInitScript(()=>localStorage.setItem('papelesbebe_analytics_consent','rejected'));const page=await context.newPage();
const routes = hubViewports.includes(viewport) ? hubPaths : paths;
for(const path of routes){try{const response=await page.goto(base+path,{waitUntil:'load'});assert.equal(response.status(),200);await page.locator('header.pb-global-header').waitFor({state:'attached',timeout:5000});assert.equal(await page.locator('h1').count(),1);
if (hubPaths.has(path)) await assertHubIntro(page, viewport);
const metrics=await page.evaluate(()=>{const h=document.querySelector('h1'),r=h.getBoundingClientRect();return {top:r.top,bottom:r.bottom,font:parseFloat(getComputedStyle(h).fontSize),scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,desktopRule:matchMedia('(min-width:1024px)').matches,zoom:parseFloat(getComputedStyle(document.documentElement).zoom),viewportWidth:innerWidth,viewportHeight:innerHeight,header:document.querySelector('header').getBoundingClientRect().height,h2:[...document.querySelectorAll('main h2')].filter(e=>e.getBoundingClientRect().width>0).map(e=>({text:e.textContent.trim().slice(0,65),font:parseFloat(getComputedStyle(e).fontSize)})),homeRegionBottom:document.querySelector('.pb-home-region')?.getBoundingClientRect().bottom}});assert(metrics.scrollWidth*metrics.zoom<=viewport.width+3,'horizontal overflow '+JSON.stringify(metrics)+' elements '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+2||r.left< -2)}).slice(0,15).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className),right:e.getBoundingClientRect().right,left:e.getBoundingClientRect().left})))));assert(await page.locator('link[href*="desktop-compact.css"]').count()===1,'missing shared stylesheet');if(viewport.width>=1024){assert(metrics.bottom<=viewport.height,'H1 extends below first viewport: '+JSON.stringify(metrics));assert(Math.abs(metrics.zoom-.85)<.001,'desktop zoom must be 85%');}else{assert(!metrics.desktopRule);assert.equal(metrics.zoom,1,'mobile unchanged');}if(viewport.width===1366){const visual=await page.evaluate(()=>{const h=document.querySelector('h1'),r=h.getBoundingClientRect();const before={font:getComputedStyle(h).fontSize,color:getComputedStyle(h).color,background:getComputedStyle(document.body).backgroundColor,width:r.width,height:r.height};const sheet=[...document.styleSheets].find(s=>s.href?.includes('desktop-compact.css'));sheet.disabled=true;const original={font:getComputedStyle(h).fontSize,color:getComputedStyle(h).color,background:getComputedStyle(document.body).backgroundColor};sheet.disabled=false;return {before,original}});assert.equal(visual.before.color,visual.original.color,'heading colour changed');assert.equal(visual.before.background,visual.original.background,'body background changed');}await page.screenshot({path:out+'/'+viewport.width+'-'+(path==='/'?'home':path.replace(/^\//,'').replace(/\//g,'-'))+'.png',animations:'disabled'});results.push({path,viewport,status:'pass',metrics});}catch(e){results.push({path,viewport,status:'fail',error:String(e)});}}
await context.close();}}finally{await browser.close();fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));}console.log(JSON.stringify(results,null,2));assert.equal(results.filter(x=>x.status==='fail').length,0);})().catch(e=>{console.error(e);process.exitCode=1;});
