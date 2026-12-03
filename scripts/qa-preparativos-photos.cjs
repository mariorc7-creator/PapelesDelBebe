const {chromium}=require('playwright');
const fs=require('node:fs');
const out='qa-preparativos';fs.mkdirSync(out,{recursive:true});
const slugs=['comparar-sillas-coche-bebe','comparar-cochecitos-bebe','elegir-cuna-bebe','comparar-sacaleches','comparar-tronas-bebe','comparar-cunas-viaje'];
(async()=>{const browser=await chromium.launch();const results=[];
try{
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
const urls=new Set();
for(const slug of slugs){
const html=fs.readFileSync('dist/preparativos-bebe/'+slug+'/index.html','utf8');
for(const m of html.matchAll(/<figure class="product-photo">\s*<img[^>]*src="([^"]+)"/g))urls.add(m[1].replace(/&amp;/g,'&'));
}
await ctx.route('**/*',r=>{const u=r.request().url();return u.startsWith('http://127.0.0.1:8765/')||urls.has(u)||r.request().resourceType()==='image'&&[...urls].some(x=>new URL(x).hostname===new URL(u).hostname)?r.continue():r.abort()});
for(const slug of slugs){const page=await ctx.newPage();await page.goto('http://127.0.0.1:8765/preparativos-bebe/'+slug+'/',{waitUntil:'domcontentloaded'});
const rows=await page.locator('.models .product-photo img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{img.loading='eager';let timer;try{await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),12000)})]);return {name:img.alt,url:img.src,width:img.naturalWidth,height:img.naturalHeight,ok:img.naturalWidth>0&&img.naturalHeight>0}}catch(e){return {name:img.alt,url:img.src,ok:false,error:String(e)}}finally{clearTimeout(timer)}})));
results.push(...rows.map(x=>({...x,slug})));await page.locator('.models').screenshot({path:out+'/photos-'+slug+'.png',timeout:15000}).catch(()=>{});await page.close();
}
}finally{await browser.close();fs.writeFileSync(out+'/remote-photos.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));if(results.length!==24||results.some(x=>!x.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
