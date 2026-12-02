const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=n=>fs.readFileSync(path.join(__dirname,'../src',n),'utf8');
const teacher=src('studio.template.html'),zipCode=teacher.slice(teacher.indexOf('const CRC='),teacher.indexOf('function downloadBlob('));
function ctx(){let c=vm.createContext({TextEncoder,TextDecoder,Uint8Array,DataView,Blob,DecompressionStream,atob,clone:x=>JSON.parse(JSON.stringify(x)),safeName:x=>x,resourcePDF:()=>new Uint8Array([37,80,68,70])});vm.runInContext(zipCode+'\n'+src('sharing.js'),c);return c}
const source={id:'plan-a'},dest={id:'plan-b'},map=new Map([['ud-a','ud-b']]);
function activity(id='act-1',step=1){return {id,caseId:'case-a',caseStep:step,dossierPlanId:'plan-a',dossierUnitId:'ud-a',generationPhase:'training',generationSet:'gen-a',documents:['doc-1'],data:{fields:[{correct:75}]}}}
test('ZIP: traslado de expediente preserva fase, documentos y solución',()=>{let c=ctx(),q=activity(),r=c.sharedScopedCopy(q,source,dest,map);assert.equal(r.dossierPlanId,'plan-b');assert.equal(r.dossierUnitId,'ud-b');assert.equal(r.generationPhase,'training');assert.equal(r.data.fields[0].correct,75);assert.equal(r.documents[0],'doc-1');assert.notEqual(r.id,q.id);assert.equal(q.dossierPlanId,'plan-a');assert.equal(r.generationSet,undefined)});
test('ZIP: identificadores estables en reimportaciones y distintos entre grupos',()=>{let c=ctx(),q=activity();assert.equal(c.sharedScopedCopy(q,source,dest,map).id,c.sharedScopedCopy(q,source,dest,map).id);assert.notEqual(c.sharedScopedCopy(q,source,dest,map).id,c.sharedScopedCopy(q,source,{id:'plan-c'},map).id)});
test('ZIP: pasos conservan expediente común y orden de selección',()=>{let c=ctx(),z={items:[activity(),activity('act-2',2)],stages:[{kind:'training',pool:['act-1','act-2']}]},r=c.sharedScopedInstrument(z,source,dest,map);assert.equal(r.items[0].caseId,r.items[1].caseId);assert.notEqual(r.items[0].id,r.items[1].id);assert.equal(r.stages[0].pool[1],r.items[1].id);assert.equal(r.items[1].caseStep,2);assert.equal(z.stages[0].pool[0],'act-1')});
test('ZIP: actividad independiente conserva identificador',()=>{let c=ctx(),q={id:'independiente',data:{correct:5}};assert.equal(JSON.stringify(c.sharedScopedCopy(q,source,dest,map)),JSON.stringify(q))});
test('ZIP: rechazar expediente de origen ajeno',()=>{let c=ctx(),q=activity();assert.throws(()=>c.sharedScopedCopy(q,{id:'otro'},dest,map),/ajeno/);assert.throws(()=>c.sharedScopedCopy(q,source,dest,new Map()),/ajeno/)});
test('ZIP: rechazar actividad ausente del instrumento',()=>{let c=ctx();assert.throws(()=>c.sharedScopedInstrument({items:[activity()],stages:[{pool:['ausente']}]},source,dest,map),/ausente/)});
test('ZIP: exportación y lectura conservan documentos y datos de actividad',async()=>{let c=ctx(),p={kind:'unit',plan:{group:'PLANTILLA'},items:[activity()],documents:[{id:'doc-1',name:'factura.pdf',base64:'JVBERg=='}],instruments:[]};let zip=c.teachingZIP(p),r=await c.readTeachingZIP(zip);assert.equal(JSON.stringify(r),JSON.stringify(p))});
test('ZIP: rechazar rutas ascendentes y dos manifiestos',async()=>{let c=ctx();await assert.rejects(c.readTeachingZIP(c.zip({'studio-package.json':'{}','../escape.txt':'x'})),/Entrada ZIP/);await assert.rejects(c.readTeachingZIP(c.zip({'studio-package.json':'{}','actividad.json':'{}'})),/No es un ZIP/)});
test('ZIP: rechazar JSON con CRC alterado',async()=>{let c=ctx(),b=new Uint8Array(await c.zip({'studio-package.json':'{"kind":"unit"}'}).arrayBuffer());b[30+'studio-package.json'.length+3]^=1;await assert.rejects(c.readTeachingZIP(new Blob([b])),/integridad/)});
