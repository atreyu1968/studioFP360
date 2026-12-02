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
  assert.deepEqual(errors,[]);
  console.log('Pruebas de navegador superadas.');
 }finally{await page.screenshot({path:'browser-audit.png',fullPage:true}).catch(()=>{});await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
