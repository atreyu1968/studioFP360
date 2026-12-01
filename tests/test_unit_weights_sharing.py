from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    p=browser.new_page();p.set_content((root/'index.html').read_text())
    result=p.evaluate('''async()=>{
      const check=(b,m)=>{if(!b)throw Error(m)};
      let c={moduleCode:'DEMO',source:'Ficticio',version:'DEMO-TEST',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CE1.a'},{ra:'RA1',ce:'CE1.b'},{ra:'RA2',ce:'CE2.a'}]},a='RA1 · CE1.a',b='RA1 · CE1.b',d='RA2 · CE2.a';
      let plan={id:'test-plan',revision:1,group:'GRUPO-FICTICIO',year:'2026-2027',title:'Programación ficticia',moduleCode:'DEMO',moduleName:'Módulo ficticio',curriculum:c,units:[{id:'u1',title:'Unidad 1',period:'1',hours:10,criteria:[a,b]},{id:'u2',title:'Unidad 2',period:'2',hours:10,criteria:[a,d]}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false,unitWeightMode:'criteria',continuousMode:'latest',continuousLinks:[{from:d,to:b,reason:'Evidencia equivalente posterior'}]};
      check(planValid(plan),'plan no válido');check(unitWeightRows(plan).every(u=>u.weight===1.5),'peso criterio repetido');
      let p2=clone(plan);p2.units[1].criteria=[d];check(unitWeightRows(p2).map(u=>u.weight).join(',')==='2,1','proporcional');p2.unitWeightMode='equal';check(unitWeightRows(p2).every(u=>u.weight===1),'media UD');
      let e={weights:{},ceWeights:{},pass:5},ces=[{key:a,grade:8,complete:true,weight:1},{key:b,grade:0,complete:true,weight:1},{key:d,grade:9,complete:true,weight:1}];
      check(applyCurricularLinks(ces,plan,c,e,false)[1].grade===9,'equivalencia posterior');let incomplete=clone(ces);incomplete[2].complete=false;check(applyCurricularLinks(incomplete,plan,c,e,false)[1].grade===0,'no acreditar sin evidencia');
      DB.plans.push(plan);DB.curricula.DEMO=c;let pack=makeTeachingPackage(plan.id),zipfile=teachingZIP(pack),read=await readTeachingZIP(zipfile);check(read.plan.group==='PLANTILLA','privacidad grupo');check(!Object.hasOwn(read,'rosters')&&!Object.hasOwn(read,'settings'),'privacidad');let result=importTeachingPackage(read,{group:'GRUPO-NUEVO',year:'2026-2027'});check(planFor(result.planId).continuousLinks.length===1,'conservar equivalencia');let unit=makeTeachingPackage(plan.id,'u1');check(unit.plan.units.length===1&&!unit.plan.continuousLinks.length,'exportar UD');
      return {pesos:unitWeightRows(plan),importacion:result,reglas:planFor(result.planId).continuousLinks.length,unidades:unit.plan.units.length};
    }''')
    print(result);browser.close()
