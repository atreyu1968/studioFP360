const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=n=>fs.readFileSync(path.join(__dirname,'../src',n),'utf8');
const teacher=src('studio.template.html');
const ra=teacher.slice(teacher.indexOf('function assessRA('),teacher.indexOf('function raStatus('));
const recovery=src('recovery.js');
const special=recovery.slice(recovery.indexOf('function specialGrade('),recovery.indexOf('function specialBanner('));
const key='RA1 · CEa',other='RA1 · CEb';
function ctx(){let c=vm.createContext({packageKeys:p=>p.keys,deliveryCriterion:()=>null,curriculumKeys:c=>c.criteria.map(x=>x.ra+' · '+x.ce),string:s=>typeof s==='string'&&!!s.trim(),clone:x=>JSON.parse(JSON.stringify(x)),planKey:x=>x.ra+' · '+x.ce});vm.runInContext(ra+'\n'+special+'\n'+src('unit-evaluation.js'),c);return c}
const pkgs=[{packageId:'p',kind:'portfolio',keys:[key],planning:{unitId:'u1'}},{packageId:'e',kind:'exam',keys:[key],planning:{unitId:'u1'}}];
const plan={instrumentWeights:{portfolio:60,exam:40},ceWeights:{},units:[{id:'u1',title:'Unidad 1',criteria:[key]}]};
const e={weights:{},ceWeights:{},pass:5};
function student(p=8,x=4,pending=0){return {id:'alumno',reports:new Map([...(p===null?[]:[['p',{rr:[{key,grade:p}]}]]),...(x===null?[]:[['e',{rr:[{key,grade:x,pending}]}]])]),specialReports:[]}}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9);
test('currículo: ponderación 60/40 real',()=>{let r=ctx().criterionEvidence(key,pkgs,student(),e,plan);near(r.grade,6.4);assert.equal(r.complete,true)});
test('currículo: entrega ausente no equivale a cero',()=>{let r=ctx().criterionEvidence(key,pkgs,student(8,null),e,plan);assert.equal(r.grade,8);assert.equal(r.complete,false);assert.equal(r.present,1)});
test('currículo: ninguna evidencia produce nota nula',()=>{let r=ctx().criterionEvidence(key,pkgs,student(null,null),e,plan);assert.equal(r.grade,null);assert.equal(r.complete,false)});
test('currículo: rúbrica pendiente impide cierre',()=>{let r=ctx().criterionEvidence(key,pkgs,student(8,4,1),e,plan);assert.equal(r.complete,false)});
test('currículo: cero entregado es evidencia válida',()=>{let r=ctx().criterionEvidence(key,pkgs,student(8,0),e,plan);near(r.grade,4.8);assert.equal(r.complete,true)});
test('currículo: RA incompleto no se supera con media alta',()=>{let r=ctx().assessRA('RA1',[key,other],[{key,grade:9,weight:1,complete:true}],true,5,true);assert.equal(r.passed,false);assert.equal(r.complete,false);assert.equal(r.pending[0],other)});
test('currículo: compensación de CE según configuración',()=>{let c=ctx(),a=[{key,grade:8,weight:1,complete:true},{key:other,grade:4,weight:1,complete:true}];assert.equal(c.assessRA('RA1',[key,other],a,true,5,false).passed,false);assert.equal(c.assessRA('RA1',[key,other],a,true,5,true).passed,true)});
test('currículo: media insuficiente no supera RA',()=>{let r=ctx().assessRA('RA1',[key],[{key,grade:4,weight:1,complete:true}],true,5,true);assert.equal(r.passed,false)});
test('currículo: sin catálogo confirmado no se supera RA',()=>{let r=ctx().assessRA('RA1',[key],[{key,grade:10,weight:1,complete:true}],false,5,true);assert.equal(r.passed,false)});
test('currículo: CE repetido reparte su peso entre unidades',()=>{let c=ctx(),p={units:[{id:'1',criteria:[key,other]},{id:'2',criteria:[key]}],ceWeights:{[key]:2,[other]:1}};let r=c.unitWeightRows(p);near(r[0].weight,2);near(r[1].weight,1)});
test('currículo: unidades de igual peso',()=>{let c=ctx(),p={unitWeightMode:'equal',units:[{id:'1',criteria:[key,other]},{id:'2',criteria:[key]}]};assert.equal(c.unitWeightRows(p)[0].weight,1);assert.equal(c.unitWeightRows(p)[1].weight,1)});
function attempt(grade,policy='best',maximum=10,method='cap'){return {p:{title:'Recuperación',special:{type:'recovery',policy,maximum,method}},ce:{grade},report:{completedAt:1,reportId:'rec-1'}}}
test('recuperación: mejor nota protege evidencia anterior',()=>{let r=ctx().applySpecial({grade:8,complete:true},[attempt(4)]);assert.equal(r.grade,8);assert.equal(r.history[0].accepted,false)});
test('recuperación: sustitución explícita admite nota inferior',()=>{let r=ctx().applySpecial({grade:8,complete:true},[attempt(4,'replace')]);assert.equal(r.grade,4);assert.equal(r.history[0].accepted,true)});
test('recuperación: aplicar tope o escala',()=>{let c=ctx();assert.equal(c.specialGrade(8,{maximum:5,method:'cap'}),5);assert.equal(c.specialGrade(8,{maximum:5,method:'scale'}),4)});
test('recuperación: evidencia completa sustituye una provisional',()=>{let r=ctx().applySpecial({grade:8,complete:false},[attempt(6)]);assert.equal(r.grade,6);assert.equal(r.complete,true);assert.equal(r.originalComplete,false)});
