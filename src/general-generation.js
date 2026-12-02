// Generic teacher workflow, one recoverable unit draft; no automatic pupil publication.
const GEN_PHASES={training:'Entrenamiento',guided:'Práctica guiada (actividades independientes)',assessment:'Portafolio evaluable',exam:'Prueba objetiva independiente'};
const GEN_MAX=500,GEN_ROW_MAX=100,GEN_BATCH=5;
function genDraft(){const d=DB.generalDraft;if(!d||!Array.isArray(d.rows))throw Error('No hay borrador activo.');return d}
function genPlan(d){const p=planFor(d.planId),u=p?.units.find(x=>x.id===d.unitId);if(!p||!u||!planValid(p)||!p.curriculum.catalogId||p.revision!==d.planRevision)throw Error('La programación debe estar validada y conservar la misma revisión.');return{p,u}}
function genTypes(p,key){const [ra,ce]=key.split(' · ');return recommendedTypes(catalogueById(p.curriculum.catalogId),catalogueCriterion(p.curriculum.catalogId,ra,ce))}
function genTotal(d){return d.rows.reduce((n,r)=>n+r.count,0)}
function genStats(d){return {target:genTotal(d),ready:d.rows.reduce((n,r)=>n+r.items.length,0),approved:d.rows.reduce((n,r)=>n+r.items.filter(x=>x.approved).length,0)}}
function genRowValid(d,r,p,u){
 if(!safeId(r.id)||!u.criteria.includes(r.key)||!genTypes(p,r.key).includes(r.type)||!Object.hasOwn(GEN_PHASES,r.phase)||!['baja','media','alta'].includes(r.difficulty)||!Number.isInteger(r.count)||r.count<1||r.count>GEN_ROW_MAX||typeof r.context!=='string'||r.context.length>6000||!Array.isArray(r.documents)||new Set(r.documents).size!==r.documents.length||r.documents.some(id=>!DB.documents.some(x=>x.id===id&&docValid(x)))||!Array.isArray(r.items)||r.items.length>r.count)throw Error('Fila de planificación no válida.');
 if(r.proKind&&(!Object.hasOwn(PRO_DOCS,r.proKind)||!PRO_DOCS[r.proKind].formats.includes(r.proFormat))||!r.proKind&&r.proFormat)throw Error('Modelo documental no válido.');
 if(r.aedTemplateId&&(r.type!=='aed'||!aedTemplateFor(r.aedTemplateId)))throw Error('Diseño AED de referencia no válido para esta fila.');
 if(!safeId(d.id)||!string(d.author)||d.author.length>200||!Object.hasOwn(LICENSES,d.license)||d.license==='Otra acordada con la entidad editora')throw Error('Autoría o licencia no válida.');
}
function genSpec(d,r,p,u){const [ra,ce]=r.key.split(' · ');return{schemaVersion:'1.0',moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,ra,ce,type:r.type,difficulty:r.difficulty,author:d.author,license:d.license,catalogId:p.curriculum.catalogId,curriculumConfirmed:true}}
function genPromptKey(q){return String(q.prompt||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,' ').trim()}
function genDuplicate(d,q,exceptId=null){return [...DB.items,...d.rows.flatMap(r=>r.items.map(x=>x.q))].some(x=>x.id!==exceptId&&x.moduleCode===q.moduleCode&&genPromptKey(x)===genPromptKey(q))}
function genClean(value,depth=0){
 if(depth>12)throw Error('Estructura demasiado profunda.');
 if(value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return value;
 if(typeof value==='string'){if(value.length>30000)throw Error('Texto demasiado largo.');return value}
 if(Array.isArray(value)){if(value.length>200)throw Error('Lista demasiado extensa.');return value.map(v=>genClean(v,depth+1))}
 if(value&&typeof value==='object'){const out={};for(const [k,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Clave no admitida.');out[k]=genClean(v,depth+1)}return out}
 throw Error('Dato JSON no admitido.');
}
function genCheckItem(q,d,r,p,u){
 const spec=genSpec(d,r,p,u);for(const [k,v] of Object.entries(spec))if(q[k]!==v)throw Error('Metadato distinto: '+k);
 if(r.aedTemplateId){const t=aedTemplateFor(r.aedTemplateId);if(!t||!aedMatchesLayout(q.data,t.data))throw Error('La actividad no respeta la estructura del diseño AED seleccionado.');}
 const errors=[...validate(q),...catalogueResourceErrors(q),...editorialErrors({...q,editorial:{...q.editorial,originality:true,licenseAccepted:true,revisionAccepted:true}})];
 if(q.caseId)errors.push('Los expedientes encadenados requieren el generador específico.');if(r.phase==='exam'&&q.hints.length)errors.push('Las pruebas no incluyen pistas.');
 if(q.documents.some(id=>!r.documents.includes(id)||!DB.documents.some(x=>x.id===id&&docValid(x))))errors.push('Documento no autorizado.');
 if(q.type==='journal'&&q.data.accepted.some(a=>a.some(x=>!/^\d{3,8}$/.test(x[0]))))errors.push('Cuenta contable no numérica.');
 if(errors.length)throw Error(errors.join('; '));
 if(q.type!=='open_response'&&assessFraction(q,aiCanonical(q))!==1)throw Error('La respuesta prevista no obtiene puntuación completa en el motor.');
 return q
}
function genNormalize(raw,d,r,p,u,id=null){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Actividad no válida.');
 const spec=genSpec(d,r,p,u);for(const [k,v] of Object.entries(spec))if(Object.hasOwn(raw,k)&&raw[k]!==v)throw Error('El modelo alteró '+k);
 if(raw.caseId)throw Error('No se admiten casos encadenados en este lote.');
 const allowed=['title','prompt','hints','feedback','partial','data','documents','editorial'];
 const q={...newItem(r.type),...spec,id:id||uid('act'),caseId:'',caseTitle:'',caseIntro:'',caseStep:1};
 for(const k of allowed)if(Object.hasOwn(raw,k))q[k]=genClean(raw[k]);
 if(!raw.data||!string(raw.title)||!string(raw.prompt)||!string(raw.feedback)||!Array.isArray(raw.hints)||!raw.editorial||typeof raw.editorial!=='object'||Array.isArray(raw.editorial))throw Error('Faltan datos, enunciado, pistas, solución razonada o ficha editorial.');
 const ed=editorialDefaults();for(const k of ['justification','objectives','methodology','bibliography','instructions','thirdParty'])if(Object.hasOwn(q.editorial,k))ed[k]=q.editorial[k];
 ed.aiAssisted=true;ed.originality=false;ed.licenseAccepted=false;ed.revisionAccepted=false;
 if(!string(ed.bibliography))ed.bibliography=p.curriculum.source;
 if(!Array.isArray(ed.thirdParty)||!ed.thirdParty.every(string))throw Error('Referencias de terceros no válidas.');
 q.editorial=ed;q.curricularReference=catalogueActivityMeta(q);
 if(r.phase==='exam')q.hints=[];
 return genCheckItem(q,d,r,p,u)
}
// The model supplies pedagogical content only. Studio owns IDs, curricular
// metadata, authorship, licensing, validation and review state.
function generationDataRules(type){
 if(type==='aed')return 'AED 1.4: data.weights opcional: un entero positivo por campo, suma 100, se aplica solo con partial=true. data.definition con id, version y name; data.fields number (correct,tolerance), text (accepted), select (options,accepted) u order (items [{id,text}], correct con todos los ID en orden). data.blocks: text, table, form/grid, document (cabecera opcional, columns, rows, indices de fields), scenario (steps secuenciales con index de campos select, title, text y feedback de acierto/error) o formula. formula requiere title,label,unit opcional,decimals 0–4 y expression AST segura: {value:n}, {field:i}, {op:add|sub|mul|div,left,right}, {op:min|max,args:[...]}, {op:round,value,decimals}. Solo referencias a campos numéricos. Cada campo aparece una sola vez en form/grid/document/scenario. No código, eval ni funciones arbitrarias. Conserva exactamente la estructura si se indica diseño de referencia.';
 if(type==='journal')return 'data.rows entero 2–30; data.accepted es una lista de soluciones alternativas; cada solución contiene filas [cuenta como texto numérico, debe número, haber número]. Solo un lado positivo por fila; suma Debe = suma Haber en céntimos. En 0441 usa PGC-PYMES a tres dígitos, excepto subcuentas IGIC didácticas 4727/4777 si procede.';
 if(type==='ledger'||type==='trial_balance'||type==='annual_accounts')return 'data.fields: cada etiqueta única Cuenta o partida | Columna. Columnas exactas: '+({ledger:'Debe, Haber, Saldo deudor, Saldo acreedor',trial_balance:'Sumas Debe, Sumas Haber, Saldo deudor, Saldo acreedor',annual_accounts:'Importe'}[type])+'. Cada campo kind number, correct y tolerance números. Incluye datos suficientes, totales y comprobaciones.';
 if(type==='open_response')return 'data.reference contiene solución completa; maxLength entero; rubric con indicadores de id único, label, weight positivos que suman exactamente 100 y levels con puntos numéricos distintos ordenados de 0 a 10, descripción de cada nivel.';
 if(CT.includes(type))return 'Usa opciones {id,text} con IDs únicos. correct debe ser un ID de options (o lista de IDs solo si la plantilla muestra una lista); no uses el texto de la respuesta como ID.';
 if(type==='ordering'||type==='matching')return 'IDs únicos y correct contiene los IDs en orden, no sus textos. Para matching, un ID de right por cada elemento de left.';
 if(type==='numeric')return 'correct y tolerance son números JSON finitos, no cadenas ni expresiones; unidades en enunciado.';
 if(type==='text')return 'accepted es una lista de respuestas textuales explícitas equivalentes, no una explicación.';
 if(type==='xlsx_submission')return 'Etiquetas Hoja!B5 o Hoja!B5 | fórmula, valores comprobables; no comprueba diseño visual.';
 if(type==='docx_submission')return 'Etiquetas Párrafo N o Contiene, kind text, accepted lista de cadenas.';
 return 'data.fields con label único, kind number/text/select. number: correct y tolerance numéricos. text: accepted lista de textos. select: options lista de textos y accepted subconjunto exacto.';
}
function generationContentTemplate(type,exam=false){
 const data=blankData(type);
 if(type==='open_response')data.reference='Respuesta de referencia desarrollada';
 return {title:'Título específico',prompt:'Enunciado autosuficiente',hints:exam?[]:['Pista progresiva'],feedback:'Solución razonada y comprobable',partial:false,data,documents:[],editorial:{justification:'Justificación pedagógica',objectives:'Objetivos y contenidos',methodology:'Metodología',bibliography:'Fuente verificable o supuesto didáctico propio',instructions:'Instrucciones de resolución',thirdParty:[]}};
}
function genTemplate(d,r,p,u){return generationContentTemplate(r.type,r.phase==='exam')}
function generationDecodeJSON(raw){
 if(typeof raw!=='string'||!raw.trim()||raw.length>2000000)throw Error('Respuesta vacía o superior a 2 MB. Solicita un lote menor.');
 let t=raw.replace(/^\uFEFF/,'').trim();
 const fenced=t.match(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i);
 if(fenced)t=fenced[1].trim();
 try{return JSON.parse(t)}catch(e){
  if(!/[}\]]$/.test(t))throw Error('Respuesta JSON incompleta o truncada. Reduce el tamaño del lote o aumenta los tokens de salida. No se ha incorporado nada.');
  throw Error('JSON inválido: '+e.message+'. Pide a la IA que devuelva exclusivamente el objeto JSON completo, sin explicaciones ni comas finales.');
 }
}
function generationPromptBase(type,n,exam,context){
 return [
  'Eres diseñador de actividades de Formación Profesional en castellano de España.',
  'Devuelve exclusivamente JSON válido: un objeto con la clave items y exactamente '+n+' elementos. Sin Markdown ni texto exterior.',
  'Cada elemento contiene SOLO el contenido de la plantilla. Studio asigna ID, currículo, módulo, autor, licencia y dificultad; no los incluyas.',
  'Tipo requerido: '+type+' ('+TYPES[type]+'). '+generationDataRules(type),
  exam?'hints debe ser []. No reveles las respuestas en el enunciado.':'Incluye pistas progresivas sin revelar directamente la solución.',
  'Usa datos ficticios suficientes, soluciones verificables y diferentes enunciados. No inventes normas, fuentes, personas, derechos ni documentos. Si faltan reglas fiscales, usa un supuesto didáctico explícito; en Canarias IGIC, no IVA salvo instrucción expresa.',
  'Respeta exactamente los nombres y tipos JSON de la plantilla; sustituye todos los ejemplos. No añadas HTML, archivos ni claves ajenas. Para campos documentales utiliza solo IDs autorizados y no supongas contenido que no se ha facilitado.',
  'Comprueba cálculos, rúbricas, correspondencia de opciones y número de elementos antes de responder.',
  'CONTEXTO Y RESTRICCIONES: '+JSON.stringify(context),
  'PLANTILLA DE CADA ELEMENTO: '+JSON.stringify(generationContentTemplate(type,exam))
 ].join('\n');
}
function genPrompt(d,r,p,u,n,change=null){
 const [ra,ce]=r.key.split(' · '),c=catalogueCriterion(p.curriculum.catalogId,ra,ce);
 const previous=[...DB.items,...d.rows.flatMap(x=>x.items.map(y=>y.q))].filter(q=>q.moduleCode===p.moduleCode&&q.ra===ra&&q.ce===ce&&q.id!==change?.id).slice(-12).map(q=>q.prompt.slice(0,200));
 let prompt=generationPromptBase(r.type,n,r.phase==='exam',{criterion:catalogueText(c),context:r.context,phase:GEN_PHASES[r.phase],difficulty:r.difficulty,allowedDocuments:r.documents.map(id=>({id,name:DB.documents.find(x=>x.id===id)?.name})),avoid:previous,professionalDocument:proDocDraftPrompt(r),revision:change});
 if(r.proKind)prompt+='\nIncluye además professionalDocument según el modelo documental indicado en contexto.';
 if(r.type==='aed'&&r.aedTemplateId){const t=aedTemplateFor(r.aedTemplateId);if(!t)throw Error('Diseño AED de referencia no disponible.');prompt+='\nDISEÑO AED FIJO: '+JSON.stringify(t.data)+'\nConserva exactamente la identidad, los campos, sus tipos, las etiquetas, los identificadores de orden, los bloques, los títulos, las columnas, los índices y data.weights si existe. Cambia únicamente los datos del supuesto, opciones y soluciones. No añadas código ni componentes.';}
 return prompt;
}
function genDecode(raw){
 const x=generationDecodeJSON(raw),items=Array.isArray(x)?x:Array.isArray(x?.items)?x.items:[x];
 if(!items.length||items.length>10)throw Error('Respuesta: 1–10 actividades.');return items;
}
function genReceive(d,rowId,raw,limit){
 const {p,u}=genPlan(d),r=d.rows.find(x=>x.id===rowId);if(!r)throw Error('Fila retirada.');genRowValid(d,r,p,u);
 const input=genDecode(raw),errors=[];let accepted=0;
 if(input.length>limit||input.length>r.count-r.items.length)throw Error('La IA excede la cantidad solicitada. No se incorpora ninguna actividad.');
 for(const [i,x] of input.entries())try{const q=genNormalize(x,d,r,p,u);if(genDuplicate(d,q))throw Error('Enunciado duplicado');const proDocument=proDocDraftSpec(r,x);r.items.push({q,approved:false,revision:1,history:[],proDocument,proReviewed:!proDocument});accepted++}catch(e){errors.push('Actividad '+(i+1)+': '+e.message)}
 if(input.length!==limit)errors.push('Recibidas '+input.length+' de '+limit+' solicitadas.');
 return{accepted,errors}
}
function genSetup(planId='',unitId=''){
 const plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId),p=plans.find(x=>x.id===planId)||plans[0],u=p?.units.find(x=>x.id===unitId)||p?.units[0];
 modal('Plan de generación curricular',!p||!u?'<p>Registra una programación vinculada al catálogo curricular, con una unidad y CE validados.</p>':'<p>Define una matriz de cantidades por criterio, modalidad, tipo y dificultad. El catálogo determina los tipos compatibles. No se generan instrumentos de alumno.</p><div class="grid"><label>Programación<select onchange="genSetup(this.value)">'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(p.id===x.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group)+'</option>').join('')+'</select></label><label>Unidad<select onchange="genSetup('+js(p.id)+',this.value)">'+p.units.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===u.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label><label>Autoría responsable<input id="genAuthor" value="'+esc(SETTINGS.teacherName||'')+'"></label><label>Licencia propuesta<select id="genLicense">'+Object.keys(LICENSES).filter(k=>k!=='Otra acordada con la entidad editora').map(k=>'<option '+(k==='CC BY-SA 4.0'?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label></div><button class="primary" onclick="genCreate('+js(p.id)+','+js(u.id)+')">Crear matriz de generación</button>')
}
function genCreate(planId,unitId){try{
 if(genBusy)throw Error('Hay una generación en curso.');
 const p=planFor(planId),u=p?.units.find(x=>x.id===unitId),author=$('genAuthor').value.trim(),license=$('genLicense').value;
 if(!p||!u||!p.curriculum.catalogId||!planValid(p)||!u.criteria.length||!author||!Object.hasOwn(LICENSES,license))throw Error('Completa programación, unidad, autoría y licencia.');
 if(DB.generalDraft&&!confirm('¿Sustituir el borrador activo? Exporta antes una copia si deseas conservarlo.'))return;
 DB.generalDraft={id:uid('gen'),planId:p.id,unitId:u.id,planRevision:p.revision,author,license,rows:[],issues:[],createdAt:new Date().toISOString()};persist();genReview()
 }catch(e){notify(e.message)}}
function genOptions(p,u,key){return genTypes(p,key).map(t=>'<option value="'+esc(t)+'">'+esc(TYPES[t])+'</option>').join('')}
function genAddModal(key=''){try{if(genBusy)return;const d=genDraft(),{p,u}=genPlan(d);key=u.criteria.includes(key)?key:u.criteria[0];
 modal('Añadir fila a la matriz','<label>RA / CE<select id="genKey" onchange="genChangeCriterion(this.value)">'+u.criteria.map(k=>'<option value="'+esc(k)+'" '+(key===k?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label><p id="genLiteral">'+esc(catalogueText(catalogueCriterion(p.curriculum.catalogId,...key.split(' · '))))+'</p><div class="grid"><label>Tipo<select id="genType">'+genOptions(p,u,key)+'</select></label><label>Modalidad<select id="genPhase">'+Object.entries(GEN_PHASES).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>Dificultad<select id="genDifficulty"><option>baja</option><option selected>media</option><option>alta</option></select></label><label>Número de actividades<input id="genCount" type="number" min="1" max="100" step="1" value="10"></label></div><label>Contexto y condiciones (solo datos ficticios o públicos)<textarea id="genContext" maxlength="6000"></textarea></label><div class="grid"><label>Nuevo documento por actividad<select id="genProKind" onchange="genProFormat(this.value)">'+proDocKindOptions('',true)+'</select></label><label>Formato<select id="genProFormat"><option value="">—</option></select></label></div><p class="muted">Opcional. La IA propone los datos y Studio crea el archivo localmente tras la revisión. Un documento nuevo por actividad.</p><details><summary>Documentos ya registrados (solo referencias autorizadas)</summary>'+DB.documents.map(x=>'<label class="pick"><input type="checkbox" data-gen-doc="'+esc(x.id)+'"> '+esc(x.name)+'</label>').join('')+'</details><button class="primary" onclick="genAdd()">Añadir fila</button><button onclick="genReview()">Volver</button>')
 }catch(e){notify(e.message)}}
function genChangeCriterion(key){try{const {p,u}=genPlan(genDraft());$('genType').innerHTML=genOptions(p,u,key);$('genLiteral').textContent=catalogueText(catalogueCriterion(p.curriculum.catalogId,...key.split(' · ')))}catch(e){notify(e.message)}}
function genAdd(){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r={id:uid('row'),key:$('genKey').value,type:$('genType').value,phase:$('genPhase').value,difficulty:$('genDifficulty').value,count:Number($('genCount').value),context:$('genContext').value.trim(),proKind:$('genProKind').value,proFormat:$('genProFormat').value,documents:[...document.querySelectorAll('[data-gen-doc]:checked')].map(x=>x.dataset.genDoc),items:[]};genRowValid(d,r,p,u);if(genTotal(d)+r.count>GEN_MAX)throw Error('Máximo de 500 actividades por borrador.');d.rows.push(r);DB.generalDraft=d;persist();genReview()}catch(e){notify(e.message)}}
let genBusy=false,genStop=false,genActiveRow='',genPage=0;
function genReview(rowId=genActiveRow,n=0){try{
 const d=genDraft(),stats=genStats(d),r=d.rows.find(x=>x.id===rowId)||d.rows[0];genActiveRow=r?.id||'';genPage=Math.max(0,Math.min(n,Math.ceil((r?.items.length||0)/15)-1));const {p,u}=genPlan(d);
 modal('Producción curricular · '+stats.ready+'/'+stats.target,'<p><b>'+esc(p.moduleName+' · '+u.title)+'</b> · '+stats.approved+' aprobadas · '+(stats.target-stats.ready)+' por generar</p>'+(d.batchTotal>1?'<div class="notice">Unidad '+d.batchIndex+'/'+d.batchTotal+' · '+(DB.generalQueue||[]).length+' unidades pendientes en cola.</div>':'')+'<div class="row"><button onclick="genAddModal()" '+(genBusy?'disabled':'')+'>+ Fila</button><button onclick="genQuickModal()" '+(genBusy?'disabled':'')+'>Distribuir por todos los CE</button><button onclick="genAuto()" '+(genBusy||stats.ready===stats.target?'disabled':'')+'>Generar pendientes por API</button><button onclick="genStop=true" '+(!genBusy?'disabled':'')+'>Detener tras lote actual</button><button onclick="dl(\'borrador-curricular.json\',JSON.stringify(genDraft(),null,2))">Guardar borrador JSON</button></div><div class="tablewrap"><table><thead><tr><th>RA / CE</th><th>Modalidad / tipo</th><th>Dificultad</th><th>Previstas</th><th>Generadas</th><th>Aprobadas</th><th></th></tr></thead><tbody>'+d.rows.map(x=>'<tr><td>'+esc(x.key)+'</td><td>'+esc(GEN_PHASES[x.phase]+' · '+TYPES[x.type]+(x.aedTemplateId?' · AED: '+(aedTemplateFor(x.aedTemplateId)?.name||x.aedTemplateId):'')+(x.proKind?' · '+PRO_DOCS[x.proKind].label+' ('+x.proFormat.toUpperCase()+')':''))+'</td><td>'+esc(x.difficulty)+'</td><td>'+x.count+'</td><td>'+x.items.length+'</td><td>'+x.items.filter(y=>y.approved).length+'</td><td><button onclick="genReview('+js(x.id)+')">Ver</button> <button '+(genBusy?'disabled':'')+' onclick="genResizeModal('+js(x.id)+')">Cantidad</button> '+(!x.items.length?'<button '+(genBusy?'disabled':'')+' onclick="genEditRow('+js(x.id)+')">Editar fila</button>':'')+'</td></tr>').join('')+'</tbody></table></div><h3>Cobertura planificada</h3>'+u.criteria.map(k=>{const a=d.rows.filter(x=>x.key===k),ev=a.filter(x=>['assessment','exam'].includes(x.phase)).reduce((n,x)=>n+x.count,0);return '<span class="pill">'+esc(k)+': '+a.reduce((n,x)=>n+x.count,0)+' previstas · '+ev+' evaluables</span>'}).join('')+(r?'<h3>'+esc(r.key+' · '+TYPES[r.type]+' · '+GEN_PHASES[r.phase])+'</h3><div class="row"><button '+(genBusy||r.items.length===r.count?'disabled':'')+' onclick="genBatchModal('+js(r.id)+')">Preparar siguiente lote</button><button '+(genBusy?'disabled':'')+' onclick="genApproveRow('+js(r.id)+')">Aprobar fila revisada</button></div>'+r.items.slice(genPage*15,genPage*15+15).map((x,i)=>'<div class="step"><b>'+esc(x.q.title)+' · '+(x.approved?'Aprobada':'Pendiente')+' · Rev. '+x.revision+'</b><p>'+esc(x.q.prompt)+'</p><details><summary>Solución y ficha</summary><pre style="white-space:pre-wrap">'+esc(editorialSolution(x.q))+'</pre><p>'+esc(x.q.feedback)+'</p><p>'+esc(x.q.editorial.instructions)+'</p></details>'+(x.proDocument?'<p class="muted">Documento: '+esc(PRO_DOCS[x.proDocument.kind].label)+' · '+(x.proReviewed?'Revisado':'Pendiente de revisión')+'</p><button '+(genBusy?'disabled':'')+' onclick="proDocDraftModal('+js(r.id)+','+(genPage*15+i)+')">Revisar documento</button>':'')+'<div class="row"><button '+(genBusy?'disabled':'')+' onclick="genApprove('+js(r.id)+','+(genPage*15+i)+')">'+(x.approved?'Retirar aprobación':'Aprobar')+'</button><button '+(genBusy?'disabled':'')+' onclick="genRevisionModal('+js(r.id)+','+(genPage*15+i)+')">Pedir modificación</button><button '+(genBusy?'disabled':'')+' onclick="genPreview('+js(r.id)+','+(genPage*15+i)+')">Probar interacción</button></div></div>').join('')+'<div class="row"><button '+(genPage?'':'disabled')+' onclick="genReview('+js(r.id)+','+(genPage-1)+')">Anterior</button><span>Página '+(genPage+1)+'</span><button '+((genPage+1)*15<r.items.length?'':'disabled')+' onclick="genReview('+js(r.id)+','+(genPage+1)+')">Siguiente</button></div>':'')+(d.issues?.length?'<details open><summary>Últimas incidencias</summary>'+d.issues.slice(-10).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':'')+'<button class="primary" '+(!genBusy&&stats.target>0&&stats.approved===stats.target?'':'disabled')+' onclick="genCommit()">Incorporar banco aprobado</button>');
 }catch(e){notify(e.message)}}
function genResizeModal(id){const r=genDraft().rows.find(x=>x.id===id);if(!r)return;modal('Modificar cantidad','<p>Las actividades conservadas mantienen su aprobación. Cero retira toda la fila.</p><label>Nueva cantidad<input id="genNewCount" type="number" min="0" max="100" value="'+r.count+'"></label><label>Motivo<textarea id="genReason" maxlength="2000"></textarea></label><button class="primary" onclick="genResize('+js(id)+')">Aplicar</button><button onclick="genReview('+js(id)+')">Cancelar</button>')}
function genResize(id){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),v=$('genNewCount').value,n=Number(v),reason=$('genReason').value.trim();if(v===''||!Number.isInteger(n)||n<0||n>GEN_ROW_MAX||!reason||genTotal(d)-r.count+n>GEN_MAX)throw Error('Cantidad o motivo no válido.');if(n<r.items.length&&!confirm('Se retirarán '+(r.items.length-n)+' actividades, incluidas las aprobadas. ¿Continuar?'))return;r.history=[...(r.history||[]),{at:new Date().toISOString(),reason,previous:r.count,count:n}];r.count=n;r.items=r.items.slice(0,n);if(!n)d.rows=d.rows.filter(x=>x.id!==id);else genRowValid(d,r,p,u);DB.generalDraft=d;persist();genReview(id)}catch(e){notify(e.message)}}
function genBatchModal(id){try{const d=genDraft(),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),n=Math.min(GEN_BATCH,r.count-r.items.length);if(!n||genBusy)return;const prompt=genPrompt(d,r,p,u,n);
 modal('Lote de '+n+' actividades','<p>Solo se aceptarán actividades válidas y distintas. Si faltan actividades, quedarán pendientes.</p><label>Prompt para IA externa o API<textarea id="genPrompt" rows="12" readonly>'+esc(prompt)+'</textarea></label><button onclick="dl(\'encargo-curricular.txt\',$(\'genPrompt\').value,\'text/plain\')">Descargar prompt</button><button onclick="genOneAPI('+js(id)+','+n+')">Solicitar por API</button><label>Respuesta JSON<textarea id="genRaw" rows="10"></textarea></label><button class="primary" onclick="genApplyBatch('+js(id)+','+n+')">Validar respuesta</button><button onclick="genReview('+js(id)+')">Volver</button>')
 }catch(e){notify(e.message)}}
function genApplyBatch(id,n){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),out=genReceive(d,id,$('genRaw').value,n);d.issues.push(...out.errors);DB.generalDraft=d;persist();genReview(id);notify(out.accepted+' actividades válidas incorporadas al borrador.')}catch(e){notify(e.message)}}
async function genOneAPI(id,n){if(genBusy)return;try{if(!window.studioDesktop?.generate)throw Error('En HTML utiliza el prompt externo.');if(!confirm('¿Has revisado el prompt y autorizas su envío sin datos personales al proveedor configurado? Puede tener coste.'))return;genBusy=true;const el=$('genRaw'),r=await window.studioDesktop.generate({prompt:$('genPrompt').value});if($('genRaw')===el)el.value=r.content;else notify('Ventana cerrada. No se aplicó ningún cambio.')}catch(e){notify(e.message)}finally{genBusy=false}}
async function genAuto(){if(genBusy)return;try{
 if(!window.studioDesktop?.generate)throw Error('En HTML prepara los lotes y pega las respuestas de una IA externa.');
 const d=genDraft(),{p,u}=genPlan(d);if(!d.rows.length)return;for(const r of d.rows)genRowValid(d,r,p,u);
 const planned=d.rows.reduce((n,r)=>n+Math.ceil((r.count-r.items.length)/GEN_BATCH),0);if(!planned)return;
 if(!confirm('Se enviarán hasta '+Math.min(20,planned)+' lotes de un máximo de '+GEN_BATCH+' actividades en esta ejecución. Revisa antes el contexto, los documentos referenciados y la configuración del proveedor. Confirma que no hay datos personales ni información reservada. Puede tener coste. ¿Continuar?'))return;
 genBusy=true;genStop=false;let calls=0;genReview();while(!genStop&&calls<20&&$('modal').open&&$('modalTitle').textContent.startsWith('Producción curricular')){
  const cur=genDraft();if(cur.id!==d.id)break;const {p,u}=genPlan(cur),row=cur.rows.find(r=>r.items.length<r.count);if(!row)break;const n=Math.min(GEN_BATCH,row.count-row.items.length),prompt=genPrompt(cur,row,p,u,n);calls++;
  const res=await window.studioDesktop.generate({prompt});if(genDraft().id!==d.id)break;
  const next=clone(genDraft()),out=genReceive(next,row.id,res.content,n);next.issues.push(...out.errors);DB.generalDraft=next;persist();if($('modal').open&&$('modalTitle').textContent.startsWith('Producción curricular'))genReview(row.id);else genStop=true;if(out.accepted!==n||out.errors.length){notify('Lote incompleto. Corrige las incidencias y continúa.');break}
 }
 }catch(e){try{const d=genDraft();d.issues.push(String(e.message));persist()}catch{}notify(e.message)}finally{genBusy=false;if($('modal').open&&$('modalTitle').textContent.startsWith('Producción curricular'))genReview()}}
function genApprove(id,i){try{if(genBusy)return;const r=genDraft().rows.find(r=>r.id===id),x=r?.items[i];if(!x)return;if(!x.approved)proDocDraftCheck(r,x);x.approved=!x.approved;persist();genReview(id,genPage)}catch(e){notify(e.message)}}
function genApproveRow(id){try{if(genBusy)return;const r=genDraft().rows.find(x=>x.id===id);if(!r)return;for(const x of r.items)proDocDraftCheck(r,x);if(!confirm('¿Has revisado todos los enunciados, soluciones, documentos y adecuación curricular de esta fila?'))return;r.items.forEach(x=>x.approved=true);persist();genReview(id,genPage)}catch(e){notify(e.message)}}
async function genPreview(id,i){try{const x=genDraft().rows.find(r=>r.id===id).items[i],q=clone(x.q),docs=[...DB.documents];if(x.proDocument){const doc=await proDocRender(x.proDocument);docs.push(doc);q.documents.push(doc.id)}const s=newStage('assessment');s.pool=[q.id];s.count=1;preview(build({...clone(DB.project),coverageVersion:0,curriculum:null,planning:null,special:null,primaryRAs:[],kind:'portfolio',title:'Vista previa · '+q.title,moduleCode:q.moduleCode,moduleName:q.moduleName,stages:[s],weights:{}},[q],docs))}catch(e){notify(e.message)}}
function genRevisionModal(id,i){const d=genDraft(),r=d.rows.find(x=>x.id===id),x=r.items[i];modal('Modificar · '+x.q.title,'<p>'+esc(x.q.prompt)+'</p><label>Petición de modificación<textarea id="genReason" maxlength="2000" placeholder="Indica qué quieres cambiar"></textarea></label><button onclick="genRevisionPrompt('+js(id)+','+i+')">Preparar petición IA</button><details><summary>Edición manual del JSON de contenido</summary><textarea id="genManual" rows="15">'+esc(JSON.stringify({...x.q,...(x.proDocument?{professionalDocument:x.proDocument}:{})},null,2))+'</textarea><button onclick="genRevisionSave('+js(id)+','+i+',false)">Validar edición manual</button></details><button onclick="genReview('+js(id)+','+genPage+')">Cancelar</button>')}
function genRevisionPrompt(id,i){try{const d=genDraft(),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),x=r.items[i],reason=$('genReason').value.trim();if(!reason)throw Error('Escribe la petición.');const prompt=genPrompt(d,r,p,u,1,{id:x.q.id,request:reason,original:{...x.q,...(x.proDocument?{professionalDocument:x.proDocument}:{})}});modal('Propuesta de modificación','<p>La actividad anterior no cambia hasta validar y aprobar una nueva versión. El tipo, CE, modalidad y dificultad de la fila se conservan; para otro tipo o dificultad crea otra fila.</p><label>Petición<textarea id="genReason" readonly>'+esc(reason)+'</textarea></label><label>Prompt<textarea id="genPrompt" readonly rows="10">'+esc(prompt)+'</textarea></label><button onclick="dl(\'revision-curricular.txt\',$(\'genPrompt\').value,\'text/plain\')">Descargar prompt</button><button onclick="genOneAPI('+js(id)+',1)">Solicitar por API</button><label>Respuesta JSON<textarea id="genRaw" rows="10"></textarea></label><button onclick="genRevisionSave('+js(id)+','+i+',true)">Validar y revisar propuesta</button><button onclick="genReview('+js(id)+')">Cancelar</button>')}catch(e){notify(e.message)}}
function genRevisionSave(id,i,ai){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),x=r.items[i],reason=$('genReason').value.trim();if(!reason)throw Error('Indica el motivo.');const a=genDecode($(ai?'genRaw':'genManual').value);if(a.length!==1)throw Error('Se requiere una sola actividad.');const q=genNormalize(a[0],d,r,p,u,x.q.id),proDocument=proDocDraftSpec(r,a[0]);if(genDuplicate(d,q,x.q.id))throw Error('Enunciado duplicado con otra actividad.');q.editorial.aiAssisted=ai||x.q.editorial.aiAssisted;if(!confirm('¿Guardar la nueva versión como pendiente de revisión? La solución debe comprobarse de nuevo.'))return;x.history.push({at:new Date().toISOString(),reason,revision:x.revision,previous:clone(x.q),previousDocument:clone(x.proDocument||null),method:ai?'ia':'manual'});x.q=q;x.proDocument=proDocument;x.proReviewed=!proDocument;x.revision++;x.approved=false;DB.generalDraft=d;persist();genReview(id,genPage)}catch(e){notify(e.message)}}
async function genCommit(){
 if(genBusy)return;let next=false,nextInfo='';
 try{
  const d=clone(genDraft()),{p,u}=genPlan(d),stats=genStats(d);
  if(!stats.target||stats.target>GEN_MAX||stats.approved!==stats.target||stats.ready!==stats.target)throw Error('Completa y aprueba todas las cantidades solicitadas.');
  const items=[];
  for(const r of d.rows){genRowValid(d,r,p,u);for(const x of r.items){genCheckItem(x.q,d,r,p,u);proDocDraftCheck(r,x);if(genDuplicate(d,x.q,x.q.id)||DB.items.some(q=>q.id===x.q.id)||items.some(q=>q.id===x.q.id))throw Error('Conflicto de actividad.');items.push({...clone(x.q),generationSet:d.id,generationRow:r.id,generationPhase:r.phase,generationRevision:x.revision})}}
  const missing=u.criteria.filter(k=>!d.rows.some(r=>r.key===k&&['assessment','exam'].includes(r.phase)&&r.count>0));
  if(!confirm('¿Incorporar '+items.length+' actividades de «'+u.title+'» al banco docente? Se conservarán como banco independiente de esta unidad.'+(missing.length?' Aviso: sin actividades evaluables en '+missing.join(', ')+'.':'')+' ¿Continuar?'))return;
  genBusy=true;const snapshot=JSON.stringify(genDraft()),newDocs=[],byId=new Map(items.map(q=>[q.id,q]));
  for(const r of d.rows)for(const x of r.items)if(x.proDocument){const doc=await proDocRender(x.proDocument),q=byId.get(x.q.id);newDocs.push(doc);q.documents.push(doc.id);q.editorial.thirdParty=[...new Set([...q.editorial.thirdParty,'Documento de simulación generado localmente; revisar derechos.'])];}
  if(JSON.stringify(genDraft())!==snapshot)throw Error('El borrador cambió durante la generación.');
  genPlan(d);for(const q of items){if(DB.items.some(a=>a.id===q.id)||q.documents.some(id=>![...DB.documents,...newDocs].some(z=>z.id===id&&docValid(z))))throw Error('Conflicto en actividad o documento.');}
  DB.documents.push(...newDocs);DB.items.push(...items);DB.generalSets=Array.isArray(DB.generalSets)?DB.generalSets:[];
  DB.generalSets.push({id:d.id,title:u.title,moduleCode:p.moduleCode,planId:p.id,unitId:u.id,author:d.author,batchId:d.batchId||null,batchIndex:d.batchIndex||1,batchTotal:d.batchTotal||1,wizard:d.wizard?clone(d.wizard):null,rows:d.rows.map(r=>({key:r.key,type:r.type,difficulty:r.difficulty,phase:r.phase,count:r.count,ids:r.items.map(x=>x.q.id),history:clone(r.history||[]),activityHistory:r.items.filter(x=>x.history.length).map(x=>({id:x.q.id,history:clone(x.history)})),documentModels:r.items.filter(x=>x.proDocument).map(x=>({id:x.q.id,model:clone(x.proDocument)}))}))});
  const queue=Array.isArray(DB.generalQueue)?DB.generalQueue.slice():[];
  if(queue.length){DB.generalDraft=queue.shift();DB.generalQueue=queue;next=true;const nextPlan=planFor(DB.generalDraft.planId),nextUnit=nextPlan?.units.find(x=>x.id===DB.generalDraft.unitId);nextInfo='Banco de «'+u.title+'» incorporado. A continuación: unidad '+DB.generalDraft.batchIndex+'/'+DB.generalDraft.batchTotal+' · '+(nextUnit?.title||'siguiente unidad')+'.'}
  else{delete DB.generalDraft;DB.generalQueue=[];nextInfo='Banco de «'+u.title+'» incorporado. Todos los bancos de la programación están completados.'}
  persist();$('modal').close();if(!next)go('bank');notify(nextInfo);
 }catch(e){notify(e.message)}
 finally{genBusy=false;if(next)genReview()}
}
function genSavedHTML(){
 const queue=Array.isArray(DB.generalQueue)?DB.generalQueue:[],draft=DB.generalDraft,sets=DB.generalSets||[],batches={};
 for(const set of sets)if(set.batchId){if(!batches[set.batchId])batches[set.batchId]=[];batches[set.batchId].push(set)}
 const batchHTML=Object.entries(batches).map(([id,rows])=>{
  const total=rows[0].batchTotal||rows.length,complete=rows.length===total,unitIds=new Set(rows.map(x=>x.unitId));
  const ready=complete&&rows.every(set=>{try{return genSetItems(set.id).items.every(q=>!editorialErrors(q).length)}catch{return false}});
  const archived=DB.instruments.filter(p=>p.planning?.planId===rows[0].planId&&unitIds.has(p.planning.unitId)).length,done=archived>=total*2;
  return '<div class="notice"><b>Programación modular · '+esc(rows[0].moduleCode)+' · '+rows.length+'/'+total+' unidades</b><p>'+(done?'Los '+archived+' instrumentos de esta programación ya están archivados. Están disponibles en Evaluación e informes.':ready?'Todos los bancos están incorporados y tienen revisión editorial. Puedes archivar los '+(total*2)+' instrumentos del módulo.':'Completa la generación de las unidades y su revisión editorial para archivar los '+(total*2)+' instrumentos.')+'</p><button class="primary" '+(ready&&!done?'':'disabled')+' onclick="wizArchiveModuleInstruments('+js(id)+')">'+(done?'Instrumentos archivados':'Crear y archivar portafolios y pruebas de todas las unidades')+'</button></div>';
 }).join('');
 return (draft?'<div class="notice"><b>Generación curricular pendiente</b> · '+esc(draft.batchTotal>1?'Unidad '+draft.batchIndex+'/'+draft.batchTotal:'Unidad individual')+' <button onclick="genReview()">Continuar revisión</button></div>':'')+
 (queue.length?'<div class="notice"><b>Cola de generación modular</b><p>'+queue.length+' unidades esperan su turno. Cada una tendrá su propio banco, portafolio y prueba objetiva.</p></div>':'')+batchHTML+
 sets.map(set=>'<div class="card"><h3>'+esc(set.moduleCode+' · '+set.title)+'</h3><p>'+set.rows.reduce((n,r)=>n+r.count,0)+' actividades previstas · '+esc(set.author)+(set.batchTotal>1?' · Unidad '+set.batchIndex+'/'+set.batchTotal:'')+'</p><button onclick="genExportSet('+js(set.id)+')">ZIP docente del banco</button> <button onclick="genEditorial('+js(set.id)+')">Revisión editorial conjunta</button>'+(set.wizard?'<div class="row">'+(set.rows.some(r=>r.phase==='assessment')?'<button class="primary" onclick="wizInstrument('+js(set.id)+',\'portfolio\')">Abrir portafolio de esta unidad</button>':'')+(set.rows.some(r=>r.phase==='exam')?'<button class="primary" onclick="wizInstrument('+js(set.id)+',\'exam\')">Abrir prueba de esta unidad</button>':'')+'</div>':'')+'</div>').join('');
}

function genSetItems(id){const s=(DB.generalSets||[]).find(x=>x.id===id);if(!s)throw Error('Banco no encontrado.');const items=s.rows.flatMap(r=>r.ids.map(id=>item(id)));if(items.some(q=>!q))throw Error('Faltan actividades del banco.');return{s,items}}
function genExportSet(id){try{const {s,items}=genSetItems(id),docs=DB.documents.filter(d=>items.some(q=>q.documents.includes(d.id)));if(items.some(q=>q.documents.some(id=>!docs.some(d=>d.id===id))))throw Error('Falta documentación.');const files={'actividad.json':JSON.stringify({schemaVersion:'1.0',items,documents:docs},null,2),'matriz.json':JSON.stringify(s,null,2),'LEEME.txt':'Banco docente de trabajo. Contiene soluciones. No entregar al alumnado ni publicar sin revisar derechos.'};files['instrucciones.pdf']=auditPDF('Banco curricular · Instrucciones',[['Identificación',s.title+' · '+s.author],...items.map(q=>[q.title,q.ra+' · '+q.ce+'\n'+q.prompt+'\n'+q.editorial.instructions])]);files['soluciones.pdf']=auditPDF('Banco curricular · Soluciones',[['Identificación',s.title+' · '+s.author],...items.map(q=>[q.title,q.ra+' · '+q.ce+'\n'+q.prompt+'\n'+editorialSolution(q)+'\n'+q.feedback])]);for(const d of docs)files['documentos/'+d.id+'-'+safeName(d.name)]=Uint8Array.from(atob(d.base64),c=>c.charCodeAt(0));downloadBlob(safeName(s.id)+'-docente.zip',zip(files))}catch(e){notify(e.message)}}
function genEditorial(id){try{const {s,items}=genSetItems(id);modal('Revisión editorial conjunta','<p>Confirma después de revisar las '+items.length+' actividades, sus soluciones y documentos. No constituye certificación oficial.</p><label class="pick"><input id="genOriginal" type="checkbox"> Originalidad y derechos comprobados</label><label class="pick"><input id="genLicenseOK" type="checkbox"> Licencias aceptadas</label><label class="pick"><input id="genRevisionOK" type="checkbox"> Revisión curricular, técnica y pedagógica finalizada</label><button class="primary" onclick="genEditorialSave('+js(s.id)+')">Registrar revisión</button>')}catch(e){notify(e.message)}}
function genEditorialSave(id){try{const {items}=genSetItems(id);if(!['genOriginal','genLicenseOK','genRevisionOK'].every(k=>$(k).checked))throw Error('Confirma las tres declaraciones.');const revised=items.map(q=>({...clone(q),editorial:{...clone(q.editorial),originality:true,licenseAccepted:true,revisionAccepted:true}}));for(const q of revised){const e=[...validate(q),...catalogueResourceErrors(q),...editorialErrors(q)];if(e.length)throw Error(q.title+': '+e.join('; '))}const map=new Map(revised.map(q=>[q.id,q]));DB.items=DB.items.map(q=>map.get(q.id)||q);persist();$('modal').close();render();notify('Revisión registrada.')}catch(e){notify(e.message)}}

function genQuickModal(){try{if(genBusy)return;const d=genDraft(),{p,u}=genPlan(d);modal('Distribución rápida por CE','<p>Añade una fila por criterio, modalidad y cantidad. Se propone el primer tipo compatible, priorizando tareas profesionales. Después puedes añadir otras filas o ajustar cantidades.</p><div class="grid">'+Object.entries(GEN_PHASES).map(([k,v])=>'<label>'+esc(v)+' · por CE<input id="gen-quick-'+k+'" type="number" min="0" max="100" step="1" value="'+(k==='assessment'?5:0)+'"></label>').join('')+'</div><label>Dificultad<select id="genQuickDifficulty"><option>baja</option><option selected>media</option><option>alta</option></select></label><label>Contexto común, ficticio o público<textarea id="genQuickContext" maxlength="6000"></textarea></label><p>'+u.criteria.length+' criterios de la unidad.</p><button class="primary" onclick="genQuickApply()">Añadir distribución</button><button onclick="genReview()">Cancelar</button>')}catch(e){notify(e.message)}}
function genQuickApply(){try{if(genBusy)return;const d=clone(genDraft()),{p,u}=genPlan(d),counts=Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,Number($('gen-quick-'+k).value)])),difficulty=$('genQuickDifficulty').value,context=$('genQuickContext').value.trim();if(Object.keys(counts).some(k=>$('gen-quick-'+k).value===''||!Number.isInteger(counts[k])||counts[k]<0||counts[k]>GEN_ROW_MAX)||!Object.values(counts).some(Boolean))throw Error('Cantidades no válidas.');if(genTotal(d)+u.criteria.length*Object.values(counts).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('Supera 500 actividades por borrador.');for(const key of u.criteria)for(const [phase,count] of Object.entries(counts))if(count){const types=genTypes(p,key),type=types.find(t=>!['single','multi','truefalse'].includes(t))||types[0],r={id:uid('row'),key,type,phase,difficulty,count,context,documents:[],items:[]};genRowValid(d,r,p,u);d.rows.push(r)}DB.generalDraft=d;persist();genReview()}catch(e){notify(e.message)}}

function genEditRow(id){try{if(genBusy)return;const d=genDraft(),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id);if(!r||r.items.length)throw Error('Solo se puede cambiar tipo, fase o criterio de una fila sin actividades generadas.');genAddModal(r.key);$('genType').value=r.type;$('genPhase').value=r.phase;$('genDifficulty').value=r.difficulty;$('genCount').value=r.count;$('genContext').value=r.context;$('genProKind').value=r.proKind||'';genProFormat(r.proKind||'');$('genProFormat').value=r.proFormat||'';document.querySelectorAll('[data-gen-doc]').forEach(x=>x.checked=r.documents.includes(x.dataset.genDoc));const btn=$('modalBody').querySelector('button[onclick="genAdd()"]');btn.textContent='Guardar fila';btn.onclick=()=>genEditRowSave(id);$('modalTitle').textContent='Editar fila de generación'}catch(e){notify(e.message)}}
function genEditRowSave(id){try{if(genBusy)return;const d=clone(genDraft()),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id);if(!r||r.items.length)throw Error('Fila no editable.');const old=r.count;Object.assign(r,{key:$('genKey').value,type:$('genType').value,phase:$('genPhase').value,difficulty:$('genDifficulty').value,count:Number($('genCount').value),context:$('genContext').value.trim(),proKind:$('genProKind').value,proFormat:$('genProFormat').value,documents:[...document.querySelectorAll('[data-gen-doc]:checked')].map(x=>x.dataset.genDoc)});genRowValid(d,r,p,u);if(genTotal(d)>GEN_MAX)throw Error('Supera 500 actividades.');r.history=[...(r.history||[]),{at:new Date().toISOString(),reason:'Edición de fila antes de generar',previous:old,count:r.count}];DB.generalDraft=d;persist();genReview(id)}catch(e){notify(e.message)}}

function genProFormat(kind){$('genProFormat').innerHTML=kind&&Object.hasOwn(PRO_DOCS,kind)?proDocFormatOptions(kind):'<option value="">—</option>'}

// Guided authoring: the AI proposes a bounded blueprint; only Studio writes
// curricular records, draft rows and instrument settings after teacher review.
let WIZ=null,wizBusy=false;
function wizStart(mode='unit'){
 if(genBusy||wizBusy){notify('Hay una generación en curso.');return}
 const plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId);
 WIZ={mode,planId:mode==='module'?'':plans[0]?.id||'',unitId:'',catalogId:mode==='module'?'':plans[0]?.curriculum.catalogId||'',group:mode==='module'?'':plans[0]?.group||'',year:mode==='module'?'2026-2027':plans[0]?.year||'2026-2027',author:SETTINGS.teacherName||'',license:'CC BY-SA 4.0',brief:'',counts:{training:'',guided:'',assessment:'',exam:''},proposal:null,prompt:'',raw:'',confirmed:false,unitMode:'ra',unitCount:0,moduleAssignments:[]};
 if(mode==='module')wizModuleResetAssignments();
 wizForm();
}
function wizPlan(){return planFor(WIZ?.planId)}
function wizModule(){return catalogueById(wizPlan()?.curriculum.catalogId||WIZ?.catalogId)}
function wizSelectPlan(id){WIZ.planId=id;WIZ.unitId='';const p=wizPlan();if(p){WIZ.catalogId=p.curriculum.catalogId;WIZ.group=p.group;WIZ.year=p.year}WIZ.confirmed=false;WIZ.proposal=null;wizForm()}
function wizForm(){
 const w=WIZ;if(w.mode==='module')return wizModuleForm();
 const p=wizPlan(),m=wizModule(),plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId);
 const bind=(key)=>'oninput="WIZ.'+key+'=this.value"';
 modal(w.mode==='exam'?'Asistente IA · Prueba objetiva':'Asistente IA · Unidad didáctica completa',
 (w.error?'<div class="notice bad"><b>No se ha podido preparar el prompt.</b><p>'+esc(w.error)+'</p>Corrige el campo indicado y vuelve a intentarlo.</div>':'')+
 '<p><b>Paso 1 de 3 · Describe lo que necesitas.</b> Elige el módulo y escribe el encargo en lenguaje natural. No necesitas construir manualmente la matriz de actividades.</p>'+
 '<label>Programación<select onchange="wizSelectPlan(this.value)"><option value="">Nueva programación</option>'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(w.planId===x.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group+' · '+x.year)+'</option>').join('')+'</select></label>'+
 (p?'<label>Unidad de referencia<select onchange="WIZ.unitId=this.value;WIZ.proposal=null"><option value="">Crear nueva unidad a partir de las instrucciones</option>'+p.units.map(u=>'<option value="'+esc(u.id)+'" '+(w.unitId===u.id?'selected':'')+'>'+esc(u.title)+'</option>').join('')+'</select></label>':'<label>Módulo y ciclo<select onchange="WIZ.catalogId=this.value;WIZ.confirmed=false;WIZ.error=null;wizForm()">'+catalogueOptions(w.catalogId)+'</select></label><div class="grid"><label>Grupo<input '+bind('group')+' value="'+esc(w.group)+'" required placeholder="Ej. 1.º GM Gestión Administrativa"></label><label>Curso académico<input '+bind('year')+' value="'+esc(w.year)+'" required placeholder="2026-2027"></label></div>')+
 '<label>Nombre del docente <span class="muted">(obligatorio)</span><input '+bind('author')+' value="'+esc(w.author)+'" required maxlength="200" placeholder="Nombre y apellidos"></label><p class="muted">Se incorporará a la ficha de autoría y a la documentación del banco generado. Puedes guardar este dato también en Configuración.</p>'+
 '<label>Instrucciones para la IA<textarea rows="6" maxlength="6000" '+bind('brief')+' placeholder="Ej.: UD 3, 25 horas, RA2.a–RA2.i, compras y ventas con IGIC 7 %, 100 actividades de portafolio, prueba de 100 preguntas de un banco de 300, un intento y penalización 0,5.">'+esc(w.brief)+'</textarea></label>'+
 '<details><summary>Opcional · Fijar cantidades exactas y licencia</summary><div class="grid">'+Object.entries(GEN_PHASES).filter(([k])=>w.mode!=='exam'||k==='exam').map(([k,v])=>'<label>'+esc(v)+' · tamaño del banco<input type="number" min="0" max="500" step="1" value="'+esc(w.counts[k])+'" placeholder="Según instrucciones" oninput="WIZ.counts['+js(k)+']=this.value"></label>').join('')+'<label>Licencia<select onchange="WIZ.license=this.value">'+Object.keys(LICENSES).filter(k=>k!=='Otra acordada con la entidad editora').map(k=>'<option '+(k===w.license?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label></div></details>'+
 (m?'<details><summary>Currículo aplicable · '+catalogueCriteria(m).length+' CE</summary><div class="stageList">'+catalogueCriteria(m).map(c=>'<p><b>'+esc(c.ra+' · '+c.ce)+'</b> '+esc(c.description)+'</p>').join('')+'</div></details>':'')+
 '<p class="muted">Solo datos ficticios o públicos. La IA propone; el docente valida el currículo y el contenido. No se publica automáticamente.</p><button class="primary" onclick="wizPrepare()">Preparar propuesta</button>');
}
function wizContext(){
 const w=WIZ,p=wizPlan(),m=wizModule(),u=p?.units.find(x=>x.id===w.unitId);
 if(!m)throw Error('Selecciona el módulo y ciclo profesional.');
 if(!string(w.group))throw Error('Indica el grupo destinatario.');
 if(!/^[0-9]{4}-[0-9]{4}$/.test(w.year)||Number(w.year.slice(5))!==Number(w.year.slice(0,4))+1)throw Error('Indica el curso académico con el formato 2026-2027.');
 if(!string(w.author)||w.author.length>200)throw Error('Indica el nombre y apellidos del docente en el campo de autoría.');
 if(!string(w.brief)||w.brief.length>6000)throw Error('Escribe las instrucciones para la IA (máximo 6.000 caracteres).');
 const c=catalogueSnapshot(m);if(!curriculumValid(c,m.moduleCode))throw Error('Currículo del catálogo no válido.');
 const criteria=c.criteria.filter(x=>!u||u.criteria.includes(planKey(x))).map(x=>({key:planKey(x),description:x.description,types:recommendedTypes(m,x)}));
 const counts={};for(const k of Object.keys(GEN_PHASES)){if(w.mode==='exam'&&k!=='exam'){counts[k]=0;continue}if(w.counts[k]!==''){const n=Number(w.counts[k]);if(!Number.isInteger(n)||n<0||n>GEN_MAX)throw Error('Cantidad no válida: '+GEN_PHASES[k]);counts[k]=n}}
 if(Object.values(counts).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('El máximo total por borrador es '+GEN_MAX+'.');
 return {m,p,u,c,criteria,counts};
}
function wizPrepare(){try{
 const w=WIZ,x=wizContext(),schema={title:'Nombre de unidad',period:'1',hours:20,criteria:[x.criteria[0]?.key],rows:[{key:x.criteria[0]?.key,phase:w.mode==='exam'?'exam':'assessment',type:x.criteria[0]?.types[0],difficulty:'media',count:10,context:'Condiciones concretas de generación'}],exam:{count:10,minutes:60,penalty:0.5},portfolio:{training:0,guided:0,assessment:10},instructions:'Instrucciones al alumnado'};
 w.prompt=['Diseña un plan de producción para Formación Profesional. NO generes las preguntas aún. Devuelve exclusivamente un objeto JSON según la plantilla.','Modo: '+(w.mode==='exam'?'prueba objetiva independiente (solo filas exam)':'unidad completa: entrenamiento, guiada, portafolio evaluable y prueba objetiva independiente'),'Usa solo claves RA · CE y tipos autorizados. No inventes currículo. Para cada CE elegido incluye al menos una actividad en CADA fase solicitada (entrenamiento, práctica guiada, portafolio y examen). Para una unidad con portafolio incluye obligatoriamente entrenamiento o práctica guiada antes de la evaluación. Cada fila tiene count entero de 1 a 100 y dificultad baja/media/alta. Suma de filas máximo 500. Los tamaños de banco fijados por el profesor son exactos. Divide filas de más de 100. Evita repetir combinación de CE, fase, tipo y dificultad salvo que sea necesario por el límite.','exam.count es cantidad que resolverá el alumno, no tamaño del banco. Debe ser al menos número de CE y no superar el banco de examen; minutes 0–600, penalty 0–1, un intento. portfolio indica cantidades a resolver por fase, cada una no mayor que el banco de esa fase; assessment debe cubrir todos los CE. Si no se solicita una fase, usa 0 y no crees filas. Mantén unidad existente si se facilita. No declares derechos ni inventes legislación.','DATOS: '+JSON.stringify({module:x.m.moduleName,existingUnit:x.u||null,allowedCriteria:x.criteria,counts:x.counts,brief:w.brief}),'PLANTILLA: '+JSON.stringify(schema)].join('\n');
 w.proposal=null;w.error='';w.raw='';w.basePrompt=w.prompt;wizResponse();
 }catch(e){WIZ.error=e.message;wizForm()}}

function wizModuleGroups(){
 const m=catalogueById(WIZ?.catalogId);if(!m)return [];
 const groups=[];for(const c of catalogueCriteria(m)){let g=groups.find(x=>x.ra===c.ra);if(!g){g={ra:c.ra,criteria:[]};groups.push(g)}g.criteria.push(planKey(c))}
 return groups;
}
function wizModuleAllCriteria(){const m=catalogueById(WIZ?.catalogId);return m?catalogueCriteria(m).map(planKey):[]}
function wizModuleResetAssignments(){const groups=wizModuleGroups();WIZ.unitMode='ra';WIZ.unitCount=groups.length;WIZ.moduleAssignments=groups.map(g=>clone(g.criteria));WIZ.proposal=null;WIZ.error=''}
function wizModuleDistribute(n){const all=wizModuleAllCriteria(),count=Math.max(1,Math.min(20,Number(n)||1));WIZ.unitCount=count;WIZ.moduleAssignments=Array.from({length:count},()=>[]);all.forEach((k,i)=>WIZ.moduleAssignments[i%count].push(k));WIZ.proposal=null;WIZ.error=''}
function wizModuleSetMode(mode){if(mode==='ra'){wizModuleResetAssignments()}else{WIZ.unitMode='custom';const n=Math.max(1,Math.min(3,wizModuleAllCriteria().length||1));wizModuleDistribute(n);WIZ.unitMode='custom'}wizModuleForm()}
function wizModuleResize(n){WIZ.unitMode='custom';wizModuleDistribute(n);wizModuleForm()}
function wizModuleToggle(i,key,checked){if(!WIZ.moduleAssignments[i])return;WIZ.moduleAssignments[i]=WIZ.moduleAssignments[i].filter(x=>x!==key);if(checked)WIZ.moduleAssignments[i].push(key);WIZ.proposal=null;WIZ.error='';wizModuleForm()}
function wizModuleSpecs(){
 const m=catalogueById(WIZ?.catalogId);if(!m)return [];const all=catalogueCriteria(m);
 if(WIZ.unitMode!=='custom')return wizModuleGroups().map((g,i)=>({index:i,title:'UD '+(i+1)+' · '+g.ra,criteria:clone(g.criteria)}));
 return (WIZ.moduleAssignments||[]).map((keys,i)=>({index:i,title:'UD '+(i+1),criteria:all.map(planKey).filter(k=>keys.includes(k))}));
}
function wizModuleDistributionHTML(){
 const m=catalogueById(WIZ?.catalogId);if(!m)return '<p class="muted">Selecciona primero el módulo.</p>';
 const specs=wizModuleSpecs(),all=catalogueCriteria(m),assigned=new Set(specs.flatMap(x=>x.criteria));
 let h='<label>Distribución de unidades<select onchange="wizModuleSetMode(this.value)"><option value="ra" '+(WIZ.unitMode!=='custom'?'selected':'')+'>Automática: una unidad por resultado de aprendizaje</option><option value="custom" '+(WIZ.unitMode==='custom'?'selected':'')+'>Personalizada: elegir unidades y criterios</option></select></label>';
 if(WIZ.unitMode!=='custom'){
  h+='<div class="notice ok"><b>'+specs.length+' unidades</b><p>Una unidad por RA, con todos sus criterios.</p></div><div class="stageList" style="max-height:30vh">'+specs.map(x=>'<div class="step"><b>'+esc(x.title)+'</b><p>'+x.criteria.length+' criterios</p><small>'+x.criteria.map(esc).join(' · ')+'</small></div>').join('')+'</div>';
 }else{
  h+='<label>Número de unidades<input type="number" min="1" max="20" value="'+WIZ.unitCount+'" onchange="wizModuleResize(this.value)"></label><p class="muted">Marca en qué unidad se trabajará cada criterio. Puedes asignar un criterio a varias unidades. Al cambiar el número, se redistribuirán inicialmente los criterios.</p>';
  h+='<div class="tablewrap" style="max-height:42vh"><table><thead><tr><th>RA / CE</th>'+specs.map(x=>'<th>UD '+(x.index+1)+'</th>').join('')+'</tr></thead><tbody>'+all.map(c=>{const k=planKey(c);return '<tr><td><b>'+esc(c.ra+' · '+c.ce)+'</b><br><small>'+esc(c.description||'')+'</small></td>'+specs.map(x=>'<td><input type="checkbox" '+(x.criteria.includes(k)?'checked':'')+' aria-label="'+esc(k+' en UD '+(x.index+1))+'" onchange="wizModuleToggle('+x.index+','+js(k)+',this.checked)"></td>').join('')+'</tr>'}).join('')+'</tbody></table></div>';
  const missing=all.map(planKey).filter(k=>!assigned.has(k));h+='<div class="notice '+(missing.length?'bad':'ok')+'">'+(missing.length?'Criterios sin asignar: '+missing.map(esc).join(', '):'Todos los criterios están asignados.')+'</div>';
 }
 return h;
}
function wizModuleForm(){
 const w=WIZ,m=catalogueById(w.catalogId);
 modal('Asistente IA · Programación completa del módulo',
 (w.error?'<div class="notice bad"><b>No se ha podido preparar la propuesta.</b><p>'+esc(w.error)+'</p>Revisa los datos indicados.</div>':'')+
 '<p><b>Paso 1 de 3 · Configura el módulo y su distribución.</b> Se preparará una programación completa, con un portafolio y una prueba objetiva independiente por unidad.</p>'+
 '<label>Módulo y ciclo profesional<select onchange="WIZ.catalogId=this.value;wizModuleResetAssignments();wizModuleForm()">'+catalogueOptions(w.catalogId)+'</select></label>'+
 '<div class="grid"><label>Grupo<input value="'+esc(w.group)+'" oninput="WIZ.group=this.value" placeholder="Ej. 1.º GM Gestión Administrativa"></label><label>Curso académico<input value="'+esc(w.year)+'" oninput="WIZ.year=this.value" placeholder="2026-2027"></label></div>'+
 '<label>Nombre del docente (obligatorio)<input value="'+esc(w.author)+'" oninput="WIZ.author=this.value" maxlength="200" placeholder="Nombre y apellidos"></label>'+
 (m?wizModuleDistributionHTML():'')+
 '<label>Instrucciones generales para la IA<textarea rows="5" maxlength="6000" oninput="WIZ.brief=this.value" placeholder="Ej.: Distribuye las horas del módulo, respeta la secuencia de los RA, utiliza IGIC del 7 % y prioriza supuestos contables.">'+esc(w.brief)+'</textarea></label>'+
 '<details><summary>Opcional · Cantidades exactas por unidad y licencia</summary><p class="muted">Las cantidades se aplicarán a cada unidad, no al módulo completo.</p><div class="grid">'+Object.entries(GEN_PHASES).map(([k,v])=>'<label>'+esc(v)+' · banco por unidad<input type="number" min="0" max="500" step="1" value="'+esc(w.counts[k])+'" placeholder="Según instrucciones" oninput="WIZ.counts['+js(k)+']=this.value"></label>').join('')+'<label>Licencia<select onchange="WIZ.license=this.value">'+Object.keys(LICENSES).filter(k=>k!=='Otra acordada con la entidad editora').map(k=>'<option '+(k===w.license?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label></div></details>'+
 (m?'<details><summary>Currículo del módulo · '+catalogueCriteria(m).length+' criterios</summary><div class="stageList">'+catalogueCriteria(m).map(c=>'<p><b>'+esc(c.ra+' · '+c.ce)+'</b> '+esc(c.description)+'</p>').join('')+'</div></details>':'')+
 '<p class="muted">La IA propone títulos, secuenciación, horas, actividades y pruebas para cada unidad. Studio verifica la distribución curricular antes de crear los bancos.</p><button class="primary" onclick="wizModulePrepare()">Preparar propuesta del módulo</button>');
}
function wizModuleContext(){
 const w=WIZ,m=catalogueById(w.catalogId);
 if(!m)throw Error('Selecciona el módulo y ciclo profesional.');
 if(!string(w.group))throw Error('Indica el grupo destinatario.');
 if(!/^[0-9]{4}-[0-9]{4}$/.test(w.year)||Number(w.year.slice(5))!==Number(w.year.slice(0,4))+1)throw Error('Indica el curso académico con el formato 2026-2027.');
 if(!string(w.author)||w.author.length>200)throw Error('Indica el nombre y apellidos del docente.');
 if(!string(w.brief)||w.brief.length>6000)throw Error('Escribe las instrucciones generales para la IA.');
 const c=catalogueSnapshot(m);if(!curriculumValid(c,m.moduleCode))throw Error('Currículo del catálogo no válido.');
 const criteria=c.criteria.map(x=>({key:planKey(x),description:x.description,types:recommendedTypes(m,x)})),specs=wizModuleSpecs(),all=criteria.map(x=>x.key);
 if(!specs.length||specs.length>20)throw Error('La programación debe contener entre una y veinte unidades.');
 if(specs.some(x=>!x.criteria.length))throw Error('Todas las unidades deben tener al menos un criterio asignado.');
 const assigned=new Set(specs.flatMap(x=>x.criteria)),missing=all.filter(k=>!assigned.has(k));if(missing.length)throw Error('Asigna todos los criterios del módulo. Faltan: '+missing.join(', '));
 const counts={};for(const k of Object.keys(GEN_PHASES)){if(w.counts[k]!==''){const n=Number(w.counts[k]);if(!Number.isInteger(n)||n<0||n>GEN_MAX)throw Error('Cantidad no válida: '+GEN_PHASES[k]);counts[k]=n}}
 if(Object.values(counts).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('El máximo por unidad es de 500 actividades sumando todas las fases.');
 const minCE=Math.max(...specs.map(x=>x.criteria.length));
 for(const k of ['training','guided','assessment','exam'])if(counts[k]!==undefined&&counts[k]>0&&counts[k]<minCE)throw Error('El banco de '+GEN_PHASES[k]+' debe contener al menos '+minCE+' actividades por unidad para cubrir todos sus criterios.');
 return {m,c,criteria,specs,counts};
}

function wizModulePrepare(){try{
 const w=WIZ,x=wizModuleContext();
 const templates=x.specs.map((sp,i)=>{const key=sp.criteria[0],type=x.criteria.find(c=>c.key===key).types[0];return {title:'Nombre de la unidad '+(i+1),period:'1',hours:20,criteria:sp.criteria,rows:['training','assessment','exam'].map(phase=>({key,phase,type,difficulty:'media',count:5,context:'Contexto de la actividad'})),portfolio:{training:5,guided:0,assessment:5},exam:{count:5,minutes:60,penalty:0.5},instructions:'Instrucciones al alumnado'}});
 w.prompt=[
 'Diseña la programación completa de un módulo de Formación Profesional. NO redactes todavía las actividades: prepara exclusivamente el plan de producción en JSON.',
 'Devuelve un objeto JSON con una propiedad units que contenga exactamente '+x.specs.length+' unidades, en el mismo orden de la distribución facilitada. Cada unidad debe incluir title, period, hours, criteria, rows, portfolio, exam e instructions.',
 'La lista criteria de cada unidad debe coincidir EXACTAMENTE con los criterios asignados por el docente a esa unidad. No añadas, elimines, cambies ni traslades criterios. No inventes currículo. Puedes repetir un criterio en varias unidades solo si el docente lo ha asignado expresamente a ellas.',
 'Cada unidad debe tener su propio banco, su portafolio evaluable y su prueba objetiva independiente. Cada CE de la unidad debe aparecer en entrenamiento o práctica guiada, en evaluación del portafolio y en el examen. No evalúes un criterio que no se haya entrenado.',
 'Cada fila de rows debe incluir key, phase, type, difficulty, count y context. Fases permitidas: training, guided, assessment y exam. Usa solo tipos autorizados para el CE. Dificultad: baja, media o alta. Cantidades enteras entre 1 y 100 por fila. Divide las cantidades superiores en varias filas. El total de cada unidad no puede superar 500 actividades.',
 'portfolio.training, portfolio.guided y portfolio.assessment son las cantidades que resolverá el alumno en cada fase; exam.count es la cantidad de preguntas que resolverá el alumno, no el tamaño del banco. Cada selección debe ser menor o igual que su banco y suficiente para cubrir todos los CE. Exam minutes entre 1 y 600; penalty entre 0 y 1; un intento.',
 'Si el docente fija cantidades de banco, respétalas EXACTAMENTE en cada unidad. Si una fase se fija a cero, no generes filas de esa fase. La fase training o guided debe ser distinta de cero; assessment y exam siempre deben ser distintos de cero.',
 'Los periodos válidos son 1, 2, 3 o final. Reparte las horas de forma coherente con la duración total del módulo si está indicada. No inventes normativa ni atribuyas licencias o certificaciones.',
 'MÓDULO: '+JSON.stringify({name:x.m.moduleName,code:x.m.moduleCode,group:w.group,year:w.year,criteria:x.criteria,unitDistribution:x.specs,exactBankCountsPerUnit:x.counts,brief:w.brief}),
 'PLANTILLA ORIENTATIVA: '+JSON.stringify({units:templates}),
 'Devuelve exclusivamente JSON válido, sin Markdown, comentarios ni texto fuera del objeto.'
 ].join('\n');
 w.proposal=null;w.error='';w.raw='';w.basePrompt=w.prompt;wizResponse();
 }catch(e){WIZ.error=e.message;wizModuleForm()}}
function wizValidateModuleProposal(raw,w,x){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Array.isArray(raw.units)||raw.units.length!==x.specs.length)throw Error('La propuesta debe contener exactamente '+x.specs.length+' unidades en el orden solicitado.');
 const allowed=new Map(x.criteria.map(c=>[c.key,c.types])),units=[];
 for(let i=0;i<raw.units.length;i++){
  const a=raw.units[i],spec=x.specs[i];
  if(!a||!Array.isArray(a.criteria)||!same([...a.criteria].sort(),[...spec.criteria].sort()))throw Error('La unidad '+(i+1)+' no respeta los criterios asignados por el docente.');
  if(new Set(a.criteria).size!==a.criteria.length)throw Error('Hay criterios repetidos en la unidad '+(i+1)+'.');
  if(!string(a.title)||a.title.length>250||!['1','2','3','final'].includes(a.period)||!num(a.hours)||a.hours<=0||a.hours>1000)throw Error('Título, periodo u horas no válidos en la unidad '+(i+1)+'.');
  if(!Array.isArray(a.rows)||!a.rows.length||a.rows.length>GEN_MAX)throw Error('Falta matriz de producción en la unidad '+(i+1)+'.');
  const counts=Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,0])),rows=[];
  for(const row of a.rows){
   const types=allowed.get(row?.key)||[];
   if(!row||!a.criteria.includes(row.key)||!types.includes(row.type)||!Object.hasOwn(GEN_PHASES,row.phase)||!['baja','media','alta'].includes(row.difficulty)||!Number.isInteger(row.count)||row.count<1||row.count>GEN_ROW_MAX||typeof row.context!=='string'||row.context.length>6000)throw Error('Fila incompatible con CE, fase o tipo en la unidad '+(i+1)+'.');
   counts[row.phase]+=row.count;rows.push({key:row.key,type:row.type,phase:row.phase,difficulty:row.difficulty,count:row.count,context:row.context});
  }
  if(Object.values(counts).reduce((n,v)=>n+v,0)>GEN_MAX)throw Error('La unidad '+(i+1)+' supera las 500 actividades.');
  for(const [k,v] of Object.entries(x.counts))if(counts[k]!==v)throw Error('Unidad '+(i+1)+' · '+GEN_PHASES[k]+': se solicitaron '+v+' y se proponen '+counts[k]+'.');
  if(!counts.assessment||!counts.exam||!counts.training&&!counts.guided)throw Error('Cada unidad necesita entrenamiento o práctica guiada, portafolio evaluable y prueba objetiva.');
  for(const key of a.criteria){
   if(!rows.some(r=>r.key===key&&r.phase==='assessment'))throw Error('La unidad '+(i+1)+' no evalúa '+key+' en su portafolio.');
   if(!rows.some(r=>r.key===key&&r.phase==='exam'))throw Error('La unidad '+(i+1)+' no evalúa '+key+' en su examen.');
   if(counts.training&&!rows.some(r=>r.key===key&&r.phase==='training'))throw Error('La unidad '+(i+1)+' no entrena '+key+' en la fase de entrenamiento.');
   if(counts.guided&&!rows.some(r=>r.key===key&&r.phase==='guided'))throw Error('La unidad '+(i+1)+' no practica '+key+' en la fase guiada.');
   if(!rows.some(r=>r.key===key&&['training','guided'].includes(r.phase)))throw Error('La unidad '+(i+1)+' evalúa '+key+' sin entrenamiento previo.');
  }
  const portfolio=a.portfolio||{},exam=a.exam||{},selection={};
  for(const k of ['training','guided','assessment','exam']){
   const n=k==='exam'?exam.count:portfolio[k],v=counts[k]?n:0;
   if(!Number.isInteger(v)||v<0||v>counts[k]||counts[k]&&v===0)throw Error('Cantidad a resolver no válida en '+GEN_PHASES[k]+' de la unidad '+(i+1)+'.');
   if((k==='assessment'||k==='exam')&&v<a.criteria.length)throw Error('La selección de '+GEN_PHASES[k]+' no permite cubrir todos los CE de la unidad '+(i+1)+'.');
   if((k==='training'||k==='guided')&&v>0&&v<a.criteria.length)throw Error('La selección de '+GEN_PHASES[k]+' no permite entrenar todos los CE de la unidad '+(i+1)+'.');
   selection[k]=v;
  }
  if(!num(exam.minutes)||exam.minutes<1||exam.minutes>600||!num(exam.penalty)||exam.penalty<0||exam.penalty>1)throw Error('Duración o penalización inválida en la unidad '+(i+1)+'.');
  units.push({title:a.title,period:a.period,hours:a.hours,criteria:clone(a.criteria),rows,counts,selection,minutes:exam.minutes,penalty:exam.penalty,instructions:typeof a.instructions==='string'?a.instructions.slice(0,5000):''});
 }
 return {units};
}
function wizModulePreview(){
 const a=WIZ.proposal;if(!a)return wizResponse();
 const html=a.units.map((u,i)=>{
  const hasAED=u.rows.some(r=>r.type==='aed');
  const selector=hasAED?'<label>Diseño AED para las actividades de esta unidad<select onchange="wizModuleSetAEDDesign('+i+',this.value)">'+aedTemplateOptionsHTML(u.aedTemplateId||'')+'</select></label><p class="muted">El diseño elegido se aplicará a todas las filas AED de esta unidad. Si no seleccionas uno, se generarán actividades AED de composición libre.</p>':'';
  return '<div class="step"><h3>Unidad '+(i+1)+' · '+esc(u.title)+'</h3><p>'+esc(u.period+' evaluación · '+u.hours+' horas · '+u.criteria.length+' criterios')+'</p><p><b>Criterios:</b> '+u.criteria.map(esc).join(' · ')+'</p><div class="grid">'+Object.entries(u.counts).map(([k,v])=>'<div class="step"><b>'+esc(GEN_PHASES[k])+'</b><p>'+v+' en banco · '+u.selection[k]+' a resolver</p></div>').join('')+'</div><p>Prueba: '+u.minutes+' minutos · penalización '+u.penalty+' · un intento</p><p>'+u.rows.length+' combinaciones de generación</p>'+selector+'</div>';
 }).join('');
 modal('Asistente IA · Revisar programación modular','<p><b>Paso 3 de 3 · '+a.units.length+' unidades y '+(a.units.length*2)+' instrumentos previstos.</b> Comprueba la distribución antes de incorporar la programación.</p>'+html+'<label class="pick"><input id="wizConfirm" type="checkbox"> He comprobado la distribución de criterios, las horas, los portafolios, las pruebas objetivas y los diseños AED elegidos.</label><div class="row"><button class="primary" onclick="wizApply()">Crear programación y cola de generación</button><button onclick="wizForm()">Modificar distribución e instrucciones</button><button onclick="wizResponse()">Editar respuesta JSON</button></div><p class="muted">Se generará un banco independiente por unidad. Tras aprobar cada banco, Studio preparará su portafolio y su prueba objetiva.</p>');
}
function wizModuleApply(){
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 if(!$('wizConfirm')?.checked)throw Error('Confirma la revisión de la programación modular.');
 const w=WIZ,x=wizModuleContext(),a=wizValidateModuleProposal(generationDecodeJSON(w.raw),w,x);
 a.units.forEach((u,i)=>{const chosen=WIZ.proposal?.units?.[i]?.aedTemplateId||'';if(chosen&&(!u.rows.some(r=>r.type==='aed')||!aedTemplateFor(chosen)))throw Error('Diseño AED no válido en la unidad '+(i+1)+'.');u.aedTemplateId=chosen;});
 if(DB.generalDraft||(DB.generalQueue||[]).length)throw Error('Hay una generación curricular pendiente. Termínala antes de iniciar otra programación modular.');
 const p={id:uid('plan'),revision:1,group:w.group.trim(),year:w.year,title:'Programación docente · '+x.m.moduleName,moduleCode:x.m.moduleCode,moduleName:x.m.moduleName,curriculum:x.c,units:[],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
 const drafts=[];
 for(let i=0;i<a.units.length;i++){
  const u=a.units[i],unit={id:uid('ud'),title:u.title,period:u.period,hours:u.hours,criteria:clone(u.criteria)};p.units.push(unit);
  const d={id:uid('gen'),planId:p.id,unitId:unit.id,planRevision:p.revision,author:w.author.trim(),license:w.license,rows:u.rows.map(row=>({...row,...(row.type==='aed'&&u.aedTemplateId?{aedTemplateId:u.aedTemplateId}:{}),id:uid('row'),documents:[],items:[]})),issues:[],createdAt:new Date().toISOString(),batchId:'module-'+p.id,batchIndex:i+1,batchTotal:a.units.length,wizard:{selection:u.selection,minutes:u.minutes,penalty:u.penalty,instructions:u.instructions,mode:'unit',moduleBatch:true,batchIndex:i+1,batchTotal:a.units.length}};
  for(const row of d.rows)genRowValid(d,row,p,unit);drafts.push(d);
 }
 if(!planValid(p)||DB.plans.some(q=>q.moduleCode===p.moduleCode&&q.year===p.year&&norm(q.group)===norm(p.group)))throw Error('Programación no válida o ya existente para ese módulo, grupo y curso.');
 DB.plans.push(p);DB.curricula[p.moduleCode]=clone(p.curriculum);DB.generalQueue=drafts.slice(1);DB.generalDraft=drafts[0];planActive=p.id;persist();genReview();notify('Programación creada con '+drafts.length+' unidades. Se generarán los bancos uno a uno; cada unidad tendrá portafolio y prueba objetiva propios.');
}
function wizRepair(){const w=WIZ;w.prompt=w.basePrompt+'\nCorrige la propuesta anterior sin cambiar los datos del encargo. Incidencia detectada: '+w.error+'\nPropuesta anterior: '+w.raw.slice(0,60000)+'\nDevuelve el objeto JSON completo corregido.';wizResponse()}
function wizResponse(){
 const w=WIZ;modal('Asistente IA · Propuesta','<p><b>Paso 2 de 3 · Obtener una propuesta.</b> Studio enviará solo el encargo y el currículo autorizado; no datos del alumnado.</p>'+(w.error?'<div class="notice bad"><b>No se puede aceptar la propuesta</b><p>'+esc(w.error)+'</p><button onclick="wizRepair()">Preparar corrección</button></div>':'')+'<label>Prompt generado<textarea id="wizPrompt" rows="8" readonly>'+esc(w.prompt)+'</textarea></label><div class="row"><button onclick="wizCopy()">Copiar prompt</button><button onclick="dl(\'propuesta-unidad.txt\',WIZ.prompt,\'text/plain\')">Descargar prompt</button><button class="primary" id="wizRun" onclick="wizAPI()" '+(window.studioDesktop?.generate&&!wizBusy?'':'disabled')+'>Generar propuesta con IA</button></div><label>Respuesta de la IA (JSON)<textarea id="wizRaw" rows="9" oninput="WIZ.raw=this.value">'+esc(w.raw)+'</textarea></label><div class="row"><button class="primary" onclick="wizParse()">Validar propuesta</button><button onclick="wizForm()">Volver a instrucciones</button></div><p class="muted">En HTML copia el prompt a tu IA y pega su respuesta. En escritorio utiliza la configuración permanente.</p>');
}
async function wizCopy(){try{await navigator.clipboard.writeText(WIZ.prompt);notify('Prompt copiado.')}catch{$('wizPrompt').select();notify('Pulsa Ctrl+C o Cmd+C.')}} 
async function wizAPI(){if(wizBusy)return;try{if(!SETTINGS.model.trim())throw Error('Configura primero proveedor y modelo en Configuración.');if(!window.studioDesktop?.generate)throw Error('Usa el prompt externo.');if(!confirm('¿Autorizas el envío del prompt al proveedor configurado, sin datos personales ni información reservada? Puede tener coste.'))return;wizBusy=true;const w=WIZ,b=$('wizRun');if(b){b.disabled=true;b.textContent='Generando propuesta…'}const r=await window.studioDesktop.generate({prompt:w.prompt});if(WIZ!==w)return;w.raw=r.content;wizParse()}catch(e){notify(e.message)}finally{wizBusy=false;const b=$('wizRun');if(b){b.disabled=false;b.textContent='Generar propuesta con IA'}}}
function wizValidateProposal(raw,w,x){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('La propuesta debe ser un objeto JSON.');
 const allowed=new Map(x.criteria.map(c=>[c.key,c.types])),criteria=x.u?clone(x.u.criteria):raw.criteria;
 if(!Array.isArray(criteria)||!criteria.length||new Set(criteria).size!==criteria.length||criteria.some(k=>!allowed.has(k)))throw Error('Hay criterios ausentes, repetidos o ajenos al currículo seleccionado.');
 if(x.u&&(!Array.isArray(raw.criteria)||!same([...raw.criteria].sort(),[...criteria].sort())))throw Error('La IA debe conservar los CE de la unidad existente.');
 const title=x.u?.title||raw.title,period=x.u?.period||raw.period,hours=x.u?.hours??raw.hours;
 if(!string(title)||title.length>250||!['1','2','3','final'].includes(period)||!num(hours)||hours<0||hours>1000)throw Error('Título, periodo u horas no válidos.');
 if(!Array.isArray(raw.rows)||!raw.rows.length||raw.rows.length>GEN_MAX)throw Error('Falta matriz de producción.');
 const counts=Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,0])),rows=[];
 for(const a of raw.rows){
  if(!a||!criteria.includes(a.key)||!allowed.get(a.key).includes(a.type)||!Object.hasOwn(GEN_PHASES,a.phase)||w.mode==='exam'&&a.phase!=='exam'||!['baja','media','alta'].includes(a.difficulty)||!Number.isInteger(a.count)||a.count<1||a.count>GEN_ROW_MAX||typeof a.context!=='string'||a.context.length>6000)throw Error('Fila incompatible con CE, tipo, fase o cantidad: '+JSON.stringify(a).slice(0,180));
  counts[a.phase]+=a.count;rows.push({key:a.key,type:a.type,phase:a.phase,difficulty:a.difficulty,count:a.count,context:a.context});
 }
 if(Object.values(counts).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('Máximo de 500 actividades por borrador.');
 for(const [k,v] of Object.entries(x.counts))if(counts[k]!==v)throw Error(GEN_PHASES[k]+': se solicitaron '+v+' y se proponen '+counts[k]+'.');
 if(w.mode==='unit'&&(!counts.assessment||!counts.training&&!counts.guided)||w.mode==='exam'&&!counts.exam)throw Error('La unidad requiere entrenamiento o práctica guiada y portafolio evaluable; la prueba requiere preguntas.');
 const exam=raw.exam||{},portfolio=raw.portfolio||{},selection={};
 for(const k of ['training','guided','assessment','exam']){
  const n=k==='exam'?exam.count:portfolio[k],v=counts[k]?n:0;
  if(!Number.isInteger(v)||v<0||v>counts[k]||counts[k]&&v===0)throw Error('Cantidad a resolver no válida en '+GEN_PHASES[k]);
  if(counts[k]&&(v<criteria.length||criteria.some(ce=>!rows.some(r=>r.phase===k&&r.key===ce))))throw Error('Falta cobertura de todos los CE en '+GEN_PHASES[k]);
  selection[k]=v;
 }
 const minutes=counts.exam?exam.minutes:0,penalty=counts.exam?exam.penalty:0;
 if(!num(minutes)||minutes<0||minutes>600||!num(penalty)||penalty<0||penalty>1)throw Error('Duración o penalización inválida.');
 return {title,period,hours,criteria,rows,counts,selection,minutes,penalty,instructions:typeof raw.instructions==='string'?raw.instructions.slice(0,5000):''};
}
function wizParse(){try{const w=WIZ;w.proposal=w.mode==='module'?wizValidateModuleProposal(generationDecodeJSON(w.raw),w,wizModuleContext()):wizValidateProposal(generationDecodeJSON(w.raw),w,wizContext());w.error='';wizPreview()}catch(e){WIZ.error=e.message;wizResponse();notify(e.message)}}
function wizPreview(){
 const w=WIZ,a=w.proposal;if(!a)return wizResponse();if(w.mode==='module')return wizModulePreview();
 modal('Asistente IA · Revisar planificación','<p><b>Paso 3 de 3 · Comprueba la propuesta antes de incorporar datos.</b></p><h3>'+esc(a.title)+'</h3><p>'+esc(a.hours+' horas · periodo '+a.period+' · '+a.criteria.length+' criterios')+'</p><div class="grid">'+Object.entries(a.counts).map(([k,v])=>'<div class="step"><b>'+esc(GEN_PHASES[k])+'</b><p>'+v+' en banco · '+a.selection[k]+' a resolver</p></div>').join('')+'</div><p>Examen: '+a.minutes+' minutos · penalización '+a.penalty+' · un intento.</p><div class="tablewrap"><table><thead><tr><th>CE</th><th>Modalidad</th><th>Tipo</th><th>Dificultad</th><th>Cantidad</th></tr></thead><tbody>'+a.rows.map(r=>'<tr><td>'+esc(r.key)+'</td><td>'+esc(GEN_PHASES[r.phase])+'</td><td>'+esc(TYPES[r.type])+'</td><td>'+esc(r.difficulty)+'</td><td>'+r.count+'</td></tr>').join('')+'</tbody></table></div><label class="pick"><input id="wizConfirm" type="checkbox"> He comprobado currículo, criterios, cantidades y condiciones de evaluación.</label><div class="row"><button class="primary" onclick="wizApply()">Crear unidad y plan de generación</button><button onclick="wizForm()">Modificar instrucciones</button><button onclick="wizResponse()">Editar respuesta JSON</button></div><p class="muted">Las actividades se generarán por lotes y deberán revisarse. No se exportan instrumentos automáticamente.</p>');
}
function wizApply(){try{
 if(WIZ.mode==='module')return wizModuleApply();
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 if(!$('wizConfirm')?.checked)throw Error('Confirma la revisión curricular.');
 const w=WIZ,x=wizContext(),a=wizValidateProposal(generationDecodeJSON(w.raw),w,x);
 if(DB.generalDraft?.wizard?.moduleBatch||(DB.generalQueue||[]).length)throw Error('Hay una programación modular pendiente. Completa la cola de unidades antes de iniciar otra generación.');
 if(DB.generalDraft&&!confirm('¿Sustituir el borrador curricular activo? Guarda antes su copia si la necesitas.'))return;
 const p=x.p?clone(x.p):{id:uid('plan'),revision:1,group:w.group.trim(),year:w.year,title:'Programación docente',moduleCode:x.m.moduleCode,moduleName:x.m.moduleName,curriculum:x.c,units:[],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
 const u=x.u?clone(x.u):{id:uid('ud'),title:a.title,period:a.period,hours:a.hours,criteria:clone(a.criteria)};
 if(!x.u){p.units.push(u);if(x.p)p.revision++}
 if(!planValid(p)||DB.plans.some(q=>q.id!==p.id&&q.moduleCode===p.moduleCode&&q.year===p.year&&norm(q.group)===norm(p.group)))throw Error('Programación no válida o duplicada.');
 const d={id:uid('gen'),planId:p.id,unitId:u.id,planRevision:p.revision,author:w.author.trim(),license:w.license,rows:a.rows.map(r=>({...r,id:uid('row'),documents:[],items:[]})),issues:[],createdAt:new Date().toISOString(),wizard:{selection:a.selection,minutes:a.minutes,penalty:a.penalty,instructions:a.instructions,mode:w.mode}};
 for(const r of d.rows)genRowValid(d,r,p,u);
 if(!x.u){DB.plans=x.p?DB.plans.map(q=>q.id===p.id?p:q):[...DB.plans,p];DB.curricula[p.moduleCode]=clone(p.curriculum)}
 DB.generalDraft=d;planActive=p.id;persist();genReview();notify('Plan de generación creado. Genera pendientes por API o por lotes externos.');
 }catch(e){notify(e.message)}}
function wizProjectForSet(setId,kind){
 const {s,items}=genSetItems(setId),p=planFor(s.planId),u=p?.units.find(x=>x.id===s.unitId);
 if(!s.wizard||!p||!u)throw Error('Programación de origen no disponible.');
 for(const q of items){const errors=editorialErrors(q);if(errors.length)throw Error('Completa la revisión editorial conjunta de «'+s.title+'» antes de crear instrumentos.');}
 const phases=kind==='exam'?['exam']:['training','guided','assessment'],stages=[];
 for(const phase of phases){
  const pool=s.rows.filter(r=>r.phase===phase).flatMap(r=>r.ids),count=s.wizard.selection[phase];
  if(!pool.length)continue;
  if(!Number.isInteger(count)||count<1||count>pool.length)throw Error('Revisa la cantidad prevista de '+GEN_PHASES[phase]+' en '+u.title+'.');
  const st={...newStage(phase),pool,count,random:count<pool.length};
  if(phase==='exam'){st.penalty=s.wizard.penalty;st.minutes=s.wizard.minutes;st.attempts=1;st.hints=false;st.showSolutions=false}
  stages.push(st);
 }
 const project={...clone(BASE.project),title:(kind==='exam'?'Prueba objetiva · ':'Portafolio · ')+u.title,kind,moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,curriculum:clone(p.curriculum),coverageMode:'unit',planning:planSnapshot(p,u),primaryRAs:[],pass:p.pass,weights:clone(p.ceWeights),instructions:s.wizard.instructions||BASE.project.instructions,stages};
 project.stageCoverageVersion=kind==='portfolio'?1:0;
 const errors=validateProject(project,DB.items,DB.documents).err;if(errors.length)throw Error(u.title+' · '+errors.join('; '));
 return project;
}
function wizInstrument(setId,kind){try{
 const project=wizProjectForSet(setId,kind);
 if(DB.project.stages.some(st=>st.pool.length)&&!confirm('¿Abrir el instrumento generado y sustituir el constructor actual? Los instrumentos archivados se conservan.'))return;
 DB.project=project;persist();go('builder');notify('Instrumento preparado. Revisa derechos, supervisión y exportación.');
 }catch(e){notify(e.message)}}
function wizArchiveModuleInstruments(batchId){
 try{
  const sets=(DB.generalSets||[]).filter(x=>x.batchId===batchId).sort((a,b)=>a.batchIndex-b.batchIndex),total=sets[0]?.batchTotal||0;
  if(!total||sets.length!==total)throw Error('Todavía no están incorporados todos los bancos de las unidades.');
  if(DB.generalDraft?.batchId===batchId||(DB.generalQueue||[]).some(x=>x.batchId===batchId))throw Error('Termina primero la generación de todas las unidades.');
  const projects=[];for(const set of sets){projects.push(wizProjectForSet(set.id,'portfolio'));projects.push(wizProjectForSet(set.id,'exam'))}
  const previous=DB.project;let added=0;
  try{
   for(const project of projects){
    DB.project=project;const draft=build();delete draft.packageId;
    const signature=JSON.stringify(draft),old=DB.instruments.find(p=>{const x=clone(p);delete x.packageId;return JSON.stringify(x)===signature});
    if(!old){DB.instruments.push({...draft,packageId:uid('pkg')});added++}
   }
  }finally{DB.project=previous}
  persist();go('evaluation');notify('Instrumentos archivados: '+projects.length+' ('+added+' nuevos). Ya están disponibles en Evaluación e informes.');
 }catch(e){notify(e.message)}}
