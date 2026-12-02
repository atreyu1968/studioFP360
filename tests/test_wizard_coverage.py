from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, shutil, tempfile

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output';out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':1280,'height':720},accept_downloads=True)
    p=ctx.new_page();errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    f=Path(tmp)/'studio.html';shutil.copyfile(root/'index.html',f);p.goto(f.as_uri())
    p.evaluate("go('home')")
    p.get_by_role('button',name='Crear unidad individual',exact=False).click()
    p.evaluate("""()=>{const m=ADG.find(m=>m.moduleCode==='0441'&&catalogueCriteria(m).filter(c=>recommendedTypes(m,c).includes('fields')).length>=2);WIZ.catalogId=m.id;WIZ.group='TEST-ASISTENTE';WIZ.brief='Unidad ficticia, dos CE, cuatro actividades de entrenamiento, cuatro de evaluación y cuatro de examen. Dos actividades por fase al alumno; un intento y penalización 0,5.';WIZ.counts={training:'4',guided:'0',assessment:'4',exam:'4'};wizForm();wizPrepare()}""")
    assert 'nombre y apellidos del docente' in p.locator('#modalBody').inner_text().lower()
    assert p.locator('#wizPrompt').count()==0
    p.evaluate("WIZ.author='Docente ficticio';wizPrepare()")
    assert p.locator('#wizPrompt').count()==1
    proposal=p.evaluate("""()=>{const keys=wizContext().criteria.filter(c=>c.types.includes('fields')).slice(0,2).map(c=>c.key);return {title:'UD de prueba',period:'2',hours:15,criteria:keys,rows:keys.flatMap(key=>['training','assessment','exam'].map(phase=>({key,phase,type:'fields',difficulty:'media',count:2,context:'Datos ficticios'}))),exam:{count:2,minutes:60,penalty:.5},portfolio:{training:2,guided:0,assessment:2},instructions:'Resuelve cada ejercicio.'}}""")
    bad=json.loads(json.dumps(proposal));bad['rows'][0]['key']=proposal['criteria'][1]
    p.evaluate("(x)=>{WIZ.raw=JSON.stringify(x);wizParse()}",bad)
    assert 'Falta cobertura' in p.locator('#modalBody').inner_text()
    assert p.evaluate('DB.plans.length===0 && !DB.generalDraft')
    p.get_by_role('button',name='Preparar corrección',exact=True).click()
    assert 'Incidencia detectada' in p.locator('#wizPrompt').input_value()
    p.evaluate("(x)=>{WIZ.raw=JSON.stringify(x);wizParse()}",proposal)
    p.screenshot(path=str(out/'wizard-unit.png'))
    p.locator('#wizConfirm').check();p.get_by_role('button',name='Crear unidad y plan de generación',exact=True).click()
    assert p.evaluate("DB.plans.length===1 && genStats(genDraft()).target===12")
    # Simulated model supplies only content; Studio validates actual schema and context.
    p.evaluate("""()=>{let d=genDraft(),i=0;for(let r of d.rows){const items=Array.from({length:r.count},()=>{i++;return {title:'Actividad '+i,prompt:'Ejercicio distinto, calcula '+i+' + 1.',hints:r.phase==='exam'?[]:['Suma una unidad'],feedback:'Resultado '+(i+1),data:{fields:[{label:'Resultado',kind:'number',correct:i+1,tolerance:0}]},documents:[],editorial:{justification:'Practicar operaciones',objectives:'Aplicar el criterio',methodology:'Resolución individual',bibliography:'Supuesto ficticio',instructions:'Introduce el resultado',thirdParty:[]}}});const x=genReceive(d,r.id,JSON.stringify({items}),r.count);if(x.accepted!==r.count||x.errors.length)throw Error(x.errors.join('; '));r.items.forEach(q=>q.approved=true)}persist()}""")
    assert p.evaluate('genStats(genDraft()).approved===12')
    p.evaluate('genCommit()');p.wait_for_function('!DB.generalDraft && DB.generalSets?.length===1')
    assert p.evaluate('DB.items.length===12 && DB.items.every(q=>!q.editorial.revisionAccepted)')
    p.evaluate("wizInstrument(DB.generalSets[0].id,'portfolio')")
    assert p.evaluate('DB.project.stages.length===0')
    p.evaluate('genEditorial(DB.generalSets[0].id)')
    for el in ['genOriginal','genLicenseOK','genRevisionOK']:p.locator('#'+el).check()
    p.evaluate('genEditorialSave(DB.generalSets[0].id)')
    p.evaluate("wizInstrument(DB.generalSets[0].id,'portfolio')")
    assert not p.evaluate('validateProject().err'),p.evaluate('validateProject().err')
    assert p.evaluate('DB.project.stageCoverageVersion===1 && DB.project.stages.length===2')
    assert p.evaluate("""()=>{const pkg=build();return Array.from({length:100},(_,seed)=>selectedLists(pkg,seed)).every(lists=>lists.every(l=>new Set(l.map(id=>item(id).ce)).size===2))}""")
    p.evaluate("go('builder')")
    # An activity allocated to another phase remains visible and disabled.
    assert p.locator('.stage input[type=checkbox]:disabled').count()>=8
    assert 'Incluido en Entrenamiento' in p.locator('#main').inner_text()
    p.screenshot(path=str(out/'wizard-coverage.png'),full_page=True)
    original=p.evaluate('clone(DB.project)')
    p.evaluate("DB.project.stages[0].pool=DB.project.stages[0].pool.filter(id=>item(id).ce===item(DB.project.stages[0].pool[0]).ce);DB.project.stages[0].count=1")
    assert any('faltan CE' in e for e in p.evaluate('validateProject().err'))
    p.evaluate("(v)=>DB.project=v",original)
    p.evaluate("DB.project.stages.reverse()")
    assert any('anterior a la evaluación' in e for e in p.evaluate('validateProject().err'))
    p.evaluate("(v)=>DB.project=v",original)
    p.evaluate("go('bank')")
    p.get_by_role('button',name='Ver ejercicio',exact=True).first.click()
    assert p.locator('#modalBody iframe').count()==1
    assert p.evaluate('DB.items.length===12 && DB.instruments.length===0')
    p.screenshot(path=str(out/'wizard-bank-preview.png'))
    p.evaluate("$('modal').close();wizInstrument(DB.generalSets[0].id,'exam')")
    assert not p.evaluate('validateProject().err'),p.evaluate('validateProject().err')
    assert p.evaluate("DB.project.kind==='exam' && DB.project.stages[0].count===2 && DB.project.stages[0].pool.length===4 && DB.project.stages[0].penalty===.5 && DB.project.stages[0].attempts===1")
    assert p.evaluate("!DB.project.stages[0].pool.some(id=>DB.generalSets[0].rows.filter(r=>r.phase!=='exam').some(r=>r.ids.includes(id)))")
    p.evaluate("go('ai');wizStart('exam')")
    assert p.locator('#modalTitle').inner_text()=='Asistente IA · Prueba objetiva'
    # Strict decoding does not attempt to repair invented or truncated solutions.
    assert p.evaluate("""()=>{try{generationDecodeJSON('{"items":[');return false}catch(e){return e.message.includes('truncada')}}""")
    assert not errors,errors
    print('Asistentes IA (respuesta simulada), corrección de propuesta, aprobación, cobertura de 100 semillas, bloqueo de duplicados, vista previa y examen independiente: OK')
    browser.close()
