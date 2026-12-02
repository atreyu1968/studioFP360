from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
import tempfile

root=Path(__file__).resolve().parents[1]
html=root/'index.html'
assert html.exists(), 'Ejecuta build.py antes de esta prueba'

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(html.as_uri())
    page.evaluate("go('typeTemplates')")
    assert 'Galería de ejemplos' in page.locator('#main').inner_text()
    types=page.evaluate("Object.keys(TYPES)")
    assert len(types)>=30, len(types)

    # Cada tipo debe disponer de un ejemplo válido y generar un paquete de alumno.
    failures=[]
    for type_name in types:
        result=page.evaluate("""(t)=>{
          const q=typeExampleActivity(t),errors=validate(q),pack=typeExamplePackage(t);
          return {errors,items:pack.items.length,stageCount:pack.stages.length,title:q.title};
        }""",type_name)
        if result['errors'] or result['items']!=1 or result['stageCount']!=1:
            failures.append((type_name,result))
    assert not failures, failures

    # Comprueba que cada ejemplo abre una vista interactiva aislada.
    for type_name in types:
        page.evaluate("(t)=>typeExamplePreview(t)",type_name)
        page.wait_for_selector('#modal iframe')
        srcdoc=page.locator('#modal iframe').get_attribute('srcdoc')
        assert srcdoc and '__PACKAGE_JSON__' not in srcdoc, type_name
        page.locator('#modal').evaluate("(d)=>d.close()")

    # Importación de un paquete completo, repetición idempotente y rechazo de tipos desconocidos.
    pack=page.evaluate("""()=>{
      const templates=Object.keys(TYPES).map(type=>typeTemplateFromExample(type));
      return {schemaVersion:'1.0',kind:TYPE_TEMPLATE_PACK_KIND,templates};
    }""")
    imported=page.evaluate("(p)=>importTypeTemplates(p)",pack)
    assert len(imported['added'])==len(types), imported
    again=page.evaluate("(p)=>importTypeTemplates(p)",pack)
    assert len(again['skipped'])==len(types) and not again['errors'], again
    bad={**pack,'templates':[dict(pack['templates'][0],id='tipo-no-admitido',type='interaction-inventada')]}
    rejected=page.evaluate("(p)=>importTypeTemplates(p)",bad)
    assert not rejected['added'] and rejected['errors'], rejected

    # La plantilla importada se ofrece en el editor y se aplica sin sustituir el currículo.
    page.evaluate("""()=>{
      edit=newItem('numeric');edit.type='numeric';edit.catalogId='';edit.moduleCode='0441';
      edit.moduleName='Técnica Contable';edit.ra='RA-DEMO';edit.ce='CE-DEMO';
      editor();
    }""")
    assert 'Plantillas importadas' in page.locator('#modalBody').inner_text()
    page.evaluate("typeTemplateApply('ejemplo-numeric')")
    applied=page.evaluate("({type:edit.type,correct:edit.data.correct,prompt:edit.prompt,ra:edit.ra,ce:edit.ce})")
    assert applied['type']=='numeric' and applied['correct']==7 and applied['ra']=='RA-DEMO' and applied['ce']=='CE-DEMO', applied

    # El botón de guía y los controles de exportación están disponibles.
    page.evaluate("go('typeTemplates')")
    assert page.get_by_role('button',name='Descargar guía de compatibilidad').count()==1
    assert page.get_by_role('button',name='Descargar ejemplos de todos los tipos').count()==1
    assert not errors, errors
    print(f'Plantillas de tipos: {len(types)} ejemplos validados, {len(types)} vistas interactivas, importación/duplicados/rechazo y aplicación en editor: OK')
    browser.close()
