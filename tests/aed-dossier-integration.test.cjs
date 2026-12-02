const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=n=>fs.readFileSync(path.join(__dirname,'../src',n),'utf8');
function context(){const c=vm.createContext({Intl,TextEncoder,Uint8Array,Blob});vm.runInContext(src('accounting-documents.js')+'\n'+src('professional-documents.js'),c);return c}
function input(overrides={}){return {reference:'EXP-001',seller:'Proveedor ficticio',buyer:'Cliente ficticio',date:'2026-03-01',delivery:'2026-03-02',payment:'2026-03-05',igic:7,items:[{name:'Mercancía',quantity:10,price:25,discount:10}],...overrides}}
test('expediente real: los seis documentos cumplen sus esquemas',()=>{let c=context(),d=c.proCommercialDossier(input());assert.equal(d.documents.length,6);for(const doc of d.documents)c.proDocNormalize(doc);let t=d.documents.find(x=>x.kind==='transfer');assert.equal(t.rows.length,0);assert.equal(t.issuer,'Cliente ficticio');assert.equal(t.recipient,'Proveedor ficticio');assert.equal(t.fields.importe,240.75)});
test('expediente real: coherencia de base, descuento, IGIC y pago',()=>{let c=context(),d=c.proCommercialDossier(input());assert.equal(d.teacherTotals.gross,250);assert.equal(d.teacherTotals.base,225);assert.equal(d.teacherTotals.tax,15.75);assert.equal(d.teacherTotals.total,240.75);assert.equal(d.documents.find(x=>x.kind==='bank').rows[0][2],240.75)});
test('expediente real: diario, mayor y balance cuadrados',()=>{let c=context(),m=c.proDossierAccounting(c.proCommercialDossier(input()));for(const s of m.steps)assert.equal(s.lines.reduce((a,r)=>a+r[1]-r[2],0),0);assert.equal(m.totals.debit,m.totals.credit);assert.equal(m.totals.debitBalance,m.totals.creditBalance);assert.equal(m.ledger.find(x=>x.account==='400').debitBalance,0)});
test('expediente real: IGIC cero no produce línea sin importe',()=>{let c=context(),m=c.proDossierAccounting(c.proCommercialDossier(input({igic:0})));assert.equal(m.steps[0].lines.length,2);assert.ok(!m.ledger.some(x=>x.account==='4727'))});
test('expediente real: rechazar fechas incoherentes y cantidades negativas',()=>{let c=context();assert.throws(()=>c.proCommercialDossier(input({payment:'2026-02-01'})));assert.throws(()=>c.proCommercialDossier(input({items:[{name:'Mercancía',quantity:-1,price:25,discount:0}]})))});
test('expediente real: cuatro actividades con soluciones verificables',()=>{let c=context(),s=c.proDossierSteps(c.proCommercialDossier(input()));assert.equal(s.length,4);assert.equal(s[2].fields.length,16);assert.equal(s[3].fields.length,20)});
test('expediente real: lotes sin soluciones repetidas',()=>{let c=context(),b=c.proDossierBatch(c.proCommercialDossier(input()),{training:2,guided:2,assessment:2,exam:2},['purchase','payment','ledger','trial_balance'],'media');assert.equal(b.length,8);assert.equal(new Set(b.map(x=>x.dossier.reference)).size,8);assert.equal(new Set(b.map(x=>x.dossier.teacherTotals.total)).size,8)});
test('expediente real: evaluación sin entrenamiento rechazada',()=>{let c=context();assert.throws(()=>c.proDossierBatch(c.proCommercialDossier(input()),{training:0,guided:0,assessment:1,exam:0},['purchase'],'media'))});
