const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','src','accounting-cycle.js'),'utf8');
const cycleModel=new Function(src+'\nreturn cycleModel')();
test('Ciclo contable: 15000 variantes cuadradas, beneficios, pérdidas, IGIC y cierre',()=>{
 for(let seed=1;seed<=1000;seed++)for(const tax of [0,.01,7,15,100])for(const profile of ['profit','loss','mixed']){
 const m=cycleModel(seed,'2028-02',tax,profile);
 assert.equal(m.steps.length,tax===0?13:14);
 assert.equal(m.assets,m.liabilities+m.equity);
 assert.ok(m.final.every(x=>x.d===x.h));
 assert.ok(m.steps.every(s=>s.type==='journal'?s.lines.reduce((n,r)=>n+r[1]-r[2],0)===0:s.fields.length<=100));
 if(profile==='profit')assert.ok(m.result>0);
 if(profile==='loss')assert.ok(m.result<0);
 if(tax===0)assert.ok(!m.steps.some(s=>s.title.startsWith('Liquidación')));
 }
 assert.deepEqual(cycleModel(360,'2026-03',7),cycleModel(360,'2026-03',7));
 assert.throws(()=>cycleModel(0,'2026-03',7));
 assert.throws(()=>cycleModel(1,'2026-13',7));
});
