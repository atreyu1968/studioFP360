from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil, tempfile

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1365,'height':768})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    f=Path(tmp)/'studio.html';shutil.copyfile(root/'index.html',f);page.goto(f.as_uri())
    page.get_by_role('button',name='Crear módulo completo con IA',exact=False).click()
    page.evaluate("""()=>{
      const m=ADG.find(x=>x.moduleCode==='0441');
      if(!m)throw Error('No se encuentra el módulo de prueba');
      WIZ.catalogId=m.id;wizModuleResetAssignments();
      WIZ.group='TEST MODULAR';WIZ.year='2026-2027';WIZ.author='Docente ficticio';
      WIZ.brief='Programación ficticia con una unidad, un portafolio y un examen por cada unidad. Supuestos contables y operaciones comerciales.';
      wizModuleForm();
    }""")
    default=page.evaluate("""()=>{const groups=wizModuleGroups(),specs=wizModuleSpecs();return {groups:groups.length,specs:specs.length,ok:specs.every((s,i)=>s.criteria.length===groups[i].criteria.length&&s.criteria.every(k=>groups[i].criteria.includes(k)))}}""")
    assert default['groups']>1 and default['specs']==default['groups'] and default['ok'],default
    page.evaluate("wizModuleSetMode('custom')")
    assert page.locator('#modalBody table input[type=checkbox]').count()>0
    custom=page.evaluate("""()=>{const specs=wizModuleSpecs(),all=wizModuleAllCriteria();return {count:specs.length,assigned:new Set(specs.flatMap(s=>s.criteria)).size,total:all.length,empty:specs.filter(s=>!s.criteria.length).length}}""")
    assert custom['count']==3 and custom['assigned']==custom['total'] and custom['empty']==0,custom
    first=page.evaluate("wizModuleSpecs()[0].criteria[0]")
    page.evaluate("(k)=>wizModuleToggle(1,k,true)",first)
    assert page.evaluate("(k)=>wizModuleSpecs()[1].criteria.includes(k)",first)
    first_field=page.evaluate("wizModuleContext().criteria.find(c=>c.types.includes('fields')).key")
    page.evaluate("""(k)=>{const all=wizModuleAllCriteria();WIZ.unitMode='custom';WIZ.unitCount=2;WIZ.moduleAssignments=[[k],all.filter(x=>x!==k)];wizModuleForm()}""",first_field)
    page.evaluate("importTypeTemplates(aedExampleTemplate());wizModulePrepare()")
    assert page.locator('#wizPrompt').count()==1
    assert 'exactamente 2 unidades' in page.locator('#wizPrompt').input_value()
    proposal=page.evaluate("""()=>{
      const x=wizModuleContext();
      return {units:x.specs.map((sp,i)=>{
        const rows=[];
        for(const key of sp.criteria){
          const available=x.criteria.find(c=>c.key===key).types;const type=key===x.specs[0].criteria[0]&&available.includes('fields')?'fields':available[0];
          for(const phase of ['training','assessment','exam'])rows.push({key,phase,type,difficulty:'media',count:1,context:'Supuesto ficticio de prueba'});
        }
        if(i===0&&rows.length)rows[0].type='aed';
        const n=sp.criteria.length;
        return {title:'Unidad modular '+(i+1),period:String(i===0?1:2),hours:20,criteria:sp.criteria,rows,
          portfolio:{training:n,guided:0,assessment:n},exam:{count:n,minutes:60,penalty:.5},instructions:'Resuelve las operaciones propuestas.'};
      })};
    }""")
    bad={**proposal,'units':[dict(u) for u in proposal['units']]}
    bad['units'][0]=dict(bad['units'][0]);bad['units'][0]['criteria']=bad['units'][0]['criteria'][:-1]
    rejected=page.evaluate("(x)=>{try{wizValidateModuleProposal(x,WIZ,wizModuleContext());return false}catch(e){return e.message}}",bad)
    assert 'no respeta los criterios asignados' in rejected,rejected
    page.evaluate("(x)=>{WIZ.raw=JSON.stringify(x);wizParse()}",proposal)
    page.evaluate("wizModuleSetAEDDesign(0,'aed-conciliacion-visual-1-0');wizModulePreview()")
    assert page.locator('#modalBody select option[value="aed-conciliacion-visual-1-0"]').count()==1
    assert page.locator('#modalBody select').input_value()=='aed-conciliacion-visual-1-0'
    assert page.locator('#modalTitle').inner_text()=='Asistente IA · Revisar programación modular'
    assert '4 instrumentos previstos' in page.locator('#modalBody').inner_text()
    page.locator('#wizConfirm').check()
    page.get_by_role('button',name='Crear programación y cola de generación',exact=True).click()
    assert page.evaluate("DB.plans.length===1 && DB.plans[0].units.length===2")
    assert page.evaluate("DB.generalDraft.batchTotal===2 && DB.generalDraft.batchIndex===1 && DB.generalQueue.length===1")
    assert page.evaluate("DB.generalDraft.unitId===DB.plans[0].units[0].id && DB.generalQueue[0].unitId===DB.plans[0].units[1].id")
    assert page.evaluate("DB.generalDraft.rows.every(r=>DB.plans[0].units[0].criteria.includes(r.key))")
    assert page.evaluate("DB.generalDraft.rows.find(r=>r.type==='aed').aedTemplateId==='aed-conciliacion-visual-1-0'")
    assert 'Unidad 1/2' in page.locator('#modalBody').inner_text()
    # La primera unidad combina una fila AED de referencia y filas de campos; se simula la generación y el avance automático de la cola.
    assert page.evaluate("(k)=>genDraft().rows.length===3 && genDraft().rows.filter(r=>r.key===k).length===3 && genDraft().rows.some(r=>r.type==='aed'&&r.aedTemplateId==='aed-conciliacion-visual-1-0')",first_field),page.evaluate("genDraft().rows.map(r=>({key:r.key,type:r.type,phase:r.phase}))")
    page.evaluate("""()=>{
      let d=genDraft(),i=0;
      for(const r of d.rows){
        let data=r.type==='aed'?clone(aedTemplateFor(r.aedTemplateId).data):{fields:[{label:'Resultado',kind:'number',correct:i+1,tolerance:0}]};
        const q={title:'Actividad modular '+(++i),prompt:'Resuelve el supuesto modular '+i+'.',hints:r.phase==='exam'?[]:['Revisa los datos'],feedback:'Solución razonada '+i,partial:true,data,documents:[],editorial:{justification:'Practicar el criterio',objectives:'Aplicar el criterio',methodology:'Resolución individual',bibliography:'Supuesto ficticio',instructions:'Resuelve el ejercicio',thirdParty:[]}};
        if(r.type==='aed'){const bad=clone(q);bad.data.fields[0].label='Estructura alterada';const rejected=genReceive(d,r.id,JSON.stringify({items:[bad]}),1);if(rejected.accepted!==0||!rejected.errors.some(x=>x.includes('estructura del diseño AED')))throw Error('No se rechazó la alteración del diseño AED.');}
        const out=genReceive(d,r.id,JSON.stringify({items:[q]}),1);
        if(out.accepted!==1||out.errors.length)throw Error(out.errors.join('; '));
        r.items[0].approved=true;
      }
      persist();
    }""")
    page.evaluate("genCommit()")
    page.wait_for_function("(DB.generalSets||[]).length===1 && DB.generalDraft?.batchIndex===2 && (DB.generalQueue||[]).length===0")
    assert page.evaluate("DB.generalSets[0].batchIndex===1 && DB.generalDraft.unitId===DB.plans[0].units[1].id")
    assert not errors,errors
    print('Programación modular: distribución, selección AED por unidad, estructura protegida en generación, cobertura y cola independiente: OK')
    browser.close()
