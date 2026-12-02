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
    (out/'resumen.json').write_text(json.dumps({'meta':meta,'validation':summary,'portfolio':100,'exam':100,'review':'Pendiente de revisión humana; autoría y licencia no certificadas. HTML no supervisado, solo prueba local.'},ensure_ascii=False,indent=2))
    (out/'LEEME.txt').write_text('Material ficticio de demostración generado por Studio. No distribuir para evaluación real sin revisar criterios, soluciones, documentos y autoría; configurar PIN propio y exportar nuevamente desde Studio. ZIP docente contiene soluciones. HTML de demostración no supervisado.')
    assert not errors,errors
    print('DEMO TEB: 300 actividades distintas, portafolio 100, examen 100, tres casos completos, ZIP unidad y documentos: OK')
    browser.close()
