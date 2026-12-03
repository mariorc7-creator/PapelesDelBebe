const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'qa-catalonia-browser';
fs.mkdirSync(out,{recursive:true});
const pairs = [
['/comunidades/cataluna/','/ca/comunitats/catalunya/'],
['/ayuda-nacimiento-cataluna/','/ca/ajut-naixement-catalunya/'],
['/ayudas-nacimiento-cataluna/','/ca/ajuts-naixement-catalunya/'],
['/tarjeta-sanitaria-bebe-cataluna/','/ca/targeta-sanitaria-nado-catalunya/'],
['/titulo-familia-numerosa-cataluna/','/ca/titol-familia-nombrosa-catalunya/'],
['/titulo-familia-monoparental-cataluna/','/ca/titol-familia-monoparental-catalunya/']
];
(async()=>{
const browser=await chromium.launch();
const results=[];
try {
for(const width of [390,768,1440]){
const context=await browser.newContext({viewport:{width,height:900}});
await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
try {
for(const [es,ca] of pairs){
for(const [path,lang,target] of [[es,'es',ca],[ca,'ca',es]]){
const page=await context.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const id=width+'-'+path.replace(/^\//,'').replace(/\//g,'-');
try {
const response=await page.goto('http://127.0.0.1:8765'+path,{waitUntil:'load'});
assert.equal(response.status(),200);
await page.screenshot({path:out+'/'+id+'.png',fullPage:true,animations:'disabled'});
assert.equal(await page.locator('html').getAttribute('lang'),lang);
assert.equal(await page.locator('h1').count(),1);
assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://www.papelesdelbebe.es'+path);
assert.equal(await page.locator('link[hreflang="'+(lang==='ca'?'es':'ca')+'"]').getAttribute('href'),'https://www.papelesdelbebe.es'+target);
const selector=page.locator('.pb-lang a[href="'+target+'"]');
assert.equal(await selector.count(),1);
assert(await selector.isVisible(),'language selector hidden');
const rect=await selector.boundingBox(); assert(rect.height>=44 && rect.width>=44,'undersized language selector');
const banner=page.locator('#pb-consent-banner'); if(await banner.count()){assert.equal(await banner.getAttribute('aria-label'),lang==='ca'?'Preferències d’analítica':'Preferencias de analítica');}
const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
assert(sizes.scroll<=sizes.client+2,'horizontal overflow '+JSON.stringify(sizes));
await selector.click();
await page.waitForURL('http://127.0.0.1:8765'+target);
assert.equal(await page.locator('html').getAttribute('lang'),lang==='ca'?'es':'ca');
assert.deepEqual(errors,[]);
results.push({width,path,status:'pass'});
}catch(e){results.push({width,path,status:'fail',error:String(e)});}
finally{await page.close();}
}
}
const control=await context.newPage();
try{await control.goto('http://127.0.0.1:8765/');assert.equal(await control.locator('html').getAttribute('lang'),'es');assert.equal(await control.locator('.pb-lang').count(),0);results.push({width,path:'/',status:'pass'});}catch(e){results.push({width,path:'/',status:'fail',error:String(e)});}
}finally{await context.close();}
}
}finally{await browser.close();fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));
assert.equal(results.filter(x=>x.status==='fail').length,0);
})().catch(e=>{console.error(e);process.exitCode=1;});
