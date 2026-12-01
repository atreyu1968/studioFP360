from pathlib import Path
from playwright.sync_api import sync_playwright
import json,zipfile,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]; out=root/'tests'/'output';out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH') or __import__('shutil').which('chromium'),headless=True,args=['--no-sandbox']); c=b.new_context(accept_downloads=True,viewport={'width':1440,'height':1000}); p=c.new_page(); errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.set_content((root/'index.html').read_text());print('initial',p.title());p.evaluate('loadDemo();DB.project.supervised=false');print('bank',p.evaluate('DB.items.length'), 'documents',p.evaluate('DB.documents.length'),'validation',p.evaluate('validateProject()'));assert p.evaluate('DB.items.length')==28;assert not p.evaluate('validateProject().err');p.screenshot(path=str(out/'studio.png'));p.evaluate("go('exports')")
 for mode,name in [('offline','portfolio.html'),('scorm','scorm.zip'),('json','instrument.json')]:
  with p.expect_download() as di:p.evaluate(f"exportFormat('{mode}')")
  di.value.save_as(out/name)
 z=zipfile.ZipFile(out/'scorm.zip');assert z.testzip() is None;assert set(z.namelist())=={'index.html','imsmanifest.xml'};ET.fromstring(z.read('imsmanifest.xml'));print('SCORM ZIP valid')
 q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.on('dialog',lambda d:d.accept());q.set_content((out/'portfolio.html').read_text());print('runtime title',q.title());q.locator('#student').fill('Alumno de prueba');q.locator('#studentId').fill('DEMO-001');q.locator('#group').fill('DEMO');q.evaluate('start()');print('selection',q.evaluate('S.lists'));q.screenshot(path=str(out/'runtime.png'))
 for j in range(q.evaluate('S.lists[0].length')):
  q.evaluate(f'nav(0,{j})');typ=q.evaluate('bank.get(S.lists[current][idx]).type'); print('step',j,typ)
  if typ=='journal':
   ans=q.evaluate('bank.get(S.lists[current][idx]).data.accepted[0]'); inputs=q.locator('[data-answer]');print('journal fields',inputs.count(), 'answer',ans)
   for i,row in enumerate(ans):
    if i>=2:q.get_by_role('button',name='+ Añadir línea',exact=True).click()
    for k,v in enumerate(row):inputs.nth(i*3+k).fill(str(v))
   assert q.locator('#acctState').inner_text()=='Asiento cuadrado'
   q.get_by_role('button',name='Plan de cuentas',exact=True).click()
   q.locator('#acctSearch').fill('IGIC')
   assert '4727' in q.locator('#acctPlanList').inner_text()
  else:
   data=q.evaluate('bank.get(S.lists[current][idx]).data.fields');inputs=q.locator('[data-answer]')
   for i,f in enumerate(data):
    v=f['correct'] if f['kind']=='number' else f['accepted'][0]; indexed=q.locator(f'[data-answer][data-acct-index="{i}"]'); el=indexed if indexed.count()==1 else inputs.nth(i)
    if el.evaluate('(e)=>e.tagName')=='SELECT':el.select_option(str(v))
    else:el.fill(str(v))
  q.evaluate('submitOne()');print('entry',q.evaluate('entry()'));assert q.evaluate('entry().locked && entry().score===1')
  if typ=='journal':
   q.get_by_role('button',name='Mayor',exact=True).click()
   assert q.locator('#acctToolsBody table').count()>=1
   q.get_by_role('button',name='Balance de comprobación',exact=True).click()
   assert 'Saldo deudor' in q.locator('#acctToolsBody').inner_text()
 q.evaluate('closeStage()');assert q.evaluate('S.completed');assert q.evaluate('results().grade')==10
 with q.expect_download() as di:q.evaluate('reportJSON()')
 di.value.save_as(out/'report.json');r=json.loads((out/'report.json').read_text());print('regrade',p.evaluate('(r)=>{let v=verifyReport(r);return v.result.grade}',r));assert p.evaluate('(r)=>acceptReport(r)',r)=='aceptado';assert p.evaluate('(r)=>acceptReport(r)',r)=='duplicado';p.evaluate("go('evaluation')");p.screenshot(path=str(out/'evaluation.png'));print('errors',errors);assert not errors
 b.close()
