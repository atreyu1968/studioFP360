from pathlib import Path
from playwright.sync_api import sync_playwright
import json,zipfile,base64,io,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1];out=root/'tests'/'output';out.mkdir(parents=True,exist_ok=True)
fixture=json.loads((root/'src/demo.json').read_text())
def office_fixture(docid,kind):
 d=next(x for x in fixture['documents'] if x['id']==docid);z=zipfile.ZipFile(io.BytesIO(base64.b64decode(d['base64'])));f=io.BytesIO()
 with zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED) as w:
  for n in z.namelist():
   s=z.read(n)
   if kind=='xlsx' and n=='xl/worksheets/sheet1.xml':
    tree=ET.fromstring(s);ns='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}';cell=next(x for x in tree.iter(ns+'c') if x.attrib['r']=='B5');cell.attrib.pop('t',None);cell[:]=[];ET.SubElement(cell,ns+'f').text='B2+B3-B4';ET.SubElement(cell,ns+'v').text='2500';s=ET.tostring(tree,encoding='utf-8',xml_declaration=True)
   if kind=='docx' and n=='word/document.xml':
    tree=ET.fromstring(s);ns='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}';body=tree.find(ns+'body');ps=list(body.iter(ns+'p'));first=list(ps[0].iter(ns+'t'))[0];first.text='Confirmación de pedido P-002';
    for t in list(ps[0].iter(ns+'t'))[1:]:t.text=''
    p=ET.Element(ns+'p');r=ET.SubElement(p,ns+'r');ET.SubElement(r,ns+'t').text='Entrega prevista: 10 de marzo';body.insert(1,p);s=ET.tostring(tree,encoding='utf-8',xml_declaration=True)
   w.writestr(n,s)
 return base64.b64encode(f.getvalue()).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH') or __import__('shutil').which('chromium'),headless=True,args=['--no-sandbox']);c=b.new_context(accept_downloads=True,viewport={'width':1440,'height':1000});errors=[]
 def page(html):
  p=c.new_page();p.on('pageerror',lambda e: errors.append(str(e)));p.on('dialog',lambda d:d.accept());p.set_content(html);return p
 p=page((root/'index.html').read_text());p.evaluate('loadDemo()');assert p.evaluate("Object.keys(TYPES).length===37 && Object.hasOwn(TYPES,'aed')")
 # All type templates include a solution and pass validation once required metadata supplied.
 types=p.evaluate("Object.keys(TYPES).map(t=>[t,validate({...newItem(t),...(t==='open_response'?{data:{...rubricDefaults(),reference:'Respuesta de referencia'}}:{}),title:'Ejemplo',ra:'RA-DEMO',ce:'CE-DEMO',prompt:'Ejemplo',feedback:'Solución'})])");assert not any(x[1] for x in types),types
 # Every sample has a known answer that scores one; this tests all 22 represented types.
 ans=p.evaluate("DEMO.items.map(q=>{let d=q.data,a=CT.includes(q.type)||['ordering','matching','numeric'].includes(q.type)?d.correct:q.type==='text'?d.accepted[0]:q.type==='journal'?[...d.accepted[0].map(x=>x.map(String)),...Array.from({length:d.rows-d.accepted[0].length},()=>['','',''])]:d.fields.map(f=>f.kind==='number'?String(f.correct):f.accepted[0]);return[q.id,assessFraction(q,a)]})");assert all(x[1]==1 for x in ans),ans;print('36 plantillas, 28 soluciones de ejemplo correctas')
 # Conflict handling: the activity must not bind to a different file under same id.
 assert p.evaluate("(()=>{let q=clone(DEMO.items[0]);q.id='new-conflict';let d=clone(DEMO.documents.find(d=>q.documents.includes(d.id)));d.name='archivo distinto.pdf';let r=importData({items:[q],documents:[d]});return r.added===0&&!item(q.id)&&r.errors.some(e=>e.includes('Conflicto de documento'))})()")
 # Create independent exam with one correct answer and one wrong answer.
 p.evaluate("DB.project={...clone(BASE.project),title:'Prueba de ensayo',kind:'exam',curriculum:demoCurriculum('0441'),primaryRAs:['RA-DEMO'],stages:[{...newStage('exam'),pool:['demo-test','demo-num'],count:2,penalty:.5}]};DB.project.grading='items'")
 assert not p.evaluate('validateProject().err');exam=p.evaluate("runtimeHTML(currentPackage(),'scorm')");mock="<script>window.lms={};window.API={LMSInitialize:()=> 'true',LMSGetValue:k=>k==='cmi.core.student_id'?'DEMO-001':(lms[k]||''),LMSSetValue:(k,v)=>(lms[k]=v,'true'),LMSCommit:()=> 'true',LMSFinish:()=> 'true'};</script>";q=page(exam.replace('<head>','<head>'+mock,1));q.locator('#student').fill('Alumno de prueba');q.locator('#group').fill('DEMO');q.evaluate('start()');assert q.evaluate('initialized');q.locator('[data-answer][value="'+q.evaluate('bank.get(S.lists[current][idx]).data.correct')+'"]').check();q.evaluate('submitOne()');q.locator('[data-answer]').fill('999999');q.evaluate('submitOne()');q.evaluate('closeStage()');assert q.evaluate('S.completed');print('SCORM mock score',q.evaluate("lms['cmi.core.score.raw']"));assert abs(q.evaluate('results().grade')-2.5)<1e-8;assert q.evaluate("lms['cmi.core.score.raw']")=='25';assert q.evaluate("lms['cmi.core.lesson_status']")=='failed'
 # Download and import actual exam report through JSON.
 with q.expect_download() as di:q.evaluate('reportJSON()')
 di.value.save_as(out/'exam-report.json');r=json.loads((out/'exam-report.json').read_text());assert p.evaluate('(r)=>acceptReport(r)',r)=='aceptado'
 # Portfolio report from first test, import original configuration first.
 inst=json.loads((out/'instrument.json').read_text());rep=json.loads((out/'report.json').read_text());assert p.evaluate('(r)=>importInstrument(r)',inst);assert p.evaluate('(r)=>acceptReport(r)',rep)=='aceptado';
 p.evaluate("DB.evaluation.module='0441';DB.evaluation.group='DEMO';DB.evaluation.scope='period';DB.evaluation.selected=DB.instruments.map(x=>x.packageId);DB.evaluation.weights=Object.fromEntries(DB.instruments.map(x=>[x.packageId,x.kind==='exam'?40:60]))");print('evaluation',p.evaluate('activeEvaluation().rows.map(r=>({name:r.name,grade:r.grade,complete:r.complete,ces:r.ces}))'));p.evaluate("go('evaluation')");p.screenshot(path=str(out/'evaluation.png'));assert p.evaluate('activeEvaluation().rows[0].complete');
 tampered=json.loads(json.dumps(rep));tampered['summary']['grade']=9;assert p.evaluate('(r)=>{try{verifyReport(r);return false}catch{return true}}',tampered)
 # Office file uploads in a separate portfolio.
 p.evaluate("DB.project={...clone(BASE.project),title:'Ofimática de ensayo',supervised:false,curriculum:demoCurriculum('0441'),primaryRAs:['RA-DEMO-OFIMATICA'],stages:[{...newStage('assessment'),pool:['excel-tesoreria','word-comunicacion'],count:2}]}");assert not p.evaluate('validateProject().err');o=page(p.evaluate("runtimeHTML(currentPackage(),'offline')"));o.locator('#student').fill('Alumno ofimática');o.locator('#studentId').fill('DEMO-002');o.locator('#group').fill('DEMO');o.evaluate('start()');
 for i,(docid,kind) in enumerate([('plantilla-xlsx','xlsx'),('plantilla-docx','docx')]):
  o.evaluate(f'nav(0,{i})');encoded=office_fixture(docid,kind);o.evaluate("async ([name,b])=>{let a=Uint8Array.from(atob(b),x=>x.charCodeAt(0));await readOfficeFile(new File([a],name));}",[f'ejercicio.{kind}',encoded]);print(kind,o.evaluate('entry()'),o.locator('#officeStatus').inner_text());assert o.evaluate('assessFraction(bank.get(S.lists[current][idx]),entry().answer)')==1;o.evaluate('submitOne()');assert o.evaluate('entry().locked');
 o.evaluate('closeStage()');assert o.evaluate('results().grade')==10
 with o.expect_download() as di:o.evaluate('reportJSON()')
 di.value.save_as(out/'office-report.json');assert p.evaluate('(r)=>acceptReport(r)',json.loads((out/'office-report.json').read_text()))=='aceptado';print('Office: XLSX y DOCX comprobados e informe importado');print('browser errors',errors);assert not errors;b.close()
