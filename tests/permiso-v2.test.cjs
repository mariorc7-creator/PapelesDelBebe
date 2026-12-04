const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/calcular-permiso.js');
function render(fecha,tipo){let html;handler({query:{fecha,tipo}},{setHeader(){},status(){return this},send(v){html=v}});return html;}
for(const [date,type,total,late] of [['2026-11-25','general',19,2],['2026-11-25','mono',32,4],['2026-11-26','general',20,3],['2026-11-26','mono',34,6],['2027-03-01','general',20,3],['2027-03-01','mono',34,6]]) test(date+' '+type,()=>{const html=render(date,type);assert.ok(html.includes('<strong>'+total+' semanas</strong>'));assert.ok(html.includes('<strong>'+late+' semanas</strong>'));assert.equal(html.includes('1 de marzo de 2027'),date>='2026-11-26');});
test('invalid date',()=>assert.match(render('2026-02-30','general'),/fecha válida/));
test('unsupported historical date',()=>assert.match(render('2025-07-30','general'),/régimen transitorio/));
