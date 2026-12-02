from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, shutil, tempfile, zipfile

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output'/'demostracion-teb'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1280,'height':720})
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    f=Path(tmp)/'studio.html'
    shutil.copyfile(root/'index.html',f)
    p.goto(f.as_uri())
    # Synthetic validation fixture. No claims of teacher authorship, editorial or institutional certification.
    meta=p.evaluate("""()=>{
      const entry=ADG.find(m=>m.moduleCode==='0441'&&CYCLE_TYPES.every(t=>catalogueCriteria(m).some(c=>recommendedTypes(m,c).includes(t))));
      if(!entry)throw Error('No hay ficha TEB compatible');
      const curriculum=catalogueSnapshot(entry);
      const all={id:'ud-demo',title:'Registro de operaciones y ciclo contable',period:'2',hours:30,criteria:curriculumKeys(curriculum)};
      const base={id:'plan-teb-demo',revision:1,group:'DEMO-TEB',year:'2026-2027',title:'Programación TEB de demostración',moduleCode:entry.moduleCode,moduleName:entry.moduleName,curriculum,units:[all],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:80,requireAllRA:true,allowFailedCE:false};
      const criteria=Object.fromEntries(CYCLE_TYPES.map(t=>[t,cycleCompatible(base,all,t)[0]]));
      all.criteria=[...new Set(Object.values(criteria))];
      DB.curricula[base.moduleCode]=curriculum;planSave(base);
      const config={author:'Equipo de demostración (autoría docente pendiente)',month:'2026-03',tax:7,docs:true,seed:360,criteria,families:[]};
      window.demoConfig=config;
      DB.portfolioDraft=portDraftCreate(planFor(base.id),all,{...config,counts:{training:50,guided:25,assessment:100,integrated:25,exam:0}});
      return {planId:base.id,unitId:all.id,criteria,counts:DB.portfolioDraft.blocks.map(b=>[b.key,b.rows.length])};
    }""")
    assert sum(n for _,n in meta['counts'])==200
    (out/'borrador-portafolio.json').write_text(json.dumps(p.evaluate('DB.portfolioDraft'),ensure_ascii=False,indent=2))
    def commit_fixture():
        p.evaluate("DB.portfolioDraft.blocks.forEach(b=>b.rows.forEach(r=>r.approved=true))")
        p.evaluate('portCommit()')
        assert p.evaluate('!DB.portfolioDraft'),p.locator('#toast').inner_text()
        return p.evaluate('DB.portfolioSets.at(-1)')
    first=commit_fixture()
    p.evaluate("""()=>{const p=planFor('plan-teb-demo'),u=p.units[0];DB.portfolioDraft=portDraftCreate(p,u,{...demoConfig,seed:20261202,counts:{training:0,guided:0,assessment:0,integrated:25,exam:75}})}""")
    (out/'borrador-examen.json').write_text(json.dumps(p.evaluate('DB.portfolioDraft'),ensure_ascii=False,indent=2))
    second=commit_fixture()
    summary=p.evaluate("""()=>{const ids=DB.portfolioSets.flatMap(s=>s.blocks.flatMap(b=>b.ids)),items=ids.map(item);return {total:items.length,unique:new Set(items.map(portFingerprint)).size,ids:new Set(ids).size,docs:DB.documents.length,errors:items.flatMap(q=>[...validate(q),...catalogueResourceErrors(q)]),cases:new Set(items.filter(q=>q.caseId).map(q=>q.caseId)).size}}""")
    assert summary['total']==summary['unique']==summary['ids']==300,summary
    assert summary['docs']>0 and summary['cases']==3 and not summary['errors'],summary
    # Export bank with pending editorial declarations before any fixture-only approvals.
    for s,name in [(first,'banco-portafolio-docente.zip'),(second,'banco-examen-docente.zip')]:
        with p.expect_download() as di:
            p.evaluate('(id)=>portExportSet(id)',s['id'])
        di.value.save_as(out/name)
        with zipfile.ZipFile(out/name) as z:
            assert z.testzip() is None
            assert z.read('guia-soluciones.pdf').startswith(b'%PDF')
            assert z.read('instrucciones.pdf').startswith(b'%PDF')
            bank=json.loads(z.read('actividades.json'))
            assert all(not q['editorial']['revisionAccepted'] for q in bank['items'])
    # Use the package builder on an explicit separate demonstration project, never mark
    # actual resources reviewed on behalf of a teacher. These files are previews only.
    packages=p.evaluate("""()=>{
      const plan=planFor('plan-teb-demo'),u=plan.units[0],a=DB.portfolioSets[0],b=DB.portfolioSets[1],ids=(s,k)=>s.blocks.find(x=>x.key===k).ids;
      const stage=(kind,pool,count,label)=>({...newStage(kind),pool,count,label,random:count<pool.length});
      const base={...clone(BASE.project),moduleCode:plan.moduleCode,moduleName:plan.moduleName,unit:u.title,curriculum:clone(plan.curriculum),coverageMode:'unit',planning:planSnapshot(plan,u),primaryRAs:[],pass:5,supervised:false,calculator:true};
      const portfolio=build({...base,kind:'portfolio',title:'DEMO · Portafolio TEB (revisión docente pendiente)',stages:[stage('training',ids(a,'training'),25,'Entrenamiento'),stage('guided',ids(a,'guided'),25,'Caso guiado'),stage('assessment',ids(a,'assessment'),25,'Asientos evaluables'),stage('assessment',ids(a,'integrated'),25,'Caso evaluable')]});
      const exam=build({...base,kind:'exam',title:'DEMO · Prueba objetiva TEB (revisión docente pendiente)',stages:[{...stage('exam',[...ids(b,'exam'),...ids(b,'integrated')],100,'Prueba objetiva independiente'),penalty:.5}]});
      DB.instruments.push(portfolio,exam);
      return {portfolio,exam};
    }""")
    assert sum(s['count'] for s in packages['portfolio']['stages'])==100
    assert sum(s['count'] for s in packages['exam']['stages'])==100
    assert not set(q['id'] for q in packages['portfolio']['items']) & set(q['id'] for q in packages['exam']['items'])
    for name,pkg in packages.items():
        (out/(name+'-configuracion.json')).write_text(json.dumps(pkg,ensure_ascii=False,indent=2))
        (out/(name+'-DEMO.html')).write_text(p.evaluate('(pkg)=>runtimeHTML(pkg,"offline")',pkg))
    with p.expect_download() as di:
        p.evaluate("downloadBlob('unidad-demo.zip',teachingZIP(makeTeachingPackage('plan-teb-demo','ud-demo')))")
    di.value.save_as(out/'unidad-docente-DEMO.zip')
    with zipfile.ZipFile(out/'unidad-docente-DEMO.zip') as z:
        assert z.testzip() is None
        pack=json.loads(z.read('studio-package.json'))
        assert len(pack['items'])==300 and len(pack['instruments'])==2
        assert pack['plan']['group']=='PLANTILLA'
    # A different teacher imports the whole unit into a fresh browser context.
    dest=browser.new_context(viewport={'width':1280,'height':720})
    q=dest.new_page()
    q.on('pageerror',lambda e: errors.append(str(e)))
    q.on('dialog',lambda d:d.accept())
    q.goto(f.as_uri())
    assert q.evaluate('DB.items.length')==0
    q.locator('#teachingZip').set_input_files(str(out/'unidad-docente-DEMO.zip'))
    q.wait_for_function("!!sharePending")
    q.locator('#shareGroup').fill('DEMO-IMPORTADO')
    q.locator('#shareYear').fill('2026-2027')
    q.evaluate('commitTeachingImport()')
    q.wait_for_function("DB.plans.some(p=>p.group==='DEMO-IMPORTADO')")
    restored=q.evaluate("""()=>{const p=DB.plans.find(p=>p.group==='DEMO-IMPORTADO');return {items:DB.items.length,documents:DB.documents.length,instruments:DB.instruments.filter(z=>z.planning.planId===p.id).map(z=>({kind:z.kind,count:z.stages.reduce((n,s)=>n+s.count,0),group:z.planning.group,valid:!validateProject(z,z.items,z.documents).err.length})),reports:DB.reports.length}}""")
    assert restored['items']==300 and restored['documents']==summary['docs'] and restored['reports']==0,restored
    assert len(restored['instruments'])==2 and all(z['count']==100 and z['group']=='DEMO-IMPORTADO' and z['valid'] for z in restored['instruments']),restored
    (out/'importacion-unidad.json').write_text(json.dumps(restored,ensure_ascii=False,indent=2))
    dest.close()

    # A fictional class: 20 complete submissions, four missing exams, four absent.
    # Responses are deliberately synthesized for exercising the independent grader;
    # no claim is made that a student actually solved the activities.
    evaluation=p.evaluate("""()=>{
      const plan=planFor('plan-teb-demo'),u=plan.units[0];
      DB.rosters[plan.id]=Array.from({length:28},(_,i)=>({id:'TEB-'+String(i+1).padStart(2,'0'),name:'Alumno ficticio '+String(i+1).padStart(2,'0')}));
      const packages=DB.instruments.filter(z=>z.planning?.planId===plan.id);
      for(const [i,st] of DB.rosters[plan.id].entries())for(const pkg of packages){
        if(i>=24||i>=20&&pkg.kind==='exam')continue;
        const seed=360+i,lists=selectedLists(pkg,seed),map=new Map(pkg.items.map(q=>[q.id,q]));
        const entries=lists.map((list,j)=>Object.fromEntries(list.map((id,k)=>{
          const q=map.get(id),phase=pkg.stages[j],correct=aiCanonical(q);
          let answer=q.type==='journal'?Array.from({length:q.data.rows},(_,r)=>(correct[r]||['','','']).map(String)):correct.map(String);
          const fail=i>=14&&((i+k+j)%4===0||i>=18);
          if(fail){if(q.type==='journal')answer[0][0]='99999999';else answer=answer.map(()=>'-999999999')}
          const tries=fail&&phase.kind!=='exam'?phase.attempts:1;
          return [id,{answer,tries,locked:true,history:Array.from({length:tries},()=>clone(answer)),score:stageScore(q,phase,answer,tries),hints:0}];
        })));
        const report={format:'aulafp360-report',schemaVersion:'1.0',packageId:pkg.packageId,reportId:'demo-'+st.id+'-'+pkg.kind,studentId:st.id,student:st.name,group:plan.group,seed,started:Date.now()-60000,completedAt:Date.now(),mode:'offline',lists,entries,closed:lists.map(()=>true),summary:calculateResults(pkg,lists,entries)};
        if(acceptReport(report)!=='aceptado')throw Error('Informe no incorporado');
      }
      planActive=plan.id;planEvaluate();evalSet('scope','unit');evalSet('unitId',u.id);
      const a=activeEvaluation();
      return {students:a.rows.length,reports:DB.reports.length,rows:a.rows.map(r=>({id:r.id,name:r.name,grade:r.grade,complete:r.complete,passed:r.passed,coverage:r.coverage,evidence:r.evidence}))};
    }""")
    assert evaluation['students']==28 and evaluation['reports']==44,evaluation
    assert all(r['grade'] is None for r in evaluation['rows'] if int(r['id'].split('-')[1])>=25),evaluation
    assert all(not r['complete'] for r in evaluation['rows'] if int(r['id'].split('-')[1])>=21),evaluation
    (out/'evaluacion-grupo-ficticio.json').write_text(json.dumps(evaluation,ensure_ascii=False,indent=2))
    p.screenshot(path=str(out/'evaluacion-grupo-ficticio.png'))
    for fn,name in [('exportGrades()','calificaciones-grupo-ficticio.csv'),('auditExportGroupPDF()','resumen-grupo-ficticio.pdf'),('auditExportZIP()','expediente-grupo-ficticio.zip'),('backup()','proyecto-docente-ficticio.json')]:
        with p.expect_download(timeout=120000) as di:
            p.evaluate(fn)
        di.value.save_as(out/name)
    with zipfile.ZipFile(out/'expediente-grupo-ficticio.zip') as z:
        assert z.testzip() is None
        index=json.loads(z.read('indice.json'))
        assert len(index['students'])==28
    print('Evaluación TEB ficticia: 28 alumnos, 44 informes sintéticos recalificados, ausencias, CSV, PDF y expediente: OK')

    (out/'resumen.json').write_text(json.dumps({'meta':meta,'validation':summary,'portfolio':100,'exam':100,'review':'Pendiente de revisión humana; autoría y licencia no certificadas. HTML no supervisado, solo prueba local.'},ensure_ascii=False,indent=2))
    (out/'LEEME.txt').write_text('Material ficticio de demostración generado por Studio. No distribuir para evaluación real sin revisar criterios, soluciones, documentos y autoría; configurar PIN propio y exportar nuevamente desde Studio. ZIP docente contiene soluciones. HTML de demostración no supervisado. Los informes del grupo ficticio se generan sintéticamente para probar la evaluación, no proceden de alumnado real.')
    assert not errors,errors
    print('DEMO TEB: 300 actividades distintas, portafolio 100, examen 100, tres casos completos, ZIP unidad y documentos: OK')
    browser.close()
