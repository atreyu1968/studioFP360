from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, shutil, tempfile

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output'
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    context=browser.new_context(accept_downloads=True,viewport={'width':1280,'height':720})
    errors=[]
    def open_page(path):
        p=context.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.goto(path.as_uri())
        return p
    # Open actual HTML files, not about:blank or simulated localStorage.
    studio=Path(tmp)/'studio.html'
    shutil.copyfile(root/'index.html',studio)
    p=open_page(studio)
    p.evaluate("loadDemo();DB.project.title='Proyecto persistente de prueba';persist()")
    assert p.evaluate("JSON.parse(localStorage.getItem(KEY)).project.title")=='Proyecto persistente de prueba'
    p.reload()
    assert p.evaluate('DB.project.title')=='Proyecto persistente de prueba'
    with p.expect_download() as di:
        p.get_by_role('button',name='Guardar proyecto',exact=True).click()
    backup=Path(tmp)/'proyecto.json'
    di.value.save_as(backup)
    p.evaluate("DB.project.title='Proyecto modificado';persist()")
    p.locator('#restore').set_input_files(str(backup))
    p.wait_for_function("DB.project.title==='Proyecto persistente de prueba'")
    p.reload()
    assert p.evaluate('DB.project.title')=='Proyecto persistente de prueba'
    p.screenshot(path=str(out/'studio-local-storage.png'))
    # Recover an unfinished activity after reloading the same local file.
    student=Path(tmp)/'alumno.html'
    shutil.copyfile(out/'portfolio.html',student)
    q=open_page(student)
    q.locator('#student').fill('Alumno ficticio')
    q.locator('#studentId').fill('LOCAL-001')
    q.locator('#group').fill('DEMO')
    q.get_by_role('button',name='Comenzar',exact=True).click()
    q.locator('[data-answer]').first.fill('600')
    q.evaluate('capture();persist()')
    state=q.evaluate('JSON.parse(localStorage.getItem(KEY))')
    assert state['studentId']=='LOCAL-001'
    assert q.evaluate('validState(S)')
    for patch in [{'current':-1},{'index':-1},{'index':100000},{'stageStarted':None},{'completed':True},{'packageId':'ajeno'}]:
        assert not q.evaluate('(patch)=>validState({...S,...patch})',patch),patch
    q.reload()
    assert q.evaluate('S.studentId')=='LOCAL-001'
    assert q.locator('[data-answer]').first.input_value()=='600'
    with q.expect_download() as di:
        q.get_by_role('button',name='Guardar copia',exact=True).click()
    progress=Path(tmp)/'progreso.json'
    di.value.save_as(progress)
    q.evaluate('localStorage.removeItem(KEY)')
    # Avoid pagehide persisting current state again before reload.
    q.evaluate('S=null')
    q.reload()
    assert q.evaluate('S===null')
    q.locator('#restore').set_input_files(str(progress))
    q.wait_for_function("S?.studentId==='LOCAL-001'")
    assert q.locator('[data-answer]').first.input_value()=='600'
    assert q.evaluate('S.reportId')==state['reportId']
    bad=json.loads(progress.read_text())
    bad['index']=-1
    bad_file=Path(tmp)/'progreso-invalido.json'
    bad_file.write_text(json.dumps(bad))
    q.locator('#restore').set_input_files(str(bad_file))
    q.wait_for_function("!$('restore').value")
    assert q.evaluate('S.index')==0
    q.screenshot(path=str(out/'alumnado-local-storage.png'))
    assert not errors,errors
    browser.close()
    print('Archivos locales: persistencia real, recarga, exportación y restauración JSON, rechazo de copias inválidas: OK')
