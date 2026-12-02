const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/general-generation.js'),'utf8');
const a='RA2 · CEa',b='RA2 · CEb';
function ctx(){let c=vm.createContext({clone:x=>JSON.parse(JSON.stringify(x)),same:(x,y)=>JSON.stringify(x)===JSON.stringify(y),string:x=>typeof x==='string'&&!!x.trim(),num:Number.isFinite,DB:{items:[],documents:[]}});vm.runInContext(src,c);return c}
function fixture(){const rows=['training','guided','assessment','exam'].flatMap(phase=>[a,b].map(key=>({key,phase,type:'fields',difficulty:'media',count:5,context:'Supuesto comercial'})));return {raw:{title:'Unidad de auditoría',period:'1',hours:25,criteria:[a,b],rows,portfolio:{training:4,guided:4,assessment:4},exam:{count:4,minutes:60,penalty:.5}},w:{mode:'unit'},x:{criteria:[a,b].map(key=>({key,types:['fields']})),counts:{training:10,guided:10,assessment:10,exam:10}}}}
function run(c,f){return c.wizValidateProposal(f.raw,f.w,f.x)}
test('asistente: cantidades exactas y cuatro fases',()=>{let f=fixture(),r=run(ctx(),f);assert.equal(r.rows.length,8);for(let k of Object.keys(f.x.counts)){assert.equal(r.counts[k],10);assert.equal(r.selection[k],4)}});
test('asistente: rechazar cantidad distinta a la solicitada',()=>{let f=fixture();f.raw.rows[0].count=6;assert.throws(()=>run(ctx(),f),/solicitaron/)});
test('asistente: exigir CE en cada fase activa',()=>{for(const phase of ['training','guided','assessment','exam']){let f=fixture();f.raw.rows.find(r=>r.phase===phase&&r.key===b).key=a;assert.throws(()=>run(ctx(),f),/cobertura/)}});
test('asistente: selección aleatoria menor que número de CE',()=>{let f=fixture();f.raw.portfolio.assessment=1;assert.throws(()=>run(ctx(),f),/cobertura/)});
test('asistente: no seleccionar más actividades que las disponibles',()=>{let f=fixture();f.raw.exam.count=11;assert.throws(()=>run(ctx(),f),/Cantidad a resolver/)});
test('asistente: impedir CE ajeno al currículo',()=>{let f=fixture();f.raw.criteria.push('RA99 · CEx');assert.throws(()=>run(ctx(),f),/criterios/)});
test('asistente: conservar los CE de la unidad existente',()=>{let f=fixture();f.x.u={criteria:[a,b],title:'Unidad existente',period:'1',hours:25};f.raw.criteria=[a];assert.throws(()=>run(ctx(),f),/conservar/)});
test('asistente: examen independiente no admite entrenamiento',()=>{let f=fixture();f.w.mode='exam';assert.throws(()=>run(ctx(),f),/Fila incompatible/)});
test('asistente: rechazar penalización superior a uno',()=>{let f=fixture();f.raw.exam.penalty=1.1;assert.throws(()=>run(ctx(),f),/penalización/)});
test('asistente: duplicados normalizados entre fases',()=>{let c=ctx(),q={id:'nuevo',moduleCode:'0441',prompt:'Calcula el IGIC.'},d={rows:[{items:[{q:{id:'previo',moduleCode:'0441',prompt:'CALCULA EL ÍGIC!'}}]}]};assert.equal(c.genDuplicate(d,q),true);assert.equal(c.genDuplicate(d,q,'previo'),false)});
test('asistente: estadísticas distinguen preparados y aprobados',()=>{let c=ctx(),r=c.genStats({rows:[{count:5,items:[{approved:true},{approved:false}]}]});assert.equal(r.target,5);assert.equal(r.ready,2);assert.equal(r.approved,1)});
test('asistente: validar solución automática mixta sin exigir la rúbrica',()=>{let c=ctx(),f=fixture(),p={moduleCode:'0441',moduleName:'Técnica Contable',curriculum:{catalogId:'cat'}},u={title:'Unidad'},d={author:'Docente',license:'CC BY-SA 4.0'},r={key:a,type:'fields',difficulty:'media',phase:'assessment',documents:[]};let q={...c.genSpec(d,r,p,u),caseId:'',hints:[],documents:[],editorial:{},data:{fields:[{correct:5}],mixed:{autoWeight:70}}};Object.assign(c,{validate:()=>[],catalogueResourceErrors:()=>[],editorialErrors:()=>[],aedMixed:q=>!!q.data.mixed,aedMixedAuto:q=>({...q,data:{fields:q.data.fields}}),aiCanonical:q=>q.data.fields.map(f=>f.correct),assessFraction:(q,answer)=>q.data.mixed?.autoWeight/100||Number(answer[0]===5)});assert.equal(c.genCheckItem(q,d,r,p,u),q);q.data.fields[0].correct=6;assert.throws(()=>c.genCheckItem(q,d,r,p,u),/respuesta automática/)});
