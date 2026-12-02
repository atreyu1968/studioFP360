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
  assert.deepEqual(errors,[]);
  console.log('Pruebas de navegador superadas.');
 }finally{await page.screenshot({path:'browser-audit.png',fullPage:true}).catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
