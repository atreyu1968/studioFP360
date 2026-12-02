// Migration audit: use the actual previous RC3 build, not a hand-written old schema.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({acceptDownloads:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 try{
  await page.goto('http://127.0.0.1:8765/rc3/index.html');
  await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
  const old=await page.evaluate(()=>{
   loadDemo();
   const p={id:'migration-plan',revision:1,group:'Grupo ficticio RC3',year:'2026-2027',title:'Programación anterior',moduleCode:'MIGTEST',moduleName:'Módulo ficticio',curriculum:{moduleCode:'MIGTEST',source:'Datos ficticios',version:'1',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CEa'}]},units:[{id:'migration-unit',title:'Unidad anterior',period:'1',hours:25,criteria:['RA1 · CEa']}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
   planSave(p);
   const doc={id:'migration-document',name:'Referencia.pdf',mime:'application/pdf',base64:btoa('%PDF-1.4\n%%EOF')};DB.documents.push(doc);
   const q={...newItem('numeric'),id:'migration-activity',title:'Cálculo anterior',moduleCode:p.moduleCode,moduleName:p.moduleName,unit:p.units[0].title,ra:'RA1',ce:'CEa',prompt:'Introduce 25.',feedback:'Resultado esperado',data:{correct:25,tolerance:.01},documents:[doc.id]};
   DB.items.push(q);
   const st={...newStage('exam'),pool:[q.id],count:1};
   const project={...clone(BASE.project),title:'Examen anterior',kind:'exam',moduleCode:p.moduleCode,moduleName:p.moduleName,supervised:false,coverageVersion:0,stages:[st]};
   const pack=build(project,[q],[doc]);importInstrument(pack);persist();
   return {id:pack.packageId,html:runtimeHTML(pack,'offline')}
  });
  const student=await browser.newPage({acceptDownloads:true});student.on('dialog',d=>d.accept());
  student.on('pageerror',e=>errors.push(e.message));
  await student.route('http://127.0.0.1:8765/old-student.html',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:old.html}));
  await student.goto('http://127.0.0.1:8765/old-student.html');
  await student.locator('#student').fill('Alumno ficticio');
  await student.locator('#studentId').fill('MIG-001');
  await student.locator('#group').fill('Grupo ficticio RC3');
  await student.getByRole('button',{name:'Comenzar',exact:true}).click();
  await student.locator('#question [data-answer]').fill('25');
  await student.getByRole('button',{name:'Entregar prueba',exact:true}).click();
  const event=student.waitForEvent('download');await student.evaluate(()=>reportJSON());
  const report=JSON.parse(fs.readFileSync(await (await event).path(),'utf8'));
  assert.equal(report.summary.grade,10);
  await student.close();
  const before=await page.evaluate(r=>{if(acceptReport(r)!=='aceptado')throw Error('No se incorporó el informe RC3');persist();return JSON.parse(localStorage.getItem(KEY))},report);
  assert.ok(before.items.length>1);assert.equal(before.reports.length,1);
  // Same browser origin and storage key, different compiled application.
  await page.goto('http://127.0.0.1:8765/index.html');
  await page.waitForFunction(()=>document.querySelector('#main')?.innerText.trim().length>0);
  const after=await page.evaluate(()=>({db:JSON.parse(localStorage.getItem(KEY)),verified:verifyReport(DB.reports[0]).result}));
  for(const key of ['items','documents','plans','instruments','reports','rosters','curricula','corrections','delivery'])assert.deepEqual(after.db[key],before[key],key+' cambió durante la migración');
  assert.equal(after.verified.grade,10);
  assert.deepEqual(errors,[]);
  console.log('E2E migración RC3: banco, documentos, programación, instrumentos, entregas y nota original conservados.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
