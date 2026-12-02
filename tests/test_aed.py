from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, os, tempfile, json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':1280,'height':720})
    p=ctx.new_page(); errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    f=Path(tmp)/'studio.html';shutil.copyfile(root/'index.html',f);p.goto(f.as_uri())
    p.evaluate("go('typeTemplates')")
    p.get_by_role('button',name='Diseñar tipo de ejercicio con IA',exact=True).click()
    p.locator('#aedBrief').fill('Diseña una conciliación bancaria visual con tabla de consulta y formulario de ajustes.')
    p.get_by_role('button',name='Preparar prompt AED',exact=True).click()
    assert 'ENCARGO DOCENTE' in p.locator('#aedPrompt').input_value()
    t=p.evaluate('aedExampleTemplate()')
    bad=json.loads(json.dumps(t));bad['data']['blocks'][-1]['indices']=[0,3]
    p.locator('#aedRaw').fill(json.dumps(bad))
    p.get_by_role('button',name='Validar definición',exact=True).click()
    assert 'índice' in p.locator('#modalBody').inner_text()
    assert p.evaluate('(DB.typeTemplates||[]).length===0')
    p.locator('#aedRaw').fill(json.dumps(t));p.get_by_role('button',name='Validar definición',exact=True).click()
    p.locator('#modal').get_by_role('button',name='Probar ejemplo',exact=True).click()
    frame=p.frame_locator('#modal iframe')
    frame.locator('#student').fill('Alumno ficticio')
    frame.locator('#studentId').fill('DEMO-01')
    frame.locator('#group').fill('DEMO')
    frame.get_by_role('button',name='Comenzar',exact=True).click()
    assert frame.get_by_text('Extracto bancario',exact=True).count()==1
    frame.get_by_label('Comisión pendiente (€)',exact=True).fill('15')
    frame.get_by_label('Ingreso pendiente (€)',exact=True).fill('100')
    frame.get_by_label('Saldo ajustado (€)',exact=True).fill('1085')
    frame.get_by_label('¿Coinciden los saldos?',exact=True).select_option('Sí')
    assert frame.locator('[data-answer]').count()==4
    frame.get_by_role('button',name='Comprobar respuesta',exact=True).click()
    runtime=p.frames[-1]
    assert runtime.evaluate('entry().locked && entry().score===1')
    frame.get_by_role('button',name='Finalizar fase',exact=True).click()
    assert runtime.evaluate('S.completed && results().grade===10')
    evidence=runtime.evaluate("({pack:P,report:{format:'aulafp360-report',schemaVersion:'1.0',packageId:P.packageId,reportId:S.reportId,studentId:S.studentId,student:S.student,group:S.group,seed:S.seed,started:S.started,completedAt:S.completedAt,mode:MODE,lists:S.lists,entries:S.entries,closed:S.closed,summary:results(),supervision:null}})")
    assert p.evaluate("(x)=>{DB.instruments.push(x.pack);const v=verifyReport(x.report);DB.instruments.pop();return v.result.grade===10}",evidence)
    p.get_by_role('button',name='Volver al diseñador',exact=True).click()
    p.get_by_role('button',name='Incorporar al catálogo',exact=True).click()
    assert p.evaluate("DB.typeTemplates.length===1 && DB.typeTemplates[0].type==='aed'")
    assert p.evaluate("async()=>{const t=aedExampleTemplate(),blob=aedPackage(t),restored=await aedReadZip(blob);return same(t,restored)&&aedTests(restored).every(x=>Math.abs(x.expected-x.actual)<1e-9)}")
    assert p.evaluate("""()=>{const q={type:'aed',data:aedExampleData(),partial:true};return assessFraction(q,['15','100','1085','Sí'])===1&&assessFraction(q,['15','100','0','Sí'])===.75&&assessFraction(q,['','','',''])===0}""")
    # Compiled learner runtime uses the same canonical field order, even when blocks reorder their indices.
    data=p.evaluate("""()=>{let d=aedExampleData();d.blocks[2].indices=[1,0];return d}""")
    assert not p.evaluate("(d)=>aedErrors(d)",data)
    assert not p.evaluate("(d)=>aedMatchesLayout(d,aedExampleData())",data)
    assert p.evaluate("""()=>{const d=aedExampleData();d.fields[0].correct=12;return aedMatchesLayout(d,aedExampleData())}""")
    assert p.evaluate("""()=>{let d=aedExampleData();d.blocks[0].script='alert(1)';return aedErrors(d).length>0}""")
    p.evaluate("edit=newItem('aed');edit.ra='RA-DEMO';edit.ce='CE-DEMO';editor();typeTemplateApply('aed-conciliacion-visual-1-0')")
    assert p.evaluate("edit.data.definition.id==='conciliacion-visual' && edit.ra==='RA-DEMO' && edit.ce==='CE-DEMO'")
    p.evaluate("$('modal').close();go('ai')")
    p.evaluate("aiForm.type='aed';render()")
    assert p.get_by_label('Diseño AED de referencia').count()==1
    assert p.evaluate("()=>{const q={type:'aed',data:aedExampleData(),partial:false};return assessFraction(q,['15','100','1085','Sí','extra'])===0}")
    assert not errors,errors
    print('AED: prompt, rechazo de índices y código, vista interactiva y recalificación docente, ZIP, catálogo, puntuación parcial y reutilización de estructura: OK')
    browser.close()
