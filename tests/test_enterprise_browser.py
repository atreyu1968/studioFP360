from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, shutil, zipfile

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    context=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':1000})
    p=context.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.set_content((root/'index.html').read_text())
    # Fixture of an already saved enterprise; use the actual catalogue and document generator.
    expected=p.evaluate("""()=>{
      const entry=ADG.find(m=>m.moduleCode==='0441'&&CYCLE_TYPES.every(t=>catalogueCriteria(m).some(c=>recommendedTypes(m,c).includes(t))));
      if(!entry)throw Error('No existe una ficha compatible con el ciclo contable');
      const c=catalogueSnapshot(entry), unit={id:'u-test',title:'Ciclo contable de prueba',period:'1',hours:30,criteria:curriculumKeys(c)};
      const plan={id:'plan-ent-test',revision:1,group:'GRUPO-TEST',year:'2026-2027',title:'Programación de prueba',moduleCode:c.moduleCode,moduleName:c.moduleName,curriculum:c,units:[unit],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true};
      DB.curricula[c.moduleCode]=c;planSave(plan);
      const config={seed:360,month:'2026-03',tax:7,rounds:2,name:'Empresa de prueba',author:'Docente de prueba',license:'CC BY-SA 4.0',employerRate:30};
      const model=entModel(config.seed,config.month,config.tax,config.rounds,config.name,config.employerRate);
      DB.enterpriseSets=[{id:'ent-browser-test',title:model.company+' · '+model.month,author:config.author,config,model,ids:[],documentRefs:{}}];
      go('cases');entCycleSetup('ent-browser-test');
      return {count:entCycleModel(model).steps.length,criteria:Object.fromEntries(CYCLE_TYPES.map(t=>[t,cycleCompatible(plan,unit,t)[0]]))};
    }""")
    assert expected['count']>12
    for kind,criterion in expected['criteria'].items():
        p.locator('#ent-cycle-'+kind).select_option(criterion)
    p.locator('#ent-cycle-mode').select_option('assessment')
    p.locator('#ent-cycle-review').check()
    await_save=p.evaluate("entCycleSave('ent-browser-test','plan-ent-test','u-test',1)")
    result=p.evaluate("""()=>{const q=DB.items.filter(x=>x.enterpriseOrigin==='ent-browser-test');return {count:q.length,valid:q.every(x=>!validate(x).length&&!catalogueResourceErrors(x).length&&assessFraction(x,aiCanonical(x))===1),noHints:q.every(x=>!x.hints.length),docs:q.every(x=>x.documents.every(id=>DB.documents.some(d=>d.id===id&&docValid(d)))),caseId:q[0]?.caseId}}""")
    assert result['count']==expected['count'],result
    assert result['valid'] and result['noHints'] and result['docs'],result
    p.screenshot(path=str(out/'enterprise-cycle.png'),full_page=True)
    with p.expect_download() as di:
        p.evaluate('(id)=>cycleExportZIP(id)',result['caseId'])
    di.value.save_as(out/'enterprise-cycle-docente.zip')
    with zipfile.ZipFile(out/'enterprise-cycle-docente.zip') as z:
        assert z.testzip() is None
        a=json.loads(z.read('actividades.json'))
        assert len(a['items'])==expected['count'] and len(a['documents'])>0
        assert z.read('guia-solucion.pdf').startswith(b'%PDF')
    with p.expect_download() as di:
        p.evaluate("entExport('ent-browser-test')")
    di.value.save_as(out/'enterprise-ledger-docente.zip')
    with zipfile.ZipFile(out/'enterprise-ledger-docente.zip') as z:
        assert z.testzip() is None
        for name in ['libro-diario.pdf','libro-mayor.pdf','balances.pdf']:
            assert z.read('contabilidad/'+name).startswith(b'%PDF')
        l=json.loads(z.read('contabilidad/solucion.json'))
        assert l['assets']==l['equityAndLiabilities']
        assert all(not a['debitBalance'] and not a['creditBalance'] for a in l['closed'])
    assert not errors,errors
    print('Empresa: conversión desde expediente guardado, currículo, corrección, documentos y ZIP contable: OK')
    browser.close()
