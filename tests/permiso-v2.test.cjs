const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/calcular-permiso.js');
function render(fecha,tipo){let html;handler({query:{fecha,tipo}},{setHeader(){},status(){return this},send(v){html=v}});return html;}
for(const [date,type,total,late] of [['2026-11-25','general',19,2],['2026-11-25','mono',32,4],['2026-11-26','general',20,3],['2026-11-26','mono',34,6],['2027-03-01','general',20,3],['2027-03-01','mono',34,6]]) test(date+' '+type,()=>{const html=render(date,type);assert.ok(html.includes('<strong>'+total+' semanas</strong>'));assert.ok(html.includes('<strong>'+late+' semanas</strong>'));assert.equal(html.includes('1 de marzo de 2027'),date>='2026-11-26');});
test('invalid date',()=>assert.match(render('2026-02-30','general'),/fecha válida/));
test('unsupported historical date',()=>assert.match(render('2025-07-30','general'),/régimen transitorio/));

test('POST form and privacy headers',()=>{let html;const headers={};handler({method:'POST',body:'fecha=2026-12-03&tipo=general&objetivo=volver',query:{fecha:'2026-02-30'}},{setHeader(k,v){headers[k]=v},status(){return this},send(v){html=v}});assert.match(html,/<strong>20 semanas<\/strong>/);assert.equal(headers['Cache-Control'],'no-store');assert.equal(headers['Referrer-Policy'],'no-referrer');assert.match(html,/permiso-v3.css/);assert.doesNotMatch(html,/\?tipo=general&fecha=/);});
test('V3 form structure',()=>{const fs=require('node:fs');const html=fs.readFileSync('herramientas/calculadora-permiso-nacimiento/index.html','utf8');assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.match(html,/method="post" action="\/api\/calcular-permiso"/);assert.doesNotMatch(html,/pb-ux312-permit|main-sections-v23.css|\/analytics.js/);assert.match(html,/permiso-v3.css/);});
