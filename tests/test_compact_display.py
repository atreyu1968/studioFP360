from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil

root=Path(__file__).resolve().parents[1]
out=root/'tests'/'output'
out.mkdir(parents=True,exist_ok=True)
sizes=[(1920,1080),(1536,864),(1280,720),(1097,617)]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    for w,h in sizes:
        c=browser.new_context(viewport={'width':w,'height':h})
        errors=[]
        p=c.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.set_content((root/'index.html').read_text())
        p.evaluate("loadDemo();go('bank')")
        p.locator('#sidebarToggle').click()
        assert p.locator('.layout').evaluate("(e)=>e.classList.contains('nav-collapsed')")
        assert p.locator('.sidebar').bounding_box()['width']<=60
        assert p.locator('.topbar').bounding_box()['width']<=w
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        p.screenshot(path=str(out/f'studio-{w}x{h}.png'))
        p.locator('#sidebarToggle').click()
        assert not p.locator('.layout').evaluate("(e)=>e.classList.contains('nav-collapsed')")
        p.evaluate('openEditor()')
        assert p.locator('#modal').bounding_box()['height']<=h
        p.locator('#modal > .row button').click()
        assert not p.locator('#modal').is_visible()
        with p.expect_file_chooser():
            p.get_by_role('button',name='Abrir proyecto',exact=True).click()
        with p.expect_file_chooser():
            p.get_by_role('button',name='⇧ Importar JSON',exact=True).click()
        q=c.new_page()
        q.on('pageerror',lambda e: errors.append(str(e)))
        q.on('dialog',lambda d:d.accept())
        q.set_content((out/'portfolio.html').read_text())
        q.locator('#student').fill('Alumno de prueba')
        q.locator('#studentId').fill('DEMO-13')
        q.locator('#group').fill('DEMO')
        q.evaluate('start()')
        assert q.locator('#studentNavToggle').is_visible()
        q.locator('#studentNavToggle').click()
        assert not q.locator('.layout aside').is_visible()
        assert q.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        actions=q.locator('.activity-actions')
        assert actions.evaluate("e=>getComputedStyle(e).position")== 'sticky'
        actions.scroll_into_view_if_needed()
        assert actions.bounding_box()['y']+actions.bounding_box()['height']<=h+1
        q.locator('#calcBtn').click()
        calc=q.locator('#calculator').bounding_box()
        assert q.locator('#calculator > .row').evaluate("(e)=>getComputedStyle(e).flexWrap")== 'nowrap'
        assert q.locator('.acct-journal').evaluate("(e)=>getComputedStyle(e).tableLayout")== 'fixed'
        debit=q.locator('.acct-journal thead th').nth(2).bounding_box()['width']
        credit=q.locator('.acct-journal thead th').nth(3).bounding_box()['width']
        assert abs(debit-credit)<=2,(w,h,debit,credit)
        assert calc['x']>=0 and calc['y']>=0 and calc['x']+calc['width']<=w+1 and calc['y']+calc['height']<=h+1
        q.screenshot(path=str(out/f'alumnado-{w}x{h}.png'))
        q.locator('#studentNavToggle').click()
        assert q.locator('.layout aside').is_visible()
        assert not errors,(w,h,errors)
        c.close()
    browser.close()
    print('Studio y alumnado: cuatro resoluciones lógicas, menú contraíble, ventanas y calculadora: OK')
