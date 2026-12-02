// AED v1: declarative compositions. No executable expressions or markup.
// Field indices are stable and each field must appear exactly once.
function aedExampleData(){return {definition:{id:'conciliacion-visual',version:'1.0',name:'Conciliación bancaria visual'},fields:[{label:'Comisión pendiente (€)',kind:'number',correct:15,tolerance:.01},{label:'Ingreso pendiente (€)',kind:'number',correct:100,tolerance:.01},{label:'Saldo ajustado (€)',kind:'number',correct:1085,tolerance:.01},{label:'¿Coinciden los saldos?',kind:'select',options:['Sí','No'],accepted:['Sí']}],blocks:[{kind:'text',title:'Situación de partida',text:'Saldo contable: 1.000 €. Saldo del extracto: 1.085 €. El banco ha registrado un ingreso de 100 € y una comisión de 15 € aún no contabilizados.'},{kind:'table',title:'Extracto bancario',columns:['Concepto','Importe (€)'],rows:[['Ingreso','100'],['Comisión','-15']]},{kind:'form',title:'Ajustes',indices:[0,1]},{kind:'grid',title:'Comprobación',indices:[2,3]}]}}
function aedFormulaValid(x,fields,depth=0,budget={n:0}){
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.getPrototypeOf(x)!==Object.prototype||depth>8||++budget.n>64)return false;
 const k=Object.keys(x);
 if(k.length===1&&k[0]==='value')return Number.isFinite(x.value)&&Math.abs(x.value)<=1e12;
 if(k.length===1&&k[0]==='field')return Number.isInteger(x.field)&&x.field>=0&&x.field<fields.length&&fields[x.field]?.kind==='number';
 if(x.op==='add'||x.op==='sub'||x.op==='mul'||x.op==='div')return k.length===3&&k.includes('op')&&k.includes('left')&&k.includes('right')&&aedFormulaValid(x.left,fields,depth+1,budget)&&aedFormulaValid(x.right,fields,depth+1,budget);
 if(x.op==='min'||x.op==='max')return k.length===2&&k.includes('op')&&Array.isArray(x.args)&&x.args.length>=2&&x.args.length<=8&&x.args.every(a=>aedFormulaValid(a,fields,depth+1,budget));
 if(x.op==='round')return k.length===3&&k.includes('op')&&k.includes('value')&&k.includes('decimals')&&Number.isInteger(x.decimals)&&x.decimals>=0&&x.decimals<=4&&aedFormulaValid(x.value,fields,depth+1,budget);
 return false;
}
function aedFormulaShape(x){
 if(Object.hasOwn(x,'value'))return ['value'];
 if(Object.hasOwn(x,'field'))return ['field',x.field];
 if(x.op==='round')return ['round',x.decimals,aedFormulaShape(x.value)];
 if(x.op==='min'||x.op==='max')return [x.op,x.args.map(aedFormulaShape)];
 return [x.op,aedFormulaShape(x.left),aedFormulaShape(x.right)];
}
function aedErrors(d){
 const e=[],need=(x,m)=>{if(!x)e.push(m)},obj=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype,txt=(x,n=300)=>typeof x==='string'&&x.trim().length>0&&x.length<=n,keys=(x,a)=>obj(x)&&Object.keys(x).every(k=>a.includes(k)),id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 if(!keys(d,['definition','fields','blocks','weights']))return ['AED: solo se admiten definition, fields, blocks y weights opcional.'];
 const def=d.definition;need(keys(def,['id','version','name'])&&id(def.id)&&txt(def.name,120)&&typeof def.version==='string'&&/^[0-9]+\.[0-9]+(?:\.[0-9]+)?$/.test(def.version),'AED: identificación o versión inválida.');
 const fs=d.fields; if(!Array.isArray(fs)||fs.length<1||fs.length>100)return [...e,'AED: requiere entre 1 y 100 campos.'];
 if(Object.hasOwn(d,'weights'))need(Array.isArray(d.weights)&&d.weights.length===fs.length&&d.weights.every(w=>Number.isInteger(w)&&w>=1&&w<=100)&&d.weights.reduce((n,w)=>n+w,0)===100,'AED: weights debe contener un porcentaje entero positivo por campo y sumar 100.');
 const labels=new Set();
 for(const f of fs){
  if(!obj(f)||!txt(f.label,200)||labels.has(f.label)){e.push('AED: etiquetas de campo únicas y no vacías.');continue}labels.add(f.label);
  if(f.kind==='number')need(keys(f,['label','kind','correct','tolerance'])&&Number.isFinite(f.correct)&&Number.isFinite(f.tolerance)&&f.tolerance>=0,'AED: número o tolerancia inválidos: '+f.label);
  else if(f.kind==='text'||f.kind==='select'){
   const a=f.accepted;need(keys(f,f.kind==='text'?['label','kind','accepted']:['label','kind','options','accepted'])&&Array.isArray(a)&&a.length>0&&a.length<=30&&a.every(x=>txt(x,1000)),'AED: respuestas no válidas: '+f.label);
   if(f.kind==='select')need(Array.isArray(f.options)&&f.options.length>=2&&f.options.length<=30&&f.options.every(x=>txt(x,300))&&new Set(f.options).size===f.options.length&&Array.isArray(a)&&a.every(x=>f.options.includes(x)),'AED: opciones inválidas: '+f.label);
  }else if(f.kind==='order'){
   const a=f.items,ids=Array.isArray(a)?a.map(x=>x?.id):[];
   need(keys(f,['label','kind','items','correct'])&&Array.isArray(a)&&a.length>=2&&a.length<=12&&a.every(x=>keys(x,['id','text'])&&id(x.id)&&txt(x.text,200))&&new Set(ids).size===ids.length&&Array.isArray(f.correct)&&f.correct.length===ids.length&&new Set(f.correct).size===ids.length&&f.correct.every(x=>ids.includes(x)),'AED: secuencia de ordenación no válida: '+f.label);
  }else e.push('AED: componente de respuesta desconocido.');
 }
 if(!Array.isArray(d.blocks)||!d.blocks.length||d.blocks.length>30)return [...e,'AED: entre 1 y 30 bloques.'];
 const seen=new Set();
 for(const b of d.blocks){
  if(!obj(b)||!txt(b.title,150)){e.push('AED: título de bloque obligatorio.');continue}
  if(b.kind==='text')need(keys(b,['kind','title','text'])&&txt(b.text,6000),'AED: bloque de texto no válido.');
  else if(b.kind==='table'){const c=b.columns,r=b.rows;need(keys(b,['kind','title','columns','rows'])&&Array.isArray(c)&&c.length>=1&&c.length<=12&&c.every(x=>txt(x,150))&&Array.isArray(r)&&r.length>=1&&r.length<=100&&r.every(row=>Array.isArray(row)&&row.length===c.length&&row.every(x=>typeof x==='string'&&x.length<=1000)),'AED: tabla de consulta no válida.')}
  else if(b.kind==='formula')need(keys(b,['kind','title','label','unit','decimals','expression'])&&txt(b.label,150)&&(b.unit===undefined||typeof b.unit==='string'&&b.unit.length<=24)&&(b.decimals===undefined||Number.isInteger(b.decimals)&&b.decimals>=0&&b.decimals<=4)&&aedFormulaValid(b.expression,fs),'AED: fórmula declarativa no válida o referencia a un campo no numérico.');
  else if(b.kind==='document'){
   const optional=['subtitle','issuer','recipient','reference','description','footer'];
   const validOptional=optional.every(k=>b[k]===undefined||typeof b[k]==='string'&&b[k].length<=1200);
   const c=b.columns,r=b.rows,ix=b.indices;
   need(keys(b,['kind','title','subtitle','issuer','recipient','reference','description','footer','columns','rows','indices'])&&txt(b.title,150)&&validOptional&&Array.isArray(c)&&c.length>=2&&c.length<=8&&c.every(x=>txt(x,120))&&Array.isArray(r)&&r.length>=1&&r.length<=30&&r.every(row=>Array.isArray(row)&&row.length===c.length&&row.every(x=>typeof x==='string'&&x.length<=500))&&Array.isArray(ix)&&ix.length>=1&&ix.length<=20,'AED: documento visual no válido.');
   for(const i of Array.isArray(ix)?ix:[]){if(!Number.isInteger(i)||i<0||i>=fs.length||seen.has(i))e.push('AED: índice documental ausente, repetido o fuera de rango.');else seen.add(i)}
  }
  else if(b.kind==='scenario'){
   const steps=b.steps,indices=Array.isArray(steps)?steps.map(x=>x?.index):[];
   need(keys(b,['kind','title','steps'])&&txt(b.title,150)&&Array.isArray(steps)&&steps.length>=1&&steps.length<=12&&steps.every(x=>keys(x,['title','text','index','correctFeedback','incorrectFeedback'])&&txt(x.title,150)&&txt(x.text,1200)&&Number.isInteger(x.index)&&x.index>=0&&x.index<fs.length&&fs[x.index]?.kind==='select'&&txt(x.correctFeedback,1000)&&txt(x.incorrectFeedback,1000))&&new Set(indices).size===indices.length,'AED: secuencia de simulación no válida; cada paso necesita una decisión select única y retroalimentación.');
   for(const i of Array.isArray(indices)?indices:[]){if(!Number.isInteger(i)||i<0||i>=fs.length||seen.has(i))e.push('AED: índice de simulación ausente, repetido o fuera de rango.');else seen.add(i)}
  }
  else if(b.kind==='form'||b.kind==='grid'){
   if(!keys(b,['kind','title','indices'])||!Array.isArray(b.indices)||!b.indices.length){e.push('AED: bloque de respuesta no válido.');continue}
   for(const i of b.indices){if(!Number.isInteger(i)||i<0||i>=fs.length||seen.has(i))e.push('AED: índice de respuesta ausente, repetido o fuera de rango.');else seen.add(i)}
  }else e.push('AED: bloque no admitido: '+String(b.kind));
 }
 need(seen.size===fs.length,'AED: todos los campos deben aparecer una sola vez en form, grid, document o scenario.');
 return e;
}
function aedSpec(){return {title:'Conciliación bancaria visual',prompt:'Consulta el extracto y registra los ajustes necesarios para conciliar el saldo contable.',hints:['Suma el ingreso y resta la comisión al saldo contable.'],feedback:'1.000 + 100 − 15 = 1.085 €. Los saldos coinciden.',data:aedExampleData()}}
function aedGuide(){return [
 'AED v1.4 · Definición declarativa de actividades compuestas.',
 'Formato importable: JSON o ZIP AED con aed-definition.json como única fuente de datos. Plantilla AulaFP360 schemaVersion 1.0, kind aulafp360.type-template, type aed. No HTML, CSS, JS, fórmulas ejecutables, URLs ni plugins.',
 'data.definition: id minúsculo con letras, números y guiones, version numérica x.y o x.y.z y name. Identifica el diseño y su revisión; cada actividad conserva su propia copia.',
 'data.fields: 1–100 campos con label único. number: correct y tolerance numéricos; text: accepted; select: options y accepted; order: items con id/text y correct con todos los ID en la secuencia esperada. Corrección parcial: igual peso por campo si partial=true, salvo data.weights opcional (porcentajes enteros positivos, uno por campo, suma 100). Si partial=false, todo o nada.',
 'data.blocks: 1–30 bloques ordenados. text: title y text. table: title, columns y rows. form y grid: title e indices. document: title, cabecera opcional, columns, rows e indices de campos cumplimentables. scenario: steps secuenciales con title, text, index, correctFeedback e incorrectFeedback; cada index apunta a un campo select. formula: title, label, unit opcional, decimals 0–4 y expression AST. Cada campo aparece exactamente una vez en form, grid, document o scenario.',
 'Los campos order permiten ordenar pasos arrastrando o usando controles accesibles. Los bloques document presentan documentos imprimibles con campos integrados. Los bloques scenario muestran simulaciones secuenciales por decisiones, con desbloqueo progresivo y retroalimentación por resultado solo en entrenamiento, práctica guiada o demostración; al borrar una decisión se reinician los pasos posteriores. Las fórmulas usan solo nodos value, field y operaciones add, sub, mul, div, min, max y round. No admiten código ejecutable, eval, funciones arbitrarias ni referencias circulares. Los resultados de fórmulas se actualizan en entrenamiento, práctica guiada y demostración; se ocultan en las fases evaluables.',
 'Ejemplo completo · Conciliación bancaria:',JSON.stringify(aedExampleTemplate(),null,2),'Ejemplo AED 1.2 · Documento visual cumplimentable:',JSON.stringify(aedDocumentExampleTemplate(),null,2),'Ejemplo AED 1.3 · Simulador de pedidos:',JSON.stringify(aedScenarioExampleTemplate(),null,2),'Ejemplo AED 1.4 · Ponderación:',JSON.stringify(aedWeightedExampleTemplate(),null,2)
 ].join('\n\n')}
function aedExampleTemplate(){const x=aedSpec();return{schemaVersion:'1.0',kind:'aulafp360.type-template',id:'aed-conciliacion-visual-1-0',name:x.title,description:'Conciliación con tabla de consulta y bloques de respuesta.',type:'aed',version:'1.0',title:x.title,prompt:x.prompt,hints:x.hints,feedback:x.feedback,difficulty:'media',partial:true,data:x.data,editorial:{justification:'Practicar la conciliación',objectives:'Identificar movimientos y ajustar saldos',methodology:'Resolución individual',instructions:'Consulta la tabla y completa los campos',bibliography:'Supuesto ficticio propio'}}}
let AED={brief:'',prompt:'',raw:'',error:'',candidate:null,busy:false};
function aedStart(){AED={brief:'',prompt:'',raw:'',error:'',candidate:null,busy:false};aedDesigner()}
function aedMakePrompt(){
 const brief=$('aedBrief').value.trim();AED.brief=brief;AED.candidate=null;
 if(!brief||brief.length>6000){AED.error='Describe el tipo de ejercicio (1–6.000 caracteres).';aedDesigner();return}
 AED.prompt='Diseña un nuevo tipo de ejercicio compuesto para FP en castellano de España. Devuelve exclusivamente una plantilla JSON válida, sin Markdown. Diseña un caso completo con datos ficticios suficientes, solución comprobada, pistas y retroalimentación. Usa IGIC cuando proceda. No inventes normativa. Elige un id único y un nombre propio. No incluyas código ni campos ajenos.\\n'+aedGuide()+'\\nENCARGO DOCENTE: '+brief;
 AED.error='';AED.raw='';aedDesigner()
}
function aedDesigner(){
 const a=AED;
 modal('Diseñador IA · Tipos de ejercicio AED','<p>Describe una interacción compuesta. Puedes combinar texto, tablas de consulta, formularios y rejillas de respuesta numérica, textual o selección.</p>'+(a.error?'<div class="notice bad">'+esc(a.error)+'</div>':'')+'<label>Instrucciones<textarea id="aedBrief" rows="5" maxlength="6000">'+esc(a.brief)+'</textarea></label><button class="primary" onclick="aedMakePrompt()" '+(a.busy?'disabled':'')+'>Preparar prompt AED</button>'+(a.prompt?'<label>Prompt generado<textarea id="aedPrompt" readonly rows="6">'+esc(a.prompt)+'</textarea></label><div class="row"><button onclick="aedCopy()">Copiar prompt</button><button onclick="dl(\'prompt-aed.txt\',AED.prompt,\'text/plain\')">Descargar prompt</button><button onclick="aedAPI()" '+(a.busy||!window.studioDesktop?.generate?'disabled':'')+'>Generar con API</button></div><label>Respuesta JSON<textarea id="aedRaw" rows="9" oninput="AED.raw=this.value;AED.candidate=null">'+esc(a.raw)+'</textarea></label><button class="primary" onclick="aedValidateCandidate()" '+(a.busy?'disabled':'')+'>Validar definición</button>':'')+(a.candidate?'<div class="notice ok"><b>'+esc(a.candidate.name)+'</b><p>Esquema compatible. Prueba la interacción y comprueba la solución antes de incorporar.</p><div class="row"><button onclick="aedPreview(AED.candidate,true)">Probar ejemplo</button><button onclick="aedSave()">Incorporar al catálogo</button><button onclick="dl(safeName(AED.candidate.id)+\'.json\',JSON.stringify(AED.candidate,null,2))">Descargar definición JSON</button><button onclick="aedExportZip(AED.candidate)">Exportar AED ZIP</button></div><p>Pruebas del motor: '+aedTests(a.candidate).filter(x=>Math.abs(x.actual-x.expected)<1e-9).length+'/3 superadas.</p></div>':'')+'<p class="muted">En HTML utiliza una IA externa. En escritorio, la API configurada. La validación no certifica que los cálculos ni la adecuación curricular sean correctos.</p>');
}
async function aedCopy(){try{await navigator.clipboard.writeText(AED.prompt);notify('Prompt copiado.')}catch{$('aedPrompt').select();notify('Pulsa Ctrl+C o Cmd+C.')}}
async function aedAPI(){if(AED.busy||!window.studioDesktop?.generate)return;if(!confirm('¿Enviar el encargo al proveedor configurado? No incluyas información personal o reservada. Puede tener coste.'))return;const a=AED;a.busy=true;aedDesigner();try{const r=await window.studioDesktop.generate({prompt:a.prompt});if(AED!==a)return;a.raw=r.content; aedValidateCandidate()}catch(e){a.error=e.message}finally{a.busy=false;if(AED===a)aedDesigner()}}
function aedValidateCandidate(){const a=AED;try{const t=generationDecodeJSON(a.raw);if(t.type!=='aed')throw Error('La respuesta debe tener type aed.');a.candidate=typeTemplateNormalize(t);a.error=''}catch(e){a.candidate=null;a.error=e.message}aedDesigner()}
function aedSave(){try{const t=typeTemplateNormalize(AED.candidate);if(!confirm('¿Has revisado los datos, la solución y el funcionamiento del diseño?'))return;const r=importTypeTemplates(t);if(r.errors.length)throw Error(r.errors.join('; '));$('modal').close();go('typeTemplates');notify(r.added.length?'Diseño AED incorporado.':'El diseño ya estaba incorporado.')}catch(e){AED.error=e.message;aedDesigner()}}
function aedPreview(t,back=false){try{
 t=typeTemplateNormalize(t);if(t.type!=='aed')throw Error('Selecciona una definición AED.');
 const q={...newItem('aed'),...Object.fromEntries(['title','prompt','hints','feedback','partial','difficulty','data'].map(k=>[k,clone(t[k])])),moduleCode:'0441',moduleName:'Demostración AED',ra:'RA-DEMO',ce:'CE-DEMO'};
 const p={...clone(BASE.project),coverageVersion:0,stageCoverageVersion:0,curriculum:null,planning:null,primaryRAs:[],kind:'portfolio',supervised:false,moduleCode:q.moduleCode,moduleName:q.moduleName,title:t.name,stages:[{...newStage('assessment'),pool:[q.id],count:1,hints:true,showSolutions:true}]};
 const pack=build(p,[q],[]);pack.aedPreviewOnly=true;
 modal('Prueba AED · '+t.name,(back?'<button onclick="aedDesigner()">Volver al diseñador</button>':'')+'<details><summary>Solución docente</summary><pre style="white-space:pre-wrap">'+esc(editorialSolution(q))+'</pre></details><iframe title="Ejemplo AED" sandbox="allow-scripts allow-downloads allow-modals" style="width:100%;height:65vh;border:0" srcdoc="'+esc(runtimeHTML(pack,'offline'))+'"></iframe>');
 }catch(e){notify(e.message)}}
function aedEditor(q){return aedWeightEditor(q)+ '<p>Definición AED · '+esc(q.data.definition?.name||'Sin nombre')+'. Puedes editar la definición JSON completa sin cambiar su referencia curricular.</p><label>Definición de interfaz y respuestas<textarea id="aedEditJSON" rows="14">'+esc(JSON.stringify(q.data,null,2))+'</textarea></label><button onclick="aedApplyEdit()">Validar y aplicar cambios AED</button><p class="muted">Aplica los cambios antes de guardar. Cada campo debe estar referenciado una sola vez.</p>'}
function aedApplyEdit(){try{const data=JSON.parse($('aedEditJSON').value),errors=aedErrors(data);if(errors.length)throw Error(errors.join('; '));edit.data=data;editor();notify('Definición actualizada.')}catch(e){notify(e.message)}}

function aedAdvancedExampleData(){return {definition:{id:'calculo-secuencia',version:'1.1',name:'Cálculo y secuencia de operaciones'},fields:[{label:'Precio unitario (€)',kind:'number',correct:100,tolerance:.01},{label:'Unidades',kind:'number',correct:3,tolerance:0},{label:'Importe total (€)',kind:'number',correct:300,tolerance:.01},{label:'Orden de tramitación',kind:'order',items:[{id:'receive',text:'Recibir el pedido'},{id:'check',text:'Comprobar cantidades'},{id:'record',text:'Registrar la operación'},{id:'archive',text:'Archivar la documentación'}],correct:['receive','check','record','archive']}],blocks:[{kind:'text',title:'Supuesto profesional',text:'Una empresa recibe un pedido de 3 unidades cuyo precio unitario es de 100 €. Calcula el importe total y ordena las actuaciones administrativas.'},{kind:'form',title:'Datos y resolución',indices:[0,1,2,3]},{kind:'formula',title:'Calculadora de comprobación',label:'Importe calculado',unit:'€',decimals:2,expression:{op:'mul',left:{field:0},right:{field:1}}}]}}
function aedAdvancedExampleTemplate(){const x=aedAdvancedExampleData();return{schemaVersion:'1.0',kind:'aulafp360.type-template',id:'aed-calculo-secuencia-1-1',name:'Cálculo y secuencia de operaciones',description:'Campos numéricos, ordenación por arrastre y fórmula dinámica segura.',type:'aed',version:'1.1',title:'Cálculo y secuencia de operaciones',prompt:'Calcula el importe total y ordena las actuaciones administrativas.',hints:['Multiplica el precio unitario por las unidades.'],feedback:'100 × 3 = 300 €. El proceso es recibir, comprobar, registrar y archivar.',difficulty:'media',partial:true,data:x,editorial:{justification:'Practicar cálculo comercial y procedimiento administrativo',objectives:'Calcular importes y secuenciar tareas',methodology:'Resolución interactiva',instructions:'Completa los campos, observa la fórmula y ordena las actuaciones',bibliography:'Supuesto didáctico ficticio'}}}

function aedDocumentExampleData(){return {definition:{id:'factura-cumplimentable',version:'1.2',name:'Factura visual cumplimentable'},fields:[{label:'Fecha de emisión',kind:'text',accepted:['02/12/2026']},{label:'Base imponible (€)',kind:'number',correct:100,tolerance:.01},{label:'IGIC (7 %)',kind:'number',correct:7,tolerance:.01},{label:'Total factura (€)',kind:'number',correct:107,tolerance:.01}],blocks:[{kind:'text',title:'Encargo profesional',text:'Completa los datos de la factura a partir de la operación descrita. La empresa presta un servicio administrativo por importe de 100 €, sujeto al tipo didáctico de IGIC del 7 %.'},{kind:'document',title:'Factura',subtitle:'Documento mercantil · Supuesto didáctico',issuer:'Atreyu Servicios Administrativos, S.L. · CIF ficticio B00000000',recipient:'Cliente: Empresa Canaria de Prácticas, S.L.',reference:'FACTURA F-2026-1202',description:'Documento de ejemplo para cumplimentación y comprobación de importes.',columns:['Concepto','Cantidad','Precio unitario','Importe'],rows:[['Servicio administrativo','1','100,00 €','100,00 €']],indices:[0,1,2,3],footer:'Documento ficticio sin validez fiscal. El IGIC se utiliza como supuesto didáctico.'},{kind:'formula',title:'Comprobación de importes',label:'Total calculado',unit:'€',decimals:2,expression:{op:'add',left:{field:1},right:{field:2}}}]}}
function aedDocumentExampleTemplate(){const x=aedDocumentExampleData();return{schemaVersion:'1.0',kind:'aulafp360.type-template',id:'aed-factura-visual-1-2',name:'Factura visual cumplimentable',description:'Documento mercantil con campos integrados y comprobación dinámica de IGIC.',type:'aed',version:'1.2',title:'Factura visual cumplimentable',prompt:'Cumplimenta la factura a partir del supuesto profesional.',hints:['Calcula el 7 % de la base imponible y súmalo a dicha base.'],feedback:'Base 100 €, IGIC 7 €, total 107 €.',difficulty:'media',partial:true,data:x,editorial:{justification:'Practicar la cumplimentación de documentos mercantiles',objectives:'Completar una factura y calcular el IGIC',methodology:'Simulación documental',instructions:'Cumplimenta los campos de la factura y comprueba los importes',bibliography:'Supuesto didáctico ficticio'}}}

function aedScenarioExampleData(){return {definition:{id:'proceso-pedido',version:'1.3',name:'Simulador de tramitación de pedidos'},fields:[{label:'¿Se ha registrado el pedido?',kind:'select',options:['Sí','No'],accepted:['Sí']},{label:'¿Hay existencias suficientes?',kind:'select',options:['Sí','No'],accepted:['Sí']},{label:'¿Se autoriza el envío?',kind:'select',options:['Sí','No'],accepted:['Sí']},{label:'¿Se emite la factura?',kind:'select',options:['Sí','No'],accepted:['Sí']}],blocks:[{kind:'text',title:'Situación de partida',text:'Una empresa recibe un pedido de un cliente. Gestiona las decisiones siguiendo el procedimiento administrativo y observa cómo avanza el expediente.'},{kind:'scenario',title:'Simulador de gestión de pedidos',steps:[{title:'1 · Registro del pedido',text:'Comprueba que el pedido contiene los datos necesarios y registra la solicitud en el sistema.',index:0,correctFeedback:'Pedido registrado. El expediente puede pasar a la comprobación de existencias.',incorrectFeedback:'Sin registro no debe iniciarse la preparación del pedido. Revisa la recepción y los datos del cliente.'},{title:'2 · Comprobación de existencias',text:'Consulta el almacén antes de confirmar la disponibilidad de los artículos.',index:1,correctFeedback:'Hay existencias. Se puede reservar el material y preparar el envío.',incorrectFeedback:'No hay existencias suficientes. Debe iniciarse una reposición o comunicar el plazo al cliente.'},{title:'3 · Autorización del envío',text:'Comprueba que el pedido está completo y autorizado antes de expedirlo.',index:2,correctFeedback:'Envío autorizado. La mercancía puede salir del almacén.',incorrectFeedback:'El envío debe quedar detenido hasta resolver la incidencia o conseguir la autorización.'},{title:'4 · Emisión de la factura',text:'Una vez completada la operación, selecciona la actuación documental adecuada.',index:3,correctFeedback:'Factura emitida. El expediente queda documentado y listo para su archivo.',incorrectFeedback:'No emitas la factura antes de completar y documentar correctamente la operación.'}]}]}}
function aedScenarioExampleTemplate(){const x=aedScenarioExampleData();return{schemaVersion:'1.0',kind:'aulafp360.type-template',id:'aed-simulador-pedidos-1-3',name:'Simulador de tramitación de pedidos',description:'Simulación secuencial con decisiones, desbloqueo progresivo y retroalimentación inmediata.',type:'aed',version:'1.3',title:'Simulador de tramitación de pedidos',prompt:'Gestiona el proceso administrativo de un pedido desde su recepción hasta la emisión de la factura.',hints:['Sigue el procedimiento: registro, comprobación, autorización y facturación.'],feedback:'El procedimiento correcto registra el pedido, comprueba existencias, autoriza el envío y emite la factura al finalizar la operación.',difficulty:'media',partial:true,data:x,editorial:{justification:'Practicar el procedimiento administrativo de gestión de pedidos',objectives:'Aplicar las fases de tramitación de un pedido',methodology:'Simulación secuencial de decisiones',instructions:'Resuelve cada fase para desbloquear la siguiente',bibliography:'Supuesto didáctico ficticio'}}}
function aedWeightedExampleTemplate(){const t=aedExampleTemplate();t.id='aed-conciliacion-ponderada-1-4';t.name=t.title='Conciliación bancaria ponderada';t.version='1.4';t.description='El saldo ajustado representa el 50 % de la puntuación.';t.data.definition={id:'conciliacion-ponderada',version:'1.4',name:t.name};t.data.weights=[20,20,50,10];return t}
function aedCatalogHTML(){const ts=(DB.typeTemplates||[]).filter(t=>t.type==='aed');return '<div class="card"><h2>Diseñador IA · Tipos compuestos AED</h2><p>Crea diseños propios combinando bloques de consulta y respuesta; guárdalos como plantillas reutilizables.</p><div class="row"><button class="primary" onclick="aedStart()">Diseñar tipo de ejercicio con IA</button><button onclick="$(\'aedFile\').click()">Importar AED ZIP</button><button onclick="aedExportZip(aedExampleTemplate())">Descargar ejemplo AED ZIP</button><button onclick="aedPreview(aedAdvancedExampleTemplate())">Probar fórmula y ordenación</button><button onclick="aedPreview(aedDocumentExampleTemplate())">Probar documento visual</button><button onclick="aedPreview(aedScenarioExampleTemplate())">Probar simulador por estados</button><button onclick="aedPreview(aedWeightedExampleTemplate())">Probar corrección ponderada</button><button onclick="aedExportZip(aedWeightedExampleTemplate())">Descargar AED ponderado</button><button onclick="aedPreview(aedExampleTemplate())">Probar conciliación visual</button><button onclick="dl(\'Guia-AED-v1.txt\',aedGuide(),\'text/plain\')">Guía AED</button></div>'+ts.map(t=>'<div class="fileline"><b>'+esc(t.name)+' · v'+esc(t.version)+'</b><button onclick="aedPreview(DB.typeTemplates.find(t=>t.id==='+js(t.id)+'))">Probar diseño</button><button onclick="aedExportZip(DB.typeTemplates.find(t=>t.id==='+js(t.id)+'))">Exportar AED ZIP</button></div>').join('')+'</div>'}

function aedLayout(d){return {definition:[d.definition.id,d.definition.version,d.definition.name],fields:d.fields.map(f=>[f.label,f.kind,f.kind==='order'?f.items.map(x=>x.id):null]),weights:d.weights||null,blocks:d.blocks.map(b=>[b.kind,b.title,b.subtitle||'',b.indices||null,b.columns||null,b.kind==='formula'?[b.label,b.unit||'',b.decimals??2,aedFormulaShape(b.expression)]:b.kind==='scenario'?b.steps.map(x=>[x.title,x.index]):null])}}
function aedMatchesLayout(d,reference){return !aedErrors(d).length&&!aedErrors(reference).length&&JSON.stringify(aedLayout(d))===JSON.stringify(aedLayout(reference))}
function aedAIControls(f){
 if(f.type!=='aed')return '';
 const ts=(DB.typeTemplates||[]).filter(t=>t.type==='aed');
 return '<label>Diseño AED de referencia<select onchange="aiForm.aedId=this.value;aiSpec=null;aiPrompt=\'\';aiDrafts=[];aiRaw=\'\';render()"><option value="">Composición libre</option>'+ts.map(t=>'<option value="'+esc(t.id)+'" '+(f.aedId===t.id?'selected':'')+'>'+esc(t.name)+' · v'+esc(t.version)+'</option>').join('')+'</select></label><p class="muted">Si eliges un diseño, la IA variará los datos del supuesto sin cambiar la estructura de respuesta.</p>';
}

function aedTests(t){
 const q={type:'aed',data:t.data,partial:t.partial},a=aiCanonical(q),bad=a.map(()=>''),part=a.map((v,i)=>i===0?'':v);
 return [{name:'Solución completa',answer:a,expected:1},{name:'Sin respuesta',answer:bad,expected:0},{name:'Primer campo sin responder',answer:part,expected:t.partial?(t.data.weights?(100-t.data.weights[0])/100:(a.length-1)/a.length):0}].map(x=>({...x,actual:assessFraction(q,x.answer)}))
}
function aedPackage(t){
 t=typeTemplateNormalize(t);if(t.type!=='aed')throw Error('Definición AED obligatoria.');
 const tests=aedTests(t);if(tests.some(x=>Math.abs(x.expected-x.actual)>1e-9))throw Error('Fallan las pruebas de corrección.');
 return zip({'aed-definition.json':JSON.stringify(t,null,2),'manifest.json':JSON.stringify({format:'aulafp360-aed',version:'1.0',definition:t.data.definition,entry:'aed-definition.json',authority:'aed-definition.json'},null,2),'tests.json':JSON.stringify(tests,null,2),'guia.txt':aedGuide(),'prompt.txt':'Genera nuevas actividades con los mismos componentes, títulos, tipos e índices, variando los datos del supuesto.\\n'+JSON.stringify(t,null,2),'DERECHOS.txt':'Revisa autoría, originalidad, licencias y derechos de publicación antes de usar este diseño. No se declaran derechos automáticamente.'})
}
function aedExportZip(t){try{downloadBlob(safeName(t.id)+'.aed.zip',aedPackage(t))}catch(e){notify(e.message)}}
async function aedReadZip(file){
 const t=await readTeachingZIP(file,['aed-definition.json'],1000000,12,4000000);
 if(t?.type!=='aed')throw Error('El ZIP no contiene una definición AED.');
 const result=typeTemplateNormalize(t);
 if(aedTests(result).some(x=>Math.abs(x.expected-x.actual)>1e-9))throw Error('Pruebas de corrección no superadas.');
 return result;
}
async function aedImportZip(){const input=$('aedFile'),f=input.files[0];if(!f)return;try{const t=await aedReadZip(f);AED={brief:'',prompt:aedGuide(),raw:JSON.stringify(t,null,2),error:'',candidate:t,busy:false};aedDesigner()}catch(e){notify(e.message)}finally{input.value=''}}
document.body.insertAdjacentHTML('beforeend','<input id="aedFile" type="file" accept=".zip,application/zip" hidden>');
$('aedFile').onchange=aedImportZip;

function aedTemplateFor(id){const t=(DB.typeTemplates||[]).find(x=>x.id===id&&x.type==='aed');return t?typeTemplateNormalize(t):null}
function aedTemplateOptionsHTML(selected=''){
 return '<option value="">Composición AED libre</option>'+(DB.typeTemplates||[]).filter(t=>t.type==='aed').map(t=>'<option value="'+esc(t.id)+'" '+(selected===t.id?'selected':'')+'>'+esc(t.name)+' · v'+esc(t.version)+'</option>').join('')
}
function wizModuleSetAEDDesign(index,id){
 const u=WIZ?.proposal?.units?.[index];if(!u)return;
 if(id&&!aedTemplateFor(id)){notify('El diseño AED seleccionado ya no está disponible.');return}
 if(id&&!u.rows.some(r=>r.type==='aed')){notify('Esta unidad no tiene filas AED.');return}
 u.aedTemplateId=id||''
}

function aedStudioFieldCorrect(f,a){if(blank(a))return false;if(f.kind==='order'){try{const x=typeof a==='string'?JSON.parse(a):a;return Array.isArray(x)&&same(x,f.correct)}catch{return false}}if(f.kind==='number')return Number.isFinite(number(a))&&Math.abs(number(a)-f.correct)<=f.tolerance+1e-9;return Array.isArray(f.accepted)&&f.accepted.some(x=>norm(x)===norm(a))}

function aedFormulaExpected(x,fields){
 if(Object.hasOwn(x,'value'))return x.value;
 if(Object.hasOwn(x,'field'))return fields[x.field]?.correct??null;
 if(x.op==='round'){const n=aedFormulaExpected(x.value,fields);if(n===null)return null;const p=10**x.decimals;return Math.round((n+Number.EPSILON)*p)/p}
 if(x.op==='min'||x.op==='max'){const a=x.args.map(v=>aedFormulaExpected(v,fields));if(a.some(v=>v===null))return null;return x.op==='min'?Math.min(...a):Math.max(...a)}
 const a=aedFormulaExpected(x.left,fields),b=aedFormulaExpected(x.right,fields);if(a===null||b===null||x.op==='div'&&b===0)return null;
 const n=x.op==='add'?a+b:x.op==='sub'?a-b:x.op==='mul'?a*b:a/b;return Number.isFinite(n)?n:null
}

function aedWeightEditor(q){
 const d=q.data;if(aedErrors(d).length)return '';
 const n=d.fields.length,w=d.weights||d.fields.map((_,i)=>Math.floor(100/n)+(i<100%n?1:0));
 return '<details class="card" open><summary><b>Ponderación de respuestas</b></summary><p class="muted">Reparto actual: '+(q.partial?(d.weights?'personalizado':'igualitario'):'todo o nada')+'. Los porcentajes personalizados deben sumar 100. Al aplicarlos se activa la corrección parcial.</p><div class="tablewrap"><table><thead><tr><th>Campo</th><th>Peso (%)</th></tr></thead><tbody>'+d.fields.map((f,i)=>'<tr><td>'+esc(f.label)+'</td><td><input aria-label="'+esc('Peso de '+f.label)+'" type="number" min="1" max="100" step="1" value="'+w[i]+'" data-aed-weight="'+i+'" oninput="aedWeightTotal()"></td></tr>').join('')+'</tbody></table></div><p>Total: <b id="aedWeightTotal">100 %</b></p><button onclick="aedApplyWeights(false)">Aplicar ponderación</button> <button onclick="aedApplyWeights(true)">Restablecer pesos iguales</button></details>';
}
function aedWeightTotal(){const values=[...document.querySelectorAll('[data-aed-weight]')].map(x=>Number(x.value));$('aedWeightTotal').textContent=values.reduce((n,x)=>n+x,0)+' %'}
function aedApplyWeights(reset){try{
 const data=JSON.parse($('aedEditJSON').value);
 if(JSON.stringify(data.fields)!==JSON.stringify(edit.data.fields))throw Error('Aplica primero los cambios del JSON para actualizar los campos de ponderación.');
 if(reset)delete data.weights;
 else data.weights=[...document.querySelectorAll('[data-aed-weight]')].map(x=>Number(x.value));
 const errors=aedErrors(data);if(errors.length)throw Error(errors.join('; '));
 edit.data=data;if(!reset)edit.partial=true;editor();notify(reset?'Pesos iguales restaurados.':'Ponderación aplicada al borrador.');
 }catch(e){notify(e.message)}}
