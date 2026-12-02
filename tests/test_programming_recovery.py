from pathlib import Path
from playwright.sync_api import sync_playwright
import json, shutil, os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':1000})
    errors=[]
    def page(html):
        p=ctx.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.set_content(html);return p
    p=page((root/'index.html').read_text())
    p.evaluate('''()=>{let c={moduleCode:'DEMO',source:'Ficticio',version:'DEMO-TEST',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CE1.a'},{ra:'RA1',ce:'CE1.b'},{ra:'RA2',ce:'CE2.a'}]};DB.curricula.DEMO=c;let p={id:'plan-test',revision:1,group:'GRUPO-TEST',year:'2026-2027',title:'Programación ficticia',moduleCode:'DEMO',moduleName:'Módulo ficticio',curriculum:c,units:[{id:'ud1',title:'Unidad mixta',period:'1',hours:10,criteria:['RA1 · CE1.a','RA2 · CE2.a']},{id:'ud2',title:'Unidad 2',period:'2',hours:10,criteria:['RA1 · CE1.b']}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true};planSave(p);DB.rosters[p.id]=[{id:'A',name:'Alumno A'},{id:'B',name:'Alumno B'}];for(let [i,k] of curriculumKeys(c).entries()){let [ra,ce]=k.split(' · ');for(let j=0;j<2;j++){let q={...newItem('numeric'),id:'q'+i+'-'+j,title:'Cálculo '+i+'-'+j,moduleCode:'DEMO',moduleName:'Módulo ficticio',unit:'',ra,ce,prompt:'Calcula 10',feedback:'Es 10',data:{correct:10,tolerance:0}};DB.items.push(q)}}planEvaluate()}''')
    assert p.evaluate('planAudit(planFor("plan-test")).missing.length')==0
    assert p.evaluate('activeEvaluation().rows.length')==2
    p.evaluate("bindPlan('plan-test','ud1','exam');DB.project.stages[0].pool=['q0-0'];DB.project.stages[0].count=1")
    assert 'faltan CE' in ' '.join(p.evaluate('validateProject().err'))
    p.evaluate("DB.project.stages[0].pool=['q0-0','q0-1','q2-0','q2-1'];DB.project.stages[0].count=2;DB.project.stages[0].random=true")
    assert not p.evaluate('validateProject().err')
    assert p.evaluate("Array.from({length:100},(_,i)=>selectedLists(build(),i)[0].map(id=>item(id).ce).sort().join(',')).every(x=>x==='CE1.a,CE2.a')")
    def archive():
        package=p.evaluate('DB.project.supervised=false;currentPackage()');p.evaluate('(id)=>{DB.evaluation.selected=[...new Set([...DB.evaluation.selected,id])]}',package['packageId']);return package
    def solve(package,sid,name,wrong=()):
        html=p.evaluate('(p)=>runtimeHTML(p,"offline")',package);q=page(html);q.locator('#student').fill(name);q.locator('#studentId').fill(sid);q.locator('#group').fill('GRUPO-TEST') if q.locator('#group').get_attribute('readonly') is None else None
        q.evaluate('start()');assert q.evaluate('S!==null');
        for j in range(q.evaluate('S.lists[0].length')):
            q.evaluate(f'nav(0,{j})');ce=q.evaluate('bank.get(S.lists[current][idx]).ce');q.locator('[data-answer]').fill('0' if ce in wrong else '10');q.evaluate('submitOne()')
        q.evaluate('closeStage()');assert q.evaluate('S.completed')
        with q.expect_download() as di:q.evaluate('reportJSON()')
        report=json.loads(Path(di.value.path()).read_text());q.close();return report
    one=archive();a=solve(one,'A','Alumno A',('CE1.a',));p.evaluate('(r)=>acceptReport(r)',a)
    p.evaluate("bindPlan('plan-test','ud2','exam');DB.project.stages[0].pool=['q1-0'];DB.project.stages[0].count=1")
    two=archive();p.evaluate('(r)=>acceptReport(r)',solve(two,'A','Alumno A'))
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='A').ces.find(c=>c.key==='RA1 · CE1.a').grade")==0
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='B').grade") is None
    # RA1 has 0 and 10; numerical mean stays 5 in both policies.
    arow="activeEvaluation().rows.find(x=>x.id==='A')"
    ra1=arow+".ras.find(x=>x.ra==='RA1')"
    assert p.evaluate(ra1+".grade")==5
    assert p.evaluate(ra1+".passed")
    assert p.evaluate("raStatus("+ra1+")")=='Superado por compensación'
    assert p.evaluate("""()=>{let cs=[{key:'a',grade:4,weight:1,complete:true},{key:'b',grade:8,weight:1,complete:true}];let a=assessRA('RA', ['a','b'],cs,true,5,false);let b=assessRA('RA',['a','b'],cs,true,5,true);return a.grade===6&&!a.passed&&a.blocked&&b.passed&&b.grade===6}""")
    p.evaluate("evalSet('allowFailedCE',false)")
    assert p.evaluate("planFor('plan-test').allowFailedCE") is False
    assert p.evaluate(ra1+".grade")==5
    assert not p.evaluate(ra1+".passed")
    assert p.evaluate(ra1+".complete")
    assert not p.evaluate(arow+".passed")
    assert p.evaluate(ra1+".failed")==['RA1 · CE1.a']
    p.evaluate("go('evaluation');showStudent('A')")
    assert p.locator('#modalBody .ra-grade.grade-failed').inner_text()=='5,00'
    assert 'CE no superados: RA1 · CE1.a' in p.locator('#modalBody').inner_text()
    p.screenshot(path=str(root/'tests/output/ra-strict.png'),full_page=True)
    p.evaluate("$('modal').close();evalSet('scope','unit');evalSet('unitId','ud2')")
    assert p.evaluate(ra1+".grade")==10
    assert not p.evaluate(ra1+".complete")
    assert p.evaluate(ra1+".pending")==['RA1 · CE1.a']
    assert not p.evaluate(ra1+".passed")
    p.evaluate("evalSet('scope','module')")
    p.evaluate("evalSet('allowFailedCE',true)")
    assert p.evaluate(ra1+".passed")
    assert p.evaluate(arow+".passed")
    p.evaluate("evalSet('allowFailedCE',false)")
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='B').ras.every(x=>!x.passed&&!x.complete&&x.grade===null&&x.failed.length===0)")
    with p.expect_download() as di:p.evaluate('exportGrades()')
    csv=Path(di.value.path()).read_text(encoding='utf-8-sig')
    assert 'RA1 estado' in csv and 'No superado · CE pendientes de superar' in csv
    p.evaluate("specialModal('A')");p.locator('#specialMax').fill('7');p.evaluate("specialCreate('A',false)");assert p.evaluate('DB.project.special.studentId')=='A';assert p.evaluate('DB.project.planning.criteria')==['RA1 · CE1.a']
    p.evaluate("DB.project.stages[0].pool=['q0-1'];DB.project.stages[0].count=1")
    recovery=archive();rep=solve(recovery,'A','Alumno A');p.evaluate('(r)=>acceptReport(r)',rep)
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='A').ces.find(c=>c.key==='RA1 · CE1.a').grade")==7
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='A').ces.find(c=>c.key==='RA1 · CE1.a').original")==0
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='A').passed")
    assert p.evaluate(ra1+".passed")
    assert p.evaluate(ra1+".failed.length")==0
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='B').grade") is None
    assert p.evaluate("(r)=>{try{verifyReport({...r,studentId:'B'});return false}catch(e){return e.message.includes('otro alumno')}}",rep)
    p.evaluate("specialModal('B',true)");p.locator('#specialMax').fill('6');p.locator('#specialMethod').select_option('scale');p.evaluate("specialCreate('B',true)");p.evaluate("DB.project.stages[0].pool=['q0-0','q1-0'];DB.project.stages[0].count=2")
    assert p.evaluate('validateProject().err.length')>0
    p.evaluate("DB.project.stages[0].pool.push('q2-0');DB.project.stages[0].count=3")
    final=archive();p.evaluate('(r)=>acceptReport(r)',solve(final,'B','Alumno B'))
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='B').grade")==6
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='B').complete")
    assert p.evaluate("activeEvaluation().rows.find(x=>x.id==='A').grade")==9
    p.evaluate("go('evaluation')");p.screenshot(path=str(root/'tests/output/recovery-evaluation.png'),full_page=True)
    p.evaluate("showStudent('A')");p.screenshot(path=str(root/'tests/output/recovery-detail.png'),full_page=True);p.evaluate("$('modal').close()")
    p.evaluate("go('planning')");p.screenshot(path=str(root/'tests/output/planning.png'),full_page=True)
    p.evaluate("go('ai');Object.assign(aiForm,{moduleCode:'DEMO',moduleName:'Módulo ficticio',unit:'Unidad mixta',ra:'RA1',ce:'CE1.a',curriculum:'Criterio ficticio',type:'numeric',author:'Equipo demo',license:'CC BY',count:1});aiMakePrompt()")
    assert p.evaluate("aiPrompt.includes('Devuelve exclusivamente JSON válido') && aiPrompt.includes('Studio asigna ID')")
    p.evaluate("""aiRaw=JSON.stringify({items:[{title:'Ejercicio IA demo',prompt:'Cálculo distinto 8+9',hints:[],feedback:'8+9=17',data:{correct:17,tolerance:0},documents:[],editorial:{justification:'Justificación',objectives:'Objetivos',methodology:'Metodología',bibliography:'Supuesto ficticio',instructions:'Suma los valores',thirdParty:[]}}]});aiParse()""")
    assert p.evaluate('aiDrafts.length')==1,p.evaluate('aiIssues')
    aid=p.evaluate('aiDrafts[0].q.id')
    assert aid.startswith('act-')
    assert p.evaluate("aiDrafts[0].q.ra===aiSpec.ra && aiDrafts[0].q.author===aiSpec.author")
    assert not p.evaluate('(id)=>Boolean(item(id))',aid)
    p.evaluate('aiReview(0,true);aiImport()')
    assert p.evaluate('(id)=>Boolean(item(id))',aid)
    p.screenshot(path=str(root/'tests/output/ai.png'),full_page=True)
    assert not errors,errors
    print('Programación mixta, selección de CE aleatoria (100 semillas), dos alumnos, recuperación individual con máximo 7, final completo con escala 6, rechazo de identidad ajena y revisión de borradores IA: OK')
    browser.close()
