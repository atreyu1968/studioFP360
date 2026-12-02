from pathlib import Path
from playwright.sync_api import sync_playwright
import json, tempfile, shutil, os, hashlib
root=Path(__file__).resolve().parents[1]
out=root/'tests/output';out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':1000})
    errors=[]
    # Container Chromium blocks file:// and network navigation. Use actual scripts in a
    # headless page with explicit storage, crypto and fullscreen test doubles.
    def page(html,storage=None):
        p=ctx.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept())
        p.expose_function('pbkdfTest',lambda raw,salt,iters:list(hashlib.pbkdf2_hmac('sha256',bytes(raw),bytes(salt),iters,32)))
        pre="""<script>window.testStorage=__STORE__;Object.defineProperty(window,'localStorage',{value:{getItem:k=>testStorage[k]??null,setItem:(k,v)=>testStorage[k]=String(v),removeItem:k=>delete testStorage[k]}});if(!crypto.subtle)Object.defineProperty(crypto,'subtle',{value:{importKey:async(_t,v)=>Array.from(v),deriveBits:async(o,v)=>Uint8Array.from(await pbkdfTest(v,Array.from(o.salt),o.iterations)).buffer}});let fsTest=null;Object.defineProperty(document,'fullscreenElement',{get:()=>fsTest});Element.prototype.requestFullscreen=async function(){fsTest=this;document.dispatchEvent(new Event('fullscreenchange'))};document.exitFullscreen=async function(){fsTest=null;document.dispatchEvent(new Event('fullscreenchange'))};</script>""".replace('__STORE__',json.dumps(storage or {}))
        p.set_content(html.replace('<head>','<head>'+pre,1));return p
    htmlStudio=(root/'index.html').read_text();p=page(htmlStudio);p.get_by_role('button',name='Configuración',exact=False).first.click()
    p.locator('#cfgName').fill('Docente Ficticio');p.locator('#cfgEmail').fill('docente@example.invalid');p.locator('#cfgModel').fill('modelo-de-prueba');p.locator('#cfgPin').fill('123987654');p.locator('#cfgPinRepeat').fill('123987654');p.locator('#cfgSave').click();p.wait_for_function("SETTINGS.pinVerifier!==null")
    assert p.evaluate("!localStorage.getItem(SETTINGS_KEY).includes('123987654') && !JSON.stringify(DB).includes(SETTINGS.pinVerifier.hash)")
    stored=p.evaluate('testStorage');p.close();p=page(htmlStudio,stored);p.wait_for_function("SETTINGS.teacherName==='Docente Ficticio'")
    assert p.evaluate("newItem().author==='Docente Ficticio' && aiForm.model==='modelo-de-prueba' && SETTINGS.pinVerifier.hash.length===64")
    p.evaluate("go('settings')");p.screenshot(path=str(out/'settings.png'),full_page=True)
    # Manual and open response roundtrip, a real HTML exported with teacher PIN.
    p.evaluate('''()=>{let c={moduleCode:'DEMO',source:'Ficticio',version:'DEMO-TEST',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CE1.a'}]};DB.curricula.DEMO=c;let x={...newItem('open_response'),id:'razonamiento1',title:'Justifica una operación',moduleCode:'DEMO',moduleName:'Módulo ficticio',ra:'RA1',ce:'CE1.a',prompt:'Razona cómo comprobar un saldo.',feedback:'Comprobación de saldo',data:{reference:'Compara con los movimientos.',maxLength:2000,rubric:[{id:'a',label:'Rigor',weight:60,levels:[{points:0,description:'No justifica'},{points:10,description:'Justifica'}]},{id:'b',label:'Claridad',weight:40,levels:[{points:0,description:'Incorrecto'},{points:5,description:'Parcial'},{points:10,description:'Claro'}]}]}};DB.items.push(x);DB.project={...clone(BASE.project),title:'Ejercicio supervisado',moduleCode:'DEMO',moduleName:'Ficticio',curriculum:c,primaryRAs:['RA1'],stages:[{...newStage('assessment'),pool:[x.id],count:1}],supervised:true,calculator:true,backupEvery:1};}''')
    assert not p.evaluate('validateProject().err'),p.evaluate('validateProject()')
    with tempfile.TemporaryDirectory() as d:
        f=Path(d)/'instrument.html'
        with p.expect_download() as di:p.evaluate("exportFormat('offline')")
        di.value.save_as(f);html=f.read_text();assert '123987654' not in html and 'docente@example.invalid' not in html and 'PBKDF2-SHA256' in html
        # PIN is injected only into pupil runtime and is not in the archived instrument.
        assert p.evaluate('!Object.hasOwn(DB.instruments.at(-1),"pinVerifier")')
        q=page(html);q.locator('#student').fill('Alumno Ficticio');q.locator('#studentId').fill('A001');q.locator('#group').fill('DEMO');q.get_by_role('button',name='Comenzar').click()
        assert q.locator('#superviseBlock').count()==1
        with q.expect_download():q.get_by_role('button',name='Descargar copia obligatoria').click()
        q.get_by_role('button',name='Activar pantalla completa').click();q.wait_for_function('!!document.fullscreenElement')
        q.locator('#guardConfirm').check();q.get_by_role('button',name='Continuar actividad').click();q.wait_for_function("!$('superviseBlock')")
        q.evaluate('document.exitFullscreen()');q.wait_for_function('S.supervision.needsPin===true')
        with q.expect_download():q.get_by_role('button',name='Descargar copia obligatoria').click()
        q.get_by_role('button',name='Activar pantalla completa').click();q.wait_for_function('!!document.fullscreenElement')
        q.locator('#guardConfirm').check();q.locator('#guardPin').fill('111111');q.get_by_role('button',name='Continuar actividad').click();q.wait_for_function("S.supervision.events.some(x=>x.kind==='pin-rechazado')")
        assert q.evaluate('S.supervision.needsPin')
        q.locator('#guardPin').fill('123987654');q.get_by_role('button',name='Continuar actividad').click();q.wait_for_function("!$('superviseBlock')")
        q.locator('[data-answer]').fill('Comparo el saldo inicial y los movimientos.');q.get_by_role('button',name='Guardar respuesta').click()
        with q.expect_download():q.get_by_role('button',name='Descargar copia obligatoria').click()
        q.locator('#guardConfirm').check();q.get_by_role('button',name='Continuar actividad').click();q.wait_for_function("!$('superviseBlock')")
        q.get_by_role('button',name='Finalizar fase').click();assert q.evaluate('S.completed')
        assert q.evaluate('results().grade===null && results().pending===1')
        with q.expect_download():q.get_by_role('button',name='Descargar copia obligatoria').click()
        q.locator('#guardConfirm').check();q.get_by_role('button',name='Acceder al informe').click();q.wait_for_function("!$('superviseBlock')")
        with q.expect_download() as di:q.evaluate('reportJSON()')
        report=json.loads(Path(di.value.path()).read_text());q.close()
        assert report['summary']['grade'] is None and report['summary']['pending']==1 and report['supervision']['final']
        assert p.evaluate('(r)=>acceptReport(r)',report)=='aceptado';assert p.evaluate('verifyReport(DB.reports.at(-1)).result.pending')==1
        assert p.evaluate('rubricQueueRows().rows.length===1 && !rubricQueueRows().rows[0].corrected')
        p.evaluate("go('evaluation')"); assert p.locator('#rubricQueue').get_by_role('button',name='Corregir',exact=True).count()==1
        p.evaluate("""()=>{window.studioDesktop={generate:async({prompt})=>{
            if(prompt.includes('Alumno Ficticio')||prompt.includes('A001'))throw Error('Datos personales no esperados');
            return {content:JSON.stringify({ratings:{a:10,b:5},note:'Propuesta IA ficticia'}),usage:{prompt_tokens:120,completion_tokens:30}};
        }}}""")
        p.evaluate("render()")
        p.locator('#rubricQueue').get_by_role('button',name='Preparar lote IA').click()
        p.get_by_role('button',name='Generar propuestas IA').click()
        p.wait_for_function("!rubricBatch.running && rubricBatch.jobs[0].state==='ready'")
        assert p.evaluate("rubricBatch.usage.prompt===120 && rubricBatch.usage.completion===30 && verifyReport(DB.reports.at(-1)).result.grade===null")
        p.get_by_role('button',name='Revisar propuesta',exact=True).click()
        assert p.locator('#rubricLevel0').input_value()=='10' and p.locator('#rubricLevel1').input_value()=='5'
        assert p.locator('#rubricNote').input_value()=='Propuesta IA ficticia'
        p.evaluate("delete window.studioDesktop")
        p.locator('#rubricNote').fill('Correcto, parcialmente claro.');p.get_by_role('button',name='Guardar corrección').click();assert p.evaluate('verifyReport(DB.reports.at(-1)).result.grade')==8
        assert p.evaluate('verifyReport(DB.reports.at(-1)).result.pending')==0
        assert p.evaluate('rubricQueueRows().rows[0].corrected && rubricQueueRows().rows[0].grade===8')
        p.evaluate("rubricQueueSet('state','corrected')");p.locator('#rubricQueue').get_by_role('button',name='Historial').click()
        assert p.get_by_text('Revisión 1 · 8,00/10 · Vigente',exact=False).count()==1
        with p.expect_download() as hdl:p.get_by_role('button',name='Exportar historial JSON').click()
        audit=json.loads(Path(hdl.value.path()).read_text());assert audit['history'][0]['ratings']=={'a':10,'b':5} and audit['reportId']==report['reportId'] and audit['history'][0]['method']=='ia-revisada' and audit['history'][0]['aiModel']=='modelo-de-prueba'
        p.evaluate("$('modal').close()")
        assert p.evaluate('verifyReport(DB.reports.at(-1)).rawResult.grade') is None
        p.evaluate("DB.evaluation.module='DEMO';DB.evaluation.group='DEMO';DB.evaluation.selected=[DB.instruments.at(-1).packageId]");assert p.evaluate('activeEvaluation().rows[0].grade')==8
        p.evaluate("render()")
        p.evaluate("showStudent('A001')")
        with p.expect_download() as di:p.get_by_role('button',name='Informe detallado PDF').click()
        pdf=Path(di.value.path()).read_bytes();assert pdf.startswith(b'%PDF-1.4') and pdf.endswith(b'%%EOF\n')
        with p.expect_download() as dz:p.get_by_role('button',name='Expediente ZIP',exact=True).click()
        import zipfile
        with zipfile.ZipFile(dz.value.path()) as z:
            assert z.testzip() is None
            names=z.namelist()
            assert 'indice.json' in names and any(n.endswith('/informe.pdf') for n in names)
            assert any(n.endswith('-original.json') for n in names)
            assert any(n.endswith('-correcciones.json') for n in names)
            index=json.loads(z.read('indice.json'))
            assert len(index['students'])==1 and index['students'][0]['studentId']=='A001'
            original=json.loads(z.read(next(n for n in names if n.endswith('-original.json'))))
            assert original==report
            saved=json.loads(z.read(next(n for n in names if n.endswith('/evaluacion.json'))))
            assert saved['result']['grade']==8 and saved['records'][0]['corrections'][0]['history'][0]['grade']==8
        p.evaluate("$('modal').close()")
    assert not errors,errors
    print('Configuración con almacenamiento simulado, autoría, PIN (PBKDF2 real con adaptador), eventos de pantalla completa simulados, copias, informe pendiente y rúbrica 8/10: OK')
    browser.close()
