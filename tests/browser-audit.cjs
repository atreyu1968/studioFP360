const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({acceptDownloads:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 try{
  await page.goto('http://127.0.0.1:8765/index.html');
  await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
  for(const name of ['home','planning','bank','ai','docs','cases','builder','exports','evaluation','settings','help']){
   await page.locator('.nav[data-page="'+name+'"]').click();
   await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
   assert.equal(await page.evaluate(()=>page),name);
   console.log('Navegación correcta: '+name);
  }
  await page.evaluate(()=>{loadDemo();go('bank')});
  assert.ok(await page.evaluate(()=>DB.items.length>0));
  const result=await page.evaluate(()=>{
   const original=DB.items[0],q=clone(original);q.dossierPlanId='plan-test';q.dossierUnitId='ud-test';q.generationPhase='training';
   const copy=previewActivityCopy(q);
   assertCheck(copy.dossierPlanId===undefined&&copy.generationPhase===undefined,'La vista previa mantiene restricciones');
   assertCheck(q.generationPhase==='training','Mutación del original');
   function assertCheck(v,m){if(!v)throw Error(m)}
   bankPreview(original.id);
   return {id:original.id,count:DB.items.length}
  });
  await page.locator('iframe[title="Ejercicio interactivo"]').waitFor({state:'visible'});
  await page.locator('iframe[title="Ejercicio interactivo"]').contentFrame().locator('body').waitFor();
  await page.evaluate(()=>$('modal').close());
  await page.evaluate(id=>openEditor(id),result.id);
  await page.locator('#modal').waitFor({state:'visible'});
  await page.evaluate(()=>$('modal').close());
  await page.evaluate(()=>{go('docs');proDossierModal()});
  await page.locator('#dossier-reference').waitFor({state:'visible'});
  await page.getByText('Calcular vista previa docente',{exact:true}).click();
  assert.match(await page.locator('#dossier-preview').innerText(),/Vista exclusiva del docente/);
  await page.evaluate(()=>$('modal').close());
  const model=await page.evaluate(()=>{
   const d=proCommercialDossier({reference:'TEST-001',seller:'Proveedor ficticio',buyer:'Cliente ficticio',date:'2026-03-01',delivery:'2026-03-02',payment:'2026-03-05',igic:7,items:[{name:'Mercancía',quantity:10,price:25,discount:10}]});
   const accounting=proDossierAccounting(d);return {total:d.teacherTotals.total,documents:d.documents.length,balanced:accounting.totals.debit===accounting.totals.credit}
  });
  assert.equal(model.total,240.75);assert.equal(model.documents,6);assert.ok(model.balanced);
  await page.reload();await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
  assert.equal(await page.evaluate(()=>DB.items.length),result.count);
  // End-to-end: generate an actual student HTML, submit, download and import its report.
  const mixed=await page.evaluate(()=>{
   const q={...newItem('fields'),title:'Auditoría mixta',ra:'RA-TEST',ce:'CE-TEST',prompt:'Calcula los dos importes.',partial:true,data:{fields:[{label:'Base',kind:'number',correct:100,tolerance:.01},{label:'IGIC',kind:'number',correct:7,tolerance:.01}],mixed:{version:1,autoWeight:70,prompt:'Justifica la operación.',reference:'Explicación correcta del tratamiento.',maxLength:1000,rubric:[{id:'r1',label:'Rigor',weight:100,levels:[{points:0,description:'Incorrecto'},{points:5,description:'Parcial'},{points:10,description:'Completo'}]}]}}};
   const st={...newStage('exam'),pool:[q.id],count:1};
   const p={...clone(BASE.project),title:'Auditoría E2E',kind:'exam',coverageVersion:0,supervised:false,stages:[st]};
   const pack=build(p,[q],[]);importInstrument(pack);
   return {id:q.id,packageId:pack.packageId,html:runtimeHTML(pack,'offline')};
  });
  const student=await browser.newPage({acceptDownloads:true});
  student.on('pageerror',e=>errors.push('Alumno: '+e.message));
  student.on('dialog',d=>d.accept());
  // A fresh document is essential: setContent after loading Studio retains its global lexical declarations.
  await student.route('http://127.0.0.1:8765/aed-student.html',route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:mixed.html}));
  await student.goto('http://127.0.0.1:8765/aed-student.html');
  try{await student.locator('#student').waitFor({state:'visible',timeout:10000})}catch(e){console.error('Diagnóstico alumno:',JSON.stringify({errors,body:(await student.locator('body').innerText()).slice(0,2000)}));await student.screenshot({path:'browser-audit-student.png',fullPage:true});throw e}
  await student.locator('#student').fill('Alumno ficticio');
  await student.locator('#studentId').fill('TEST-001');
  await student.locator('#group').fill('Grupo de auditoría');
  await student.getByRole('button',{name:'Comenzar',exact:true}).click();
  await student.locator('[data-acct-index="0"]').fill('100');
  await student.locator('[data-acct-index="1"]').fill('7');
  await student.locator('#aed-reasoning').fill('El impuesto se calcula sobre la base imponible.');
  await student.getByRole('button',{name:'Entregar prueba',exact:true}).click();
  const reportDownload=student.waitForEvent('download');
  await student.evaluate(()=>reportJSON());
  const download=await reportDownload;
  const report=JSON.parse(require('node:fs').readFileSync(await download.path(),'utf8'));
  assert.equal(report.summary.pending,1);
  assert.equal(report.summary.grade,null);
  const assessment=await page.evaluate(({report,id})=>{
   const accepted=acceptReport(report),before=verifyReport(report).result;
   const i=DB.reports.findIndex(r=>r.reportId===report.reportId);
   const original=JSON.stringify(DB.reports[i]);
   openCorrection(i,0,id);
   $('rubricLevel0').value='5';$('rubricNote').value='Corrección de auditoría';saveCorrection();
   const after=verifyReport(DB.reports[i]).result;
   return {accepted,before,after,unchanged:original===JSON.stringify(DB.reports[i]),duplicate:acceptReport(report)};
  },{report,id:mixed.id});
  assert.equal(assessment.accepted,'aceptado');
  assert.equal(assessment.before.pending,1);
  assert.equal(assessment.after.pending,0);
  assert.ok(Math.abs(assessment.after.grade-8.5)<1e-8);
  assert.ok(Math.abs(assessment.after.rr[0].grade-8.5)<1e-8);
  assert.equal(assessment.unchanged,true);
  assert.equal(assessment.duplicate,'duplicado');
  // A modified grade or a modified history must never replace a genuine report.
  const tamper=await page.evaluate(({report,id})=>{
   const rejects=x=>{try{verifyReport(x);return false}catch{return true}};
   const score=clone(report);score.entries[0][id].score=.99;
   const history=clone(report);history.entries[0][id].history[0].reasoning='Respuesta alterada';
   const summary=clone(report);summary.summary.grade=10;
   const foreign=clone(report);foreign.packageId='unknown-instrument-test';
   return [rejects(score),rejects(history),rejects(summary),rejects(foreign)];
  },{report,id:mixed.id});
  assert.deepEqual(tamper,[true,true,true,true]);
  // Persist the completed student session and recover its original evidence.
  await student.reload();
  await student.waitForFunction(()=>typeof S!=='undefined'&&S?.completed===true);
  assert.equal(await student.evaluate(()=>S.reportId),report.reportId);
  assert.equal(await student.evaluate(id=>S.entries[0][id].answer.reasoning,mixed.id),report.entries[0][mixed.id].answer.reasoning);
  const reopened=student.waitForEvent('download');
  await student.evaluate(()=>reportJSON());
  const recovered=JSON.parse(require('node:fs').readFileSync(await (await reopened).path(),'utf8'));
  assert.deepEqual(recovered,report);
  console.log('E2E: cuatro manipulaciones rechazadas y entrega recuperada tras recarga.');
  await student.close();
  console.log('E2E: entrega mixta, rúbrica, nota 8.50, evidencia intacta y duplicado rechazado.');
  // Complete teaching package round trip with real plan, instrument, documents and bank.
  const share=await page.evaluate(async()=>{
   const p={id:'audit-share-source',revision:1,group:'Origen ficticio',year:'2026-2027',title:'Programación de prueba',moduleCode:'TESTZIP',moduleName:'Módulo ficticio',curriculum:{moduleCode:'TESTZIP',source:'Datos ficticios de auditoría',version:'1',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CEa'}]},units:[{id:'audit-ud',title:'Unidad de prueba',period:'1',hours:25,criteria:['RA1 · CEa']}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
   const u=p.units[0];planSave(p);
   const doc={id:'audit-share-doc',name:'Referencia.txt',mime:'text/plain',base64:btoa('Documento ficticio')};
   // Use a supported PDF attachment rather than an arbitrary MIME type.
   doc.name='Referencia.pdf';doc.mime='application/pdf';doc.base64=btoa('%PDF-1.4\n%%EOF');
   DB.documents.push(doc);
   const make=(step)=>({...newItem('numeric'),id:'audit-share-act-'+step,title:'Paso '+step,moduleCode:p.moduleCode,moduleName:p.moduleName,ra:'RA1',ce:'CEa',unit:u.title,prompt:'Calcula el importe '+step,feedback:'Resultado esperado',data:{correct:step*10,tolerance:.01},caseId:'audit-share-case',caseTitle:'Expediente ficticio',caseIntro:'Contexto de auditoría',caseStep:step,dossierPlanId:p.id,dossierUnitId:u.id,generationPhase:'exam',documents:[doc.id]});
   const items=[make(1),make(2)];DB.items.push(...items);
   const st={...newStage('exam'),pool:items.map(q=>q.id),count:2};
   const project={...clone(BASE.project),title:'Examen de intercambio',kind:'exam',moduleCode:p.moduleCode,moduleName:p.moduleName,coverageVersion:0,supervised:false,planning:planSnapshot(p,u),stages:[st]};
   const instrument=build(project,items,[doc]);importInstrument(instrument);
   const pack=makeTeachingPackage(p.id,u.id),blob=teachingZIP(pack),decoded=await readTeachingZIP(blob);
   const before=JSON.stringify(decoded),r=importTeachingPackage(decoded,{group:'Destino ficticio',year:p.year});
   const target=planFor(r.planId),imported=DB.instruments.find(z=>z.planning?.planId===target.id);
   const copies=DB.items.filter(q=>q.dossierPlanId===target.id),again=importTeachingPackage(decoded,{targetId:target.id});
   const checked=validateProject(imported,imported.items,imported.documents);
   return {items:r.items,instruments:r.instruments,unchanged:before===JSON.stringify(decoded),template:decoded.plan.group,group:target.group,copies:copies.length,caseCount:new Set(copies.map(q=>q.caseId)).size,steps:copies.map(q=>q.caseStep),sameDoc:copies.every(q=>q.documents[0]===doc.id),sameSolution:copies.every(q=>q.data.correct===q.caseStep*10),samePhase:copies.every(q=>q.generationPhase==='exam'),valid:checked.err,repeatItems:again.items,repeatInstruments:again.instruments};
  });
  assert.equal(share.items,2);assert.equal(share.instruments,1);assert.equal(share.unchanged,true);assert.equal(share.template,'PLANTILLA');assert.equal(share.group,'Destino ficticio');assert.equal(share.copies,2);assert.equal(share.caseCount,1);assert.deepEqual(share.steps,[1,2]);assert.equal(share.sameDoc,true);assert.equal(share.sameSolution,true);assert.equal(share.samePhase,true);assert.deepEqual(share.valid,[]);assert.equal(share.repeatItems,0);assert.equal(share.repeatInstruments,0);
  console.log('E2E: unidad ZIP importada a otro grupo, expediente y solución conservados, instrumento válido y reimportación sin duplicados.');
  // Supervision: a synthetic teacher PIN and real browser downloads.
  const testPin='638247',salt='00112233445566778899aabbccddeeff';
  const verifier={algorithm:'PBKDF2-SHA256',iterations:120000,salt,hash:require('node:crypto').pbkdf2Sync(testPin,Buffer.from(salt,'hex'),120000,32,'sha256').toString('hex')};
  const guarded=await page.evaluate(verifier=>{
   const q={...newItem('numeric'),title:'Control supervisado',moduleCode:'TESTGUARD',moduleName:'Módulo ficticio',ra:'RA1',ce:'CEa',prompt:'Introduce 25.',feedback:'Resultado esperado',data:{correct:25,tolerance:.01}};
   const st={...newStage('exam'),pool:[q.id],count:1};
   const p={...clone(BASE.project),title:'Auditoría supervisada',moduleCode:q.moduleCode,moduleName:q.moduleName,kind:'exam',coverageVersion:0,supervised:true,backupEvery:1,stages:[st]};
   const pack=build(p,[q],[]);return {html:runtimeHTML(pack,'offline',verifier),id:q.id}
  },verifier);
  const supervised=await browser.newPage({acceptDownloads:true});
  supervised.on('pageerror',e=>errors.push('Supervisión: '+e.message));
  supervised.on('dialog',d=>d.accept());
  try{
   await supervised.route('http://127.0.0.1:8765/aed-supervised.html',route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:guarded.html}));
   await supervised.goto('http://127.0.0.1:8765/aed-supervised.html');
   await supervised.locator('#student').fill('Alumno supervisado ficticio');
   await supervised.locator('#studentId').fill('GUARD-001');
   await supervised.locator('#group').fill('Grupo de auditoría');
   await supervised.getByRole('button',{name:'Comenzar',exact:true}).click();
   const block=supervised.locator('#superviseBlock');
   await block.waitFor({state:'visible'});
   assert.match(await block.innerText(),/Copia inicial obligatoria/);
   assert.equal(await block.getByRole('button',{name:'Continuar actividad'}).isDisabled(),true);
   async function backup(){
    const event=supervised.waitForEvent('download');
    await block.getByRole('button',{name:'Descargar copia obligatoria'}).click();
    const d=await event;
    const state=JSON.parse(require('node:fs').readFileSync(await d.path(),'utf8'));
    await block.locator('#guardConfirm').check();return state
   }
   await backup();
   await block.getByRole('button',{name:'Activar pantalla completa'}).click();
   await supervised.waitForFunction(()=>!!document.fullscreenElement);
   await block.getByRole('button',{name:'Continuar actividad'}).click();
   await block.waitFor({state:'hidden'});
   await supervised.evaluate(()=>document.exitFullscreen());
   await block.locator('#guardPin').waitFor({state:'visible'});
   assert.equal(await supervised.evaluate(()=>S.supervision.needsPin),true);
   await backup();
   await block.getByRole('button',{name:'Activar pantalla completa'}).click();
   await supervised.waitForFunction(()=>!!document.fullscreenElement);
   await block.locator('#guardPin').fill('000000');
   await block.getByRole('button',{name:'Continuar actividad'}).click();
   await supervised.waitForFunction(()=>S.supervision.events.some(e=>e.kind==='pin-rechazado'));
   assert.equal(await supervised.evaluate(()=>S.supervision.needsPin),true);
   await block.locator('#guardPin').fill(testPin);
   await block.getByRole('button',{name:'Continuar actividad'}).click();
   await block.waitFor({state:'hidden'});
   assert.equal(await supervised.evaluate(()=>S.supervision.needsPin),false);
   await supervised.locator('#question [data-answer]').fill('25');
   await supervised.locator('#question [data-answer]').press('Tab');
   if(await block.isVisible()){await backup();await block.getByRole('button',{name:'Continuar actividad'}).click();await block.waitFor({state:'hidden'})}
   await supervised.getByRole('button',{name:'Entregar prueba',exact:true}).click();
   await block.waitFor({state:'visible'});
   assert.match(await block.innerText(),/Copia final obligatoria/);
   assert.equal(await block.getByRole('button',{name:'Acceder al informe'}).isDisabled(),true);
   const final=await backup();assert.equal(final.completed,true);
   await block.getByRole('button',{name:'Acceder al informe'}).click();
   await block.waitFor({state:'hidden'});
   const event=supervised.waitForEvent('download');await supervised.evaluate(()=>reportJSON());
   const report=JSON.parse(require('node:fs').readFileSync(await (await event).path(),'utf8'));
   assert.equal(report.summary.grade,10);assert.equal(report.supervision.final,true);
   assert.ok(report.supervision.events.some(e=>e.kind==='desbloqueo-docente'));
   console.log('E2E: copias inicial y final, pantalla completa, PIN incorrecto rechazado, autorización docente y entrega supervisada.');
  }finally{await supervised.screenshot({path:'browser-audit-supervised.png',fullPage:true}).catch(()=>{});await supervised.close()}
  // SCORM 1.2: actual runtime against a strict, persistent LMS test double.
  const scorm=await page.evaluate(()=>{
   const q={...newItem('numeric'),title:'SCORM numérico',moduleCode:'TESTSCORM',moduleName:'Módulo ficticio',ra:'RA1',ce:'CEa',prompt:'Introduce 25.',feedback:'Resultado esperado',data:{correct:25,tolerance:.01}};
   const st={...newStage('exam'),pool:[q.id],count:1};
   const p={...clone(BASE.project),title:'Auditoría SCORM',moduleCode:q.moduleCode,moduleName:q.moduleName,kind:'exam',coverageVersion:0,supervised:false,stages:[st]};
   const pack=build(p,[q],[]);return {html:runtimeHTML(pack,'scorm'),id:q.id}
  });
  const lms=await browser.newPage({acceptDownloads:true});
  lms.on('pageerror',e=>errors.push('SCORM: '+e.message));lms.on('dialog',d=>d.accept());
  try{
   await lms.addInitScript(()=>{
    const key='audit-lms:'+location.pathname,initial={'cmi.core.student_id':'LMS-001','cmi.core.student_name':'Alumno LMS ficticio','cmi.core.lesson_status':'not attempted'};
    const state=JSON.parse(sessionStorage.getItem(key)||'null')||{values:initial,calls:[]};
    let active=false;
    const save=()=>sessionStorage.setItem(key,JSON.stringify(state));
    window.auditLMS=state;
    window.API={
     LMSInitialize:()=>{if(active)return 'false';active=true;state.calls.push('initialize');save();return 'true'},
     LMSGetValue:k=>active?state.values[k]||'':'',
     LMSSetValue:(k,v)=>{if(!active||k==='cmi.suspend_data'&&v.length>4096)return 'false';state.values[k]=v;state.calls.push('set:'+k);save();return 'true'},
     LMSCommit:()=>{if(!active)return 'false';state.calls.push('commit');save();return 'true'},
     LMSFinish:()=>{if(!active)return 'false';active=false;state.calls.push('finish');save();return 'true'}
    };
   });
   await lms.route('http://127.0.0.1:8765/aed-scorm.html',route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:scorm.html}));
   await lms.goto('http://127.0.0.1:8765/aed-scorm.html');
   assert.equal(await lms.locator('#student').inputValue(),'Alumno LMS ficticio');
   assert.equal(await lms.locator('#studentId').inputValue(),'LMS-001');
   await lms.locator('#group').fill('Grupo de auditoría');
   await lms.getByRole('button',{name:'Comenzar',exact:true}).click();
   await lms.locator('#question [data-answer]').fill('25');
   await lms.locator('#question [data-answer]').press('Tab');
   await lms.evaluate(()=>{capture();persist()});
   const prior=await lms.evaluate(()=>({id:S.reportId,values:auditLMS.values}));
   assert.equal(prior.values['cmi.core.lesson_status'],'incomplete');assert.ok(prior.values['cmi.suspend_data'].length<=4096);
   // Remove local state before reopening so recovery genuinely uses LMS data.
   await lms.evaluate(()=>{window.addEventListener('pagehide',()=>localStorage.removeItem(KEY),{once:true})});
   await lms.reload();
   await lms.waitForFunction(()=>S?.reportId);
   assert.equal(await lms.evaluate(()=>S.reportId),prior.id);
   assert.equal(await lms.locator('#question [data-answer]').inputValue(),'25');
   await lms.getByRole('button',{name:'Entregar prueba',exact:true}).click();
   const final=await lms.evaluate(()=>({values:auditLMS.values,calls:auditLMS.calls,completed:S.completed}));
   assert.equal(final.completed,true);assert.equal(final.values['cmi.core.score.raw'],'100');assert.equal(final.values['cmi.core.score.min'],'0');assert.equal(final.values['cmi.core.score.max'],'100');assert.equal(final.values['cmi.core.lesson_status'],'passed');assert.equal(final.values['cmi.core.exit'],'');assert.ok(final.calls.includes('commit'));assert.ok(final.calls.includes('finish'));
   console.log('E2E: SCORM inicializado, progreso restaurado desde LMS, nota 100/100 y estado passed registrados.');
   // A second SCO contains a mixed activity. Its manual grade must not be sent prematurely.
   const pendingHTML=await page.evaluate(packageId=>{
    const p=DB.instruments.find(x=>x.packageId===packageId);
    if(!p)throw Error('Instrumento mixto ausente');
    return runtimeHTML(p,'scorm')
   },mixed.packageId);
   await lms.route('http://127.0.0.1:8765/aed-scorm-pending.html',route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:pendingHTML}));
   await lms.goto('http://127.0.0.1:8765/aed-scorm-pending.html');
   await lms.locator('#group').fill('Grupo de auditoría');
   await lms.getByRole('button',{name:'Comenzar',exact:true}).click();
   await lms.locator('[data-acct-index="0"]').fill('100');
   await lms.locator('[data-acct-index="1"]').fill('7');
   await lms.locator('#aed-reasoning').fill('Justificación pendiente de corrección docente.');
   await lms.getByRole('button',{name:'Entregar prueba',exact:true}).click();
   const pending=await lms.evaluate(()=>({values:auditLMS.values,calls:auditLMS.calls,result:results(),completed:S.completed}));
   assert.equal(pending.completed,true);
   assert.equal(pending.result.pending,1);
   assert.equal(pending.result.grade,null);
   assert.equal(pending.values['cmi.core.lesson_status'],'completed');
   assert.equal(Object.hasOwn(pending.values,'cmi.core.score.raw'),false);
   assert.ok(!pending.calls.includes('set:cmi.core.score.raw'));
   assert.ok(pending.calls.includes('commit'));
   console.log('E2E: SCORM con rúbrica pendiente registra completed sin comunicar una nota definitiva.');
  }finally{await lms.close()}
  // Teacher constructor: complete CE coverage without repeats or leaking exam questions.
  const ceAudit=await page.evaluate(()=>{
   const p={id:'audit-ce-plan',revision:1,group:'Grupo ficticio CE',year:'2026-2027',title:'Programación de auditoría CE',moduleCode:'TESTCE',moduleName:'Módulo ficticio',curriculum:{moduleCode:'TESTCE',source:'Datos ficticios',version:'1',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CEa'},{ra:'RA1',ce:'CEb'}]},units:[{id:'audit-ce-unit',title:'Unidad CE',period:'1',hours:25,criteria:['RA1 · CEa','RA1 · CEb']}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
   planSave(p);const u=p.units[0];
   const q=(id,ce,prompt,phase)=>({...newItem('numeric'),id:'audit-ce-'+id,title:'Auditoría '+id,moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,ra:'RA1',ce,prompt,feedback:'Resultado esperado',data:{correct:25,tolerance:.01},...(phase?{generationPhase:phase}:{})});
   const items=[q('train-a','CEa','Calcula operación A','training'),q('assess-a','CEa','Resuelve operación B','assessment'),q('assess-b','CEb','Resuelve operación C','assessment'),q('exam-b','CEb','Pregunta reservada','exam'),q('duplicate-b','CEb','¡Calcula operación A!'),q('train-b','CEb','Entrena operación D','training')];
   DB.items.push(...items);
   const t={...newStage('training'),pool:[items[0].id],count:1},e={...newStage('assessment'),pool:[items[1].id,items[2].id],count:2};
   DB.project={...clone(BASE.project),title:'Portafolio CE',moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,kind:'portfolio',planning:planSnapshot(p,u),curriculum:clone(p.curriculum),coverageMode:'unit',stageCoverageVersion:1,stages:[t,e]};
   const before=stageCoverageErrors(DB.project,DB.items),suggested=stageCoverageSuggestions(t);
   persist();go('builder');return {before,suggested,train:t.id,evaluate:e.id};
  });
  assert.ok(ceAudit.before.some(e=>e.includes('CEb')));
  assert.deepEqual(ceAudit.suggested.ids,['audit-ce-train-b']);assert.deepEqual(ceAudit.suggested.uncovered,[]);
  await page.getByRole('button',{name:'Proponer actividades para CE pendientes',exact:true}).click();
  assert.match(await page.locator('#modal').innerText(),/Auditoría train-b/);
  assert.doesNotMatch(await page.locator('#modal').innerText(),/Auditoría exam-b|Auditoría duplicate-b/);
  await page.getByRole('button',{name:'Incorporar 1 actividades',exact:true}).click();
  const complete=await page.evaluate(({train,evaluate})=>{
   const t=stage(train),e=stage(evaluate),before=e.pool.slice();toggleUnit(e.id,[t.pool[0]],true);
   const pack=build(DB.project,DB.items,DB.documents);
   return {pool:t.pool,count:t.count,duplicateBlocked:same(before,e.pool),err:stageCoverageErrors(DB.project,DB.items),valid:validateProject(pack,pack.items,pack.documents).err}
  },ceAudit);
  assert.deepEqual(complete.pool,['audit-ce-train-a','audit-ce-train-b']);assert.equal(complete.count,2);assert.equal(complete.duplicateBlocked,true);assert.deepEqual(complete.err,[]);assert.deepEqual(complete.valid,[]);
  console.log('E2E constructor: cobertura por fase completada con revisión docente, duplicados y preguntas de examen excluidos.');
  // Prepare all instruments of a plan without replacing the active constructor.
  const batchAudit=await page.evaluate(()=>{
   const p=planFor('audit-ce-plan'),u=p.units[0];
   const reviewed=q=>{q.author='Docente ficticio';q.editorial={...editorialDefaults(),originality:true,licenseAccepted:true,revisionAccepted:true,justification:'Justificación ficticia',objectives:'Objetivos ficticios',methodology:'Metodología ficticia',bibliography:'Fuente ficticia',instructions:'Instrucciones ficticias'};return q};
   const examA=reviewed({...clone(item('audit-ce-exam-b')),id:'audit-ce-exam-a',ce:'CEa',title:'Examen A',prompt:'Pregunta de examen A'});
   DB.items.push(examA);
   const ids=['audit-ce-train-a','audit-ce-train-b','audit-ce-assess-a','audit-ce-assess-b','audit-ce-exam-a','audit-ce-exam-b'];ids.forEach(id=>reviewed(item(id)));
   p.units.push({id:'audit-ce-pending',title:'Unidad sin banco',period:'2',hours:10,criteria:['RA1 · CEa']});p.revision++;
   const set={id:'audit-ce-batch-set',planId:p.id,unitId:u.id,title:u.title,moduleCode:p.moduleCode,author:'Docente ficticio',rows:ids.map(id=>({phase:item(id).generationPhase,ids:[id],count:1})),wizard:{selection:{training:2,guided:0,assessment:2,exam:2},penalty:.25,minutes:20,instructions:'Instrucciones ficticias'}};
   DB.generalSets=(DB.generalSets||[]).concat(set);
   const rows=planBatchRows(p.id);
   const original=JSON.stringify(DB.project),archive=DB.instruments.length;
   let refused=false;try{planBatchArchive(p.id,[{unitId:u.id,kind:'portfolio'},{unitId:'audit-ce-pending',kind:'exam'}])}catch{refused=true}
   const unchanged=DB.instruments.length===archive;
   const result=planBatchArchive(p.id,[{unitId:u.id,kind:'portfolio'},{unitId:u.id,kind:'exam'}]);
   const again=planBatchRows(p.id);
   return {ready:rows.filter(r=>r.ready).length,pending:rows.filter(r=>!r.ready).length,refused,unchanged,sameConstructor:original===JSON.stringify(DB.project),archived:DB.instruments.length-archive,counts:result.packs.map(p=>p.stages.reduce((n,s)=>n+s.count,0)),valid:result.packs.every(p=>!validateProject(p,p.items,p.documents).err.length),zip:result.blob.size>0,again:again.filter(r=>r.ready).length};
  });
  assert.deepEqual(batchAudit,{ready:2,pending:2,refused:true,unchanged:true,sameConstructor:true,archived:2,counts:[4,2],valid:true,zip:true,again:0});
  console.log('E2E programación: dos instrumentos archivados, unidad incompleta bloqueada, constructor intacto y reejecución sin duplicados.');
  // Primary three-step teacher route, with actual catalogue metadata and JSON chat responses.
  {
  const quick=await page.evaluate(()=>{
   const m=ADG.find(m=>m.moduleCode==='0441'&&catalogueCriteria(m).some(c=>recommendedTypes(m,c)[0]==='journal'));
   if(!m)throw Error('Falta el criterio contable de auditoría');
   const c=catalogueCriteria(m).find(c=>recommendedTypes(m,c)[0]==='journal');
   const p={id:'audit-quick-plan',revision:1,group:'Grupo ficticio asistente',year:'2026-2027',title:'Programación de prueba',moduleCode:m.moduleCode,moduleName:m.moduleName,curriculum:catalogueSnapshot(m),units:[{id:'audit-quick-unit',title:'Unidad de prueba sencilla',period:'1',hours:25,criteria:[planKey(c)]}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
   planSave(p);go('planning');quickUnitStart(p.id,p.units[0].id);return {plan:p.id,unit:p.units[0].id,constructor:JSON.stringify(DB.project),archive:DB.instruments.length};
  });
  for(const phase of ['training','assessment','exam']){
   await page.locator('#quick-bank-'+phase).fill('2');
   await page.locator('#quick-bank-'+phase).press('Tab');
   await page.locator('#quick-pick-'+phase).fill('1');
  }
  await page.locator('#quickAuthor').fill('Docente ficticio');
  await page.locator('#quickBrief').fill('Compras sin impuestos en este supuesto ficticio de auditoría.');
  await page.getByRole('button',{name:'Continuar a generación →',exact:true}).click();
  assert.match(await page.locator('#modalTitle').innerText(),/2 de 3/);
  const draftId=await page.evaluate(()=>genDraft().id);
  for(let batch=0;batch<3;batch++){
   await page.getByRole('button',{name:'Siguiente prompt para chat externo',exact:true}).click();
   assert.match(await page.locator('#genPrompt').inputValue(),/único recuadro de código Markdown etiquetado json/);
   const payload=await page.evaluate(batch=>{
    const d=genDraft(),r=d.rows.find(r=>r.items.length<r.count);
    if(r.type!=='journal')throw Error('Tipo inesperado '+r.type);
    return JSON.stringify({items:Array.from({length:2},(_,i)=>{
     const n=137+batch*10+i,x=generationContentTemplate(r.type,r.phase==='exam');
     return {...x,title:'Compra ficticia '+n,prompt:'Registra una compra a crédito de mercaderías por '+n+' euros sin impuestos.',feedback:'Debe 600 y haber 400 por '+n+' euros.',data:{rows:4,accepted:[[['600',n,0],['400',0,n]]]}};
    })})
   },batch);
   const fence=String.fromCharCode(96).repeat(3);
   await page.locator('#genRaw').fill(fence+'json\n'+payload+'\n'+fence);
   await page.getByRole('button',{name:'Validar respuesta',exact:true}).click();
   assert.match(await page.locator('#modalTitle').innerText(),/2 de 3/);
  }
  assert.equal(await page.evaluate(()=>genStats(genDraft()).ready),6);
  await page.getByRole('button',{name:'Guardar y salir',exact:true}).click();
  await page.reload();await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
  await page.evaluate(id=>genResume(id),draftId);
  await page.getByRole('button',{name:'Revisar y aprobar en bloque',exact:true}).click();
  assert.equal(await page.locator('.gen-bulk-item').count(),6);
  await page.locator('#genBulkConfirm').check();
  await page.getByRole('button',{name:'Aprobar las seleccionadas',exact:true}).click();
  assert.equal(await page.evaluate(()=>genStats(genDraft()).approved),6);
  await page.locator('#quickEditorial').check();
  await page.getByRole('button',{name:'Preparar portafolio y prueba →',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#modalTitle').textContent.startsWith('3 de 3'));
  await page.locator('#quickSupervised').uncheck();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Descargar ambos HTML (ZIP)',exact:true}).click();
  const file=await download;assert.match(file.suggestedFilename(),/offline\.zip$/);
  const buf=require('node:fs').readFileSync(await file.path()),names=[];let pos=0;
  while(buf.readUInt32LE(pos)===0x04034b50){const size=buf.readUInt32LE(pos+18),n=buf.readUInt16LE(pos+26),x=buf.readUInt16LE(pos+28);names.push(buf.subarray(pos+30,pos+30+n).toString());pos+=30+n+x+size}
  assert.equal(names.length,2);assert.ok(names.every(n=>n.endsWith('.html')));
  const archived=await page.evaluate(({plan,archive,constructor})=>{
   const packs=DB.instruments.filter(p=>p.planning?.planId===plan);
   return {count:DB.instruments.length-archive,valid:packs.every(p=>!validateProject(p,p.items,p.documents).err.length),assigned:packs.map(p=>p.stages.reduce((n,s)=>n+s.count,0)),independent:packs.length===2&&!packs[0].items.some(q=>packs[1].items.some(x=>x.id===q.id)),constructor:constructor===JSON.stringify(DB.project)}
  },quick);
  assert.deepEqual(archived,{count:2,valid:true,assigned:[2,1],independent:true,constructor:true});
  const repeat=page.waitForEvent('download');
  await page.getByRole('button',{name:'Descargar ambos HTML (ZIP)',exact:true}).click();await repeat;
  assert.equal(await page.evaluate(()=>DB.instruments.filter(p=>p.planning?.planId==='audit-quick-plan').length),2);
  console.log('E2E asistente sencillo: cantidades, JSON de chat, reanudación, aprobación masiva y ZIP de dos instrumentos sin duplicados.');
  }
  assert.deepEqual(errors,[]);
  console.log('Pruebas de navegador superadas.');
 }finally{await page.screenshot({path:'browser-audit.png',fullPage:true}).catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
