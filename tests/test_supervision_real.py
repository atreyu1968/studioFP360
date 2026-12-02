from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, shutil, tempfile

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    context=browser.new_context(accept_downloads=True,viewport={'width':1280,'height':720})
    errors=[]
    def page(file):
        p=context.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.goto(file.as_uri())
        return p
    studio=Path(tmp)/'studio.html'
    shutil.copyfile(root/'index.html',studio)
    p=page(studio)
    assert p.evaluate('isSecureContext && !!crypto.subtle')
    p.evaluate("""async()=>{loadDemo();const salt='0123456789abcdef0123456789abcdef';SETTINGS.pinVerifier={algorithm:'PBKDF2-SHA256',iterations:120000,salt,hash:await derivePin('1029384756',salt)};DB.project.supervised=true;DB.project.backupEvery=1;DB.project.kind='exam';const q=item('demo-num');DB.project.curriculum={...demoCurriculum(q.moduleCode),criteria:demoCurriculum(q.moduleCode).criteria.filter(c=>c.ra===q.ra&&c.ce===q.ce)};DB.project.primaryRAs=[q.ra];DB.project.stages=[{...newStage('exam'),pool:['demo-num'],count:1}]}""")
    assert not p.evaluate('validateProject().err'),p.evaluate('validateProject()')
    with p.expect_download() as di:
        p.evaluate("exportFormat('offline')")
    student=Path(tmp)/'prueba.html'
    di.value.save_as(student)
    assert '1029384756' not in student.read_text()
    q=page(student)
    q.locator('#student').fill('Alumno ficticio')
    q.locator('#studentId').fill('REAL-TEST')
    q.locator('#group').fill('DEMO')
    q.get_by_role('button',name='Comenzar',exact=True).click()
    assert q.locator('#superviseBlock').is_visible()
    assert q.get_by_role('button',name='Continuar actividad').is_disabled()
    def backup_and_fullscreen():
        with q.expect_download():
            q.get_by_role('button',name='Descargar copia obligatoria').click()
        if not q.evaluate('!!document.fullscreenElement'):
            q.get_by_role('button',name='Activar pantalla completa').click()
            q.wait_for_function('!!document.fullscreenElement')
        q.locator('#guardConfirm').check()
    backup_and_fullscreen()
    q.get_by_role('button',name='Continuar actividad').click()
    q.wait_for_function("!$('superviseBlock')")
    q.evaluate('document.exitFullscreen()')
    q.wait_for_function('S.supervision.needsPin===true')
    assert q.locator('#superviseBlock').is_visible()
    backup_and_fullscreen()
    q.locator('#guardPin').fill('111111')
    q.get_by_role('button',name='Continuar actividad').click()
    q.wait_for_function("S.supervision.events.some(x=>x.kind==='pin-rechazado')")
    assert q.evaluate('S.supervision.needsPin')
    q.locator('#guardPin').fill('1029384756')
    q.get_by_role('button',name='Continuar actividad').click()
    q.wait_for_function("!$('superviseBlock')")
    assert q.evaluate("S.supervision.events.some(x=>x.kind==='desbloqueo-docente')")
    q.locator('[data-answer]').fill(str(q.evaluate('bank.get(S.lists[current][idx]).data.correct')))
    q.get_by_role('button',name='Guardar respuesta',exact=True).click()
    if q.locator('#superviseBlock').count():
        backup_and_fullscreen()
        q.get_by_role('button',name='Continuar actividad').click()
        q.wait_for_function("!$('superviseBlock')")
    q.get_by_role('button',name='Entregar prueba',exact=True).click()
    assert q.evaluate('S.completed')
    assert q.locator('#superviseBlock').is_visible()
    with q.expect_download():
        q.get_by_role('button',name='Descargar copia obligatoria').click()
    q.locator('#guardConfirm').check()
    q.get_by_role('button',name='Acceder al informe').click()
    q.wait_for_function("!$('superviseBlock')")
    with q.expect_download() as di:
        q.evaluate('reportJSON()')
    report=json.loads(Path(di.value.path()).read_text())
    assert report['summary']['grade']==10
    assert report['supervision']['final']
    assert p.evaluate('(r)=>acceptReport(r)',report)=='aceptado'
    assert not errors,errors
    q.screenshot(path=str(out/'supervision-real.png'))
    print('Supervisión real file://: Web Crypto, pantalla completa, salida, PIN erróneo y correcto, copias e informe final: OK')
    browser.close()
