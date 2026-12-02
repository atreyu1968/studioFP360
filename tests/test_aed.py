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
    # AED 1.1: formula AST is declarative and order fields are scored as complete permutations.
    advanced=p.evaluate("aedAdvancedExampleTemplate()")
    assert p.evaluate("(t)=>aedErrors(t.data).length===0",advanced)
    assert p.evaluate("(t)=>aedTests(t).every(x=>Math.abs(x.expected-x.actual)<1e-9)",advanced)
    assert '300' in p.evaluate("(t)=>editorialSolution({...newItem('aed'),...t})",advanced)
    assert p.evaluate("""(t)=>{const base=clone(t.data);base.blocks[2].expression={op:'add',left:{field:0},right:{value:5}};const variant=clone(base);variant.blocks[2].expression.right.value=8;return aedMatchesLayout(variant,base)}""",advanced)
    assert p.evaluate("""(t)=>{const base=clone(t.data);const variant=clone(base);variant.blocks[2].label='Etiqueta modificada';return !aedMatchesLayout(variant,base)}""",advanced)
    badformula=json.loads(json.dumps(advanced));badformula['data']['blocks'][-1]['expression']={'op':'eval','code':'alert(1)'}
    assert p.evaluate("(d)=>aedErrors(d).length>0",badformula['data'])
    badformula=json.loads(json.dumps(advanced));badformula['data']['blocks'][-1]['expression']={'op':'div','left':{'field':0},'right':{'field':3}}
    assert p.evaluate("(d)=>aedErrors(d).length>0",badformula['data'])
    badorder=json.loads(json.dumps(advanced));badorder['data']['fields'][3]['correct']=['receive','receive','record','archive']
    assert p.evaluate("(d)=>aedErrors(d).length>0",badorder['data'])
    assert p.evaluate("async (t)=>{const z=aedPackage(t),r=await aedReadZip(z);return same(t,r)}",advanced)
    p.evaluate("(t)=>aedPreview(t)",advanced)
    frame2=p.frame_locator('#modal iframe')
    frame2.locator('#student').fill('Alumno AED 1.1')
    frame2.locator('#studentId').fill('DEMO-02')
    frame2.locator('#group').fill('DEMO')
    frame2.get_by_role('button',name='Comenzar',exact=True).click()
    frame2.get_by_label('Precio unitario (€)',exact=True).fill('100')
    frame2.get_by_label('Unidades',exact=True).fill('3')
    frame2.get_by_label('Importe total (€)',exact=True).fill('300')
    assert frame2.locator('[data-aed-formula="2"]').inner_text()=='300,00'
    frame2.locator('[data-aed-sort]').evaluate("""list=>{
      const ol=list.querySelector('ol'),want=['receive','check','record','archive'];
      for(let i=0;i<want.length;i++){
        let guard=0;
        while(ol.children[i].dataset.orderId!==want[i]&&guard++<8){
          const target=[...ol.children].find(x=>x.dataset.orderId===want[i]);
          target.querySelector('[data-aed-move="-1"]').click();
        }
      }
    }""")
    assert frame2.locator('[data-aed-sort] input[data-acct-index]').input_value()=='["receive","check","record","archive"]'
    # Formula display updates to blank when its referenced input is cleared.
    frame2.locator('[aria-label="Precio unitario (€)"]').fill('')
    assert frame2.locator('[data-aed-formula="2"]').inner_text()=='—'
    frame2.locator('[aria-label="Precio unitario (€)"]').fill('100')
    frame2.get_by_role('button',name='Comprobar respuesta',exact=True).click()
    frame2.get_by_role('button',name='Finalizar fase',exact=True).click()
    assert frame2.locator('body').evaluate('()=>S.completed && results().grade===10')
    # AED 1.2: document block renders a printable, fillable document and shares the same correction engine.
    document=p.evaluate("aedDocumentExampleTemplate()")
    assert p.evaluate("(t)=>aedErrors(t.data).length===0",document)
    assert p.evaluate("(t)=>aedTests(t).every(x=>Math.abs(x.expected-x.actual)<1e-9)",document)
    assert p.evaluate("async (t)=>same(t,await aedReadZip(aedPackage(t)))",document)
    bad_document=json.loads(json.dumps(document));bad_document['data']['blocks'][1]['indices']=[0,0,2,3]
    assert p.evaluate("(d)=>aedErrors(d).length>0",bad_document['data'])
    p.evaluate("(t)=>aedPreview(t)",document)
    frame3=p.frame_locator('#modal iframe')
    frame3.locator('#student').fill('Alumno AED documento')
    frame3.locator('#studentId').fill('DEMO-03')
    frame3.locator('#group').fill('DEMO')
    frame3.get_by_role('button',name='Comenzar',exact=True).click()
    assert frame3.locator('.aed-document').count()==1
    assert frame3.locator('.aed-document').get_by_text('FACTURA F-2026-1202').count()==1
    frame3.get_by_label('Fecha de emisión',exact=True).fill('02/12/2026')
    frame3.get_by_label('Base imponible (€)',exact=True).fill('100')
    frame3.get_by_label('IGIC (7 %)',exact=True).fill('7')
    frame3.get_by_label('Total factura (€)',exact=True).fill('107')
    assert frame3.locator('[data-aed-formula="2"]').inner_text()=='107,00'
    frame3.get_by_role('button',name='Comprobar respuesta',exact=True).click()
    frame3.get_by_role('button',name='Finalizar fase',exact=True).click()
    assert frame3.locator('body').evaluate('()=>S.completed && results().grade===10')
    # AED 1.3: sequential business-process simulation unlocks each decision and clears downstream answers when the process is reset.
    scenario=p.evaluate("aedScenarioExampleTemplate()")
    assert p.evaluate("(t)=>aedErrors(t.data).length===0",scenario)
    assert p.evaluate("(t)=>aedTests(t).every(x=>Math.abs(x.expected-x.actual)<1e-9)",scenario)
    assert p.evaluate("async (t)=>same(t,await aedReadZip(aedPackage(t)))",scenario)
    changed=json.loads(json.dumps(scenario));changed['data']['blocks'][1]['steps'][1]['index']=0
    assert p.evaluate("(d)=>aedErrors(d).length>0",changed['data'])
    p.evaluate("(t)=>aedPreview(t)",scenario)
    frame4=p.frame_locator('#modal iframe')
    frame4.locator('#student').fill('Alumno AED simulador')
    frame4.locator('#studentId').fill('DEMO-04')
    frame4.locator('#group').fill('DEMO')
    frame4.get_by_role('button',name='Comenzar',exact=True).click()
    assert frame4.locator('[data-aed-scenario-step="0"]').is_visible()
    assert frame4.locator('[data-aed-scenario-step="1"]').is_hidden()
    first=frame4.get_by_label('¿Se ha registrado el pedido?',exact=True)
    first.select_option('No')
    assert frame4.locator('[data-aed-scenario-step="1"]').is_visible()
    assert 'Sin registro' in frame4.locator('[data-aed-scenario-feedback="0"]').inner_text()
    first.select_option('')
    assert frame4.locator('[data-aed-scenario-step="1"]').is_hidden()
    assert frame4.locator('[data-aed-scenario-step="1"] select').input_value()==''
    first.select_option('Sí')
    frame4.locator('[data-aed-scenario-step="1"]').get_by_label('¿Hay existencias suficientes?',exact=True).select_option('Sí')
    frame4.locator('[data-aed-scenario-step="2"]').get_by_label('¿Se autoriza el envío?',exact=True).select_option('Sí')
    frame4.locator('[data-aed-scenario-step="3"]').get_by_label('¿Se emite la factura?',exact=True).select_option('Sí')
    assert 'Factura emitida' in frame4.locator('[data-aed-scenario-feedback="3"]').inner_text()
    frame4.get_by_role('button',name='Comprobar respuesta',exact=True).click()
    frame4.get_by_role('button',name='Finalizar fase',exact=True).click()
    assert frame4.locator('body').evaluate('()=>S.completed && results().grade===10')
    # AED 1.4: weighted scoring and protected assessment/export.
    # Visual editing works without changing JSON manually; invalid totals do not modify the draft.
    p.evaluate("edit={...newItem('aed'),partial:false};editor()")
    for i,w in enumerate([20,20,50,10]):
        p.locator('[data-aed-weight="'+str(i)+'"]').fill(str(w))
    assert p.locator('#aedWeightTotal').inner_text()=='100 %'
    p.get_by_role('button',name='Aplicar ponderación',exact=True).click()
    assert p.evaluate("edit.partial && same(edit.data.weights,[20,20,50,10])")
    p.locator('[data-aed-weight="0"]').fill('21')
    assert p.locator('#aedWeightTotal').inner_text()=='101 %'
    p.get_by_role('button',name='Aplicar ponderación',exact=True).click()
    assert p.evaluate("same(edit.data.weights,[20,20,50,10])")
    p.get_by_role('button',name='Restablecer pesos iguales',exact=True).click()
    assert p.evaluate("edit.partial && !Object.hasOwn(edit.data,'weights')")
    weighted=p.evaluate("aedWeightedExampleTemplate()")
    assert p.evaluate("(t)=>aedTests(t).every(x=>Math.abs(x.expected-x.actual)<1e-9)",weighted)
    assert p.evaluate("(t)=>assessFraction(t,['15','100','0','Sí'])===.5 && assessFraction(t,['','','1085',''])===.5 && assessFraction({...t,partial:false},['15','100','0','Sí'])===0",weighted)
    assert p.evaluate("async(t)=>same(t,await aedReadZip(aedPackage(t)))",weighted)
    for weights in [[20,20,50,0],[20,20,50,11],[50,50],[20.5,19.5,50,10]]:
        assert p.evaluate("({t,w})=>aedErrors({...t.data,weights:w}).length>0",{'t':weighted,'w':weights})
    assert p.evaluate("(t)=>!aedMatchesLayout({...t.data,weights:[25,25,25,25]},t.data)",weighted)
    # Construct a genuine independent HTML assessment, not the catalogue demonstration.
    pack=p.evaluate("""(t)=>{
      const q={...newItem('aed'),...t,id:'aed-weighted-test',moduleCode:'0441',moduleName:'Técnica Contable',ra:'RA2',ce:'CE2.a',documents:[]};
      const st={...newStage('assessment'),pool:[q.id],count:1,attempts:1,hints:false,showSolutions:false};
      const cfg={...clone(BASE.project),coverageVersion:0,stageCoverageVersion:0,curriculum:null,planning:null,primaryRAs:[],kind:'portfolio',supervised:false,title:'Evaluación AED ponderada',stages:[st]};
      const pkg=build(cfg,[q],[]);
      return {pkg,html:runtimeHTML(pkg,'offline')};
    }""",weighted)
    path=Path(tmp)/'weighted.html';path.write_text(pack['html'],encoding='utf-8')
    learner=ctx.new_page();learner.on('pageerror',lambda e: errors.append(str(e)));learner.goto(path.as_uri())
    learner.locator('#student').fill('Alumno ponderado');learner.locator('#studentId').fill('DEMO-05');learner.locator('#group').fill('DEMO')
    learner.get_by_role('button',name='Comenzar',exact=True).click()
    learner.get_by_label('Comisión pendiente (€)',exact=True).fill('15')
    learner.get_by_label('Ingreso pendiente (€)',exact=True).fill('100')
    learner.get_by_label('Saldo ajustado (€)',exact=True).fill('0')
    learner.get_by_label('¿Coinciden los saldos?',exact=True).select_option('Sí')
    learner.get_by_role('button',name='Comprobar respuesta',exact=True).click()
    learner.get_by_role('button',name='Finalizar fase',exact=True).click()
    assert learner.evaluate("S.completed && results().grade===5")
    report=learner.evaluate("({format:'aulafp360-report',schemaVersion:'1.0',packageId:P.packageId,reportId:S.reportId,studentId:S.studentId,student:S.student,group:S.group,seed:S.seed,started:S.started,completedAt:S.completedAt,mode:MODE,lists:S.lists,entries:S.entries,closed:S.closed,summary:results(),supervision:null})")
    assert p.evaluate("(x)=>{DB.instruments.push(x.pkg);const v=verifyReport(x.report);DB.instruments.pop();return v.result.grade===5}",{'pkg':pack['pkg'],'report':report})
    learner.close()
    # Scenario decisions remain usable, but reveal no correctness before assessment submission.
    secure=p.evaluate("""(t)=>{
      const q={...newItem('aed'),...t,id:'aed-scenario-test',moduleCode:'0441',moduleName:'Técnica Contable',ra:'RA2',ce:'CE2.a',documents:[]};
      const st={...newStage('exam'),pool:[q.id],count:1,hints:false,showSolutions:false};
      const cfg={...clone(BASE.project),coverageVersion:0,stageCoverageVersion:0,curriculum:null,planning:null,primaryRAs:[],kind:'exam',supervised:false,title:'Prueba AED',stages:[st]};
      return runtimeHTML(build(cfg,[q],[]),'offline');
    }""",scenario)
    path=Path(tmp)/'secure.html';path.write_text(secure,encoding='utf-8')
    learner=ctx.new_page();learner.on('pageerror',lambda e: errors.append(str(e)));learner.goto(path.as_uri())
    learner.locator('#student').fill('Alumno examen');learner.locator('#studentId').fill('DEMO-06');learner.locator('#group').fill('DEMO')
    learner.get_by_role('button',name='Comenzar',exact=True).click()
    learner.get_by_label('¿Se ha registrado el pedido?',exact=True).select_option('No')
    assert learner.locator('[data-aed-scenario-step="1"]').is_visible()
    assert learner.locator('[data-aed-scenario-feedback="0"]').inner_text()==''
    learner.get_by_label('¿Se ha registrado el pedido?',exact=True).select_option('Sí')
    assert learner.locator('[data-aed-scenario-feedback="0"]').inner_text()==''
    learner.close()
    # Formula display is unavailable in assessment, even if a template contains the formula.
    formula_html=p.evaluate("""(t)=>{
      const q={...newItem('aed'),...t,id:'aed-formula-test',moduleCode:'0441',moduleName:'Técnica Contable',ra:'RA2',ce:'CE2.a',documents:[]};
      const st={...newStage('assessment'),pool:[q.id],count:1,hints:false,showSolutions:false};
      const cfg={...clone(BASE.project),coverageVersion:0,stageCoverageVersion:0,curriculum:null,planning:null,primaryRAs:[],kind:'portfolio',supervised:false,title:'Evaluación AED fórmula',stages:[st]};
      return runtimeHTML(build(cfg,[q],[]),'offline');
    }""",advanced)
    path=Path(tmp)/'formula-assessment.html';path.write_text(formula_html,encoding='utf-8')
    learner=ctx.new_page();learner.on('pageerror',lambda e: errors.append(str(e)));learner.goto(path.as_uri())
    learner.locator('#student').fill('Alumno fórmula');learner.locator('#studentId').fill('DEMO-07');learner.locator('#group').fill('DEMO')
    learner.get_by_role('button',name='Comenzar',exact=True).click()
    assert learner.locator('[data-aed-formula]').count()==0
    learner.get_by_label('Precio unitario (€)',exact=True).fill('100')
    learner.get_by_label('Unidades',exact=True).fill('3')
    assert learner.locator('[data-aed-formula]').count()==0
    learner.close()
    assert not errors,errors
    print('AED: prompt, validación, ZIP, catálogo, corrección parcial, estructura fija, ordenación accesible, fórmulas dinámicas documentos visuales, simuladores secuenciales, ponderación y evaluación sin ayudas: OK')
    browser.close()
