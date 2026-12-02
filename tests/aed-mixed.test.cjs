const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/aed-mixed.js'),'utf8');
function context(){
 const c=vm.createContext({blank:a=>a==null||a===''||Array.isArray(a)&&a.every(x=>x==null||x===''),assessFraction:(q,a)=>Array.isArray(a)?q.data.fields.reduce((n,f,i)=>n+(a[i]===f.correct?1:0),0)/q.data.fields.length:0,rubricValid:m=>Array.isArray(m.rubric)&&m.rubric.length>0&&m.rubric.reduce((n,r)=>n+r.weight,0)===100});
 vm.runInContext(src,c);return c
}
function activity(){return {type:'fields',data:{fields:[{correct:12},{correct:34}],mixed:{version:1,prompt:'Justifica la operación',autoWeight:70,rubric:[{weight:100}]}}}}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('mixta: parte razonada pendiente no equivale a cero',()=>{let c=context(),r=c.aedMixedResult(activity(),{automatic:[12,34],reasoning:'Justificación'},null);assert.equal(r.pending,true);assert.equal(r.score,null);close(r.earned,.7)});
test('mixta: ponderación 70/30 con rúbrica parcial',()=>{let c=context(),r=c.aedMixedResult(activity(),{automatic:[12,0],reasoning:'Justificación'},.5);assert.equal(r.pending,false);close(r.score,.5)});
test('mixta: cero docente es una corrección válida',()=>{let c=context(),r=c.aedMixedResult(activity(),{automatic:[12,34],reasoning:'Incorrecto'},0);assert.equal(r.pending,false);close(r.score,.7)});
test('mixta: razonamiento vacío no genera revisión',()=>{let c=context(),r=c.aedMixedResult(activity(),{automatic:[12,34],reasoning:'   '},null);assert.equal(r.pending,false);close(r.score,.7)});
test('mixta: razonamiento sin cálculos conserva derecho a corrección',()=>{let c=context(),r=c.aedMixedResult(activity(),{automatic:null,reasoning:'Justificación'},1);close(r.score,.3)});
test('mixta: entrega vacía tiene cero y no queda pendiente',()=>{let c=context(),r=c.aedMixedResult(activity(),null,null);assert.equal(r.pending,false);assert.equal(r.score,0)});
test('mixta: rechazar notas docentes fuera de rango',()=>{let c=context();for(const v of [-1,1.1,NaN,Infinity,'1'])assert.throws(()=>c.aedMixedResult(activity(),{automatic:[12,34],reasoning:'Texto'},v))});
test('mixta: validar ponderaciones y enunciado',()=>{let c=context(),q=activity();assert.equal(c.aedMixedErrors(q).length,0);for(const w of [0,100,-5,101,NaN]){q.data.mixed.autoWeight=w;assert.ok(c.aedMixedErrors(q).length)}q.data.mixed.autoWeight=70;q.data.mixed.prompt=' ';assert.ok(c.aedMixedErrors(q).length)});
test('mixta: el cálculo automático no muta la actividad original',()=>{let c=context(),q=activity(),before=JSON.stringify(q);assert.equal(c.aedMixedAuto(q).data.mixed,undefined);c.aedMixedResult(q,{automatic:[12,34],reasoning:'Texto'},1);assert.equal(JSON.stringify(q),before)});
test('mixta: actividad anterior sin configuración sigue siendo válida',()=>{let c=context(),q={type:'numeric',data:{correct:5,tolerance:.01}};assert.equal(c.aedMixed(q),false);assert.equal(c.aedMixedErrors(q).length,0)});
