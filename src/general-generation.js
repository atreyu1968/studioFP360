// Generic teacher workflow, multiple recoverable unit drafts; no automatic pupil publication.
const GEN_PHASES={training:'Entrenamiento',guided:'Práctica guiada (actividades independientes)',assessment:'Portafolio evaluable',exam:'Prueba objetiva independiente'};
const GEN_MAX=500,GEN_ROW_MAX=100,GEN_BATCH=5;
function genDraftList(){const saved=Array.isArray(DB.generalDrafts)?DB.generalDrafts:[];return [DB.generalDraft,...saved].filter(d=>d&&Array.isArray(d.rows)).filter((d,i,a)=>a.findIndex(x=>x.id===d.id)===i)}
function genDraftBinding(p,u){return JSON.stringify([p.moduleCode,p.moduleName,u.id,u.title,[...u.criteria].sort(),p.curriculum.catalogId,p.curriculum.version,p.curriculum.source,p.curriculum.criteria.filter(c=>u.criteria.includes(planKey(c))).sort((a,b)=>planKey(a).localeCompare(planKey(b)))])}
function genRememberBinding(d){const p=planFor(d.planId),u=p?.units.find(x=>x.id===d.unitId);if(!d.binding&&p&&u&&p.revision===d.planRevision)d.binding=genDraftBinding(p,u);return d}
function genRevalidateDraft(id){try{
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 const d=genDraftList().find(x=>x.id===id),p=d&&planFor(d.planId),u=p?.units.find(x=>x.id===d.unitId);
 if(!d||!p||!u||!planValid(p)||!d.binding||d.binding!==genDraftBinding(p,u))throw Error('La unidad o su currículo han cambiado. Conserva el borrador original y prepara una nueva matriz compatible.');
 const next=clone(d);next.planRevision=p.revision;for(const r of next.rows){genRowValid(next,r,p,u);for(const x of r.items){genCheckItem(x.q,next,r,p,u);if(x.approved)proDocDraftCheck(r,x)}}
 if(!confirm('La unidad y sus CE se conservan. ¿Vincular el borrador a la revisión actual sin modificar las actividades ni sus aprobaciones?'))return;
 genActivateDraft(next);genReview();
 }catch(e){notify(e.message)}}
function genActivateDraft(d){
 if(!d||!Array.isArray(d.rows))throw Error('Borrador no válido.');
 DB.generalDrafts=genDraftList().filter(x=>x.id!==d.id).map(genRememberBinding);DB.generalDraft=genRememberBinding(d);genActiveRow='';genPage=0;genQuickAdvanced=false;persist();
}
function genResume(id){try{if(genBusy||wizBusy)throw Error('Detén la generación antes de cambiar de borrador.');const d=genDraftList().find(x=>x.id===id);if(!d)throw Error('Borrador no encontrado.');genPlan(d);genActivateDraft(d);genReview()}catch(e){notify(e.message)}}
function genDraftCards(planId='',unitId=''){
 const list=genDraftList().filter(d=>(!planId||d.planId===planId)&&(!unitId||d.unitId===unitId));
 return list.map(d=>{const p=planFor(d.planId),u=p?.units.find(x=>x.id===d.unitId),st=genStats(d),valid=p&&u&&p.revision===d.planRevision;return '<div class="notice"><b>'+esc((p?.moduleName||d.planId)+' · '+(u?.title||d.unitId))+'</b><p>'+st.ready+'/'+st.target+' generadas · '+st.approved+'/'+st.target+' aprobadas'+(valid?'':' · Revisión curricular cambiada o unidad retirada')+'</p><div class="row"><button '+(genBusy||!valid?'disabled':'')+' onclick="genResume('+js(d.id)+')">Continuar borrador</button>'+(!valid&&p&&u&&d.binding===genDraftBinding(p,u)?'<button '+(genBusy?'disabled':'')+' onclick="genRevalidateDraft('+js(d.id)+')">Actualizar vínculo curricular</button>':'')+'<button onclick="genDownloadDraft('+js(d.id)+')">Guardar copia JSON</button></div></div>'}).join('')
}
async function genCopyPrompt(){const e=$('genPrompt');if(!e)return;try{await navigator.clipboard.writeText(e.value);notify('Prompt copiado.')}catch{e.select();notify('Pulsa Ctrl+C o Cmd+C para copiar el prompt.')}}
function genImportDraftModal(){
 if(genBusy||wizBusy){notify('Detén la generación antes de importar.');return}
 modal('Recuperar copia de borrador','<p>Selecciona un JSON descargado desde Producción curricular. Deben existir la programación y los documentos referenciados. No se sobrescriben borradores ni bancos.</p><input id="genDraftFile" type="file" accept=".json,application/json"><button class="primary" onclick="genImportDraftFile()">Importar borrador</button>');
}
function genValidateDraftImport(d){
 if(!d||!safeId(d.id)||!Array.isArray(d.rows)||d.rows.length>GEN_MAX||!Array.isArray(d.issues)||d.issues.length>500||d.issues.some(e=>typeof e!=='string')||genDraftList().some(x=>x.id===d.id)||(DB.generalSets||[]).some(x=>x.id===d.id))throw Error('Borrador no válido o ya registrado.');
 const {p,u}=genPlan(d);if(genTotal(d)>GEN_MAX)throw Error('Demasiadas actividades.');
 if(new Set(d.rows.map(r=>r.id)).size!==d.rows.length)throw Error('Filas repetidas.');
 const ids=new Set();
 for(const r of d.rows){genRowValid(d,r,p,u);for(const x of r.items){if(!x||!x.q||typeof x.approved!=='boolean'||!Number.isInteger(x.revision)||x.revision<1||!Array.isArray(x.history)||x.history.length>100||typeof x.proReviewed!=='boolean'||ids.has(x.q.id)||DB.items.some(q=>q.id===x.q.id)||genDuplicate(d,x.q,x.q.id))throw Error('Actividad inválida o duplicada.');ids.add(x.q.id);genCheckItem(x.q,d,r,p,u);if(x.proDocument)proDocNormalize(x.proDocument,r.proKind,r.proFormat);if(x.approved)proDocDraftCheck(r,x)}}
 return d
}
async function genImportDraftFile(){try{if(genBusy||wizBusy)throw Error('Generación en curso.');const file=$('genDraftFile')?.files?.[0];if(!file||file.size>30000000)throw Error('Selecciona un JSON de hasta 30 MB.');const d=genValidateDraftImport(JSON.parse(await file.text()));if(!confirm('¿Recuperar las actividades, revisiones y aprobaciones de esta copia docente?'))return;genActivateDraft(d);genReview();notify('Borrador recuperado.')}catch(e){notify(e.message)}}
function genDownloadDraft(id){const d=genDraftList().find(x=>x.id===id);if(d)dl('borrador-'+safeName(d.id)+'.json',JSON.stringify(d,null,2))}
function genPause(){genStop=true;persist();$('modal').close();go('bank');notify('Borrador guardado. Si hay una petición en curso, se conservará al finalizar el lote.')}
function genDraft(){const d=DB.generalDraft;if(!d||!Array.isArray(d.rows))throw Error('No hay borrador activo.');return d}
function genPlan(d){const p=planFor(d.planId),u=p?.units.find(x=>x.id===d.unitId);if(!p||!u||!planValid(p)||!p.curriculum.catalogId||p.revision!==d.planRevision)throw Error('La programación debe estar validada y conservar la misma revisión.');return{p,u}}
function genTypes(p,key){const [ra,ce]=key.split(' · ');return recommendedTypes(catalogueById(p.curriculum.catalogId),catalogueCriterion(p.curriculum.catalogId,ra,ce))}
function genTotal(d){return d.rows.reduce((n,r)=>n+r.count,0)}
function genStats(d){return {target:genTotal(d),ready:d.rows.reduce((n,r)=>n+r.items.length,0),approved:d.rows.reduce((n,r)=>n+r.items.filter(x=>x.approved).length,0)}}
function genRowValid(d,r,p,u){
 if(!safeId(r.id)||!u.criteria.includes(r.key)||!genTypes(p,r.key).includes(r.type)||!Object.hasOwn(GEN_PHASES,r.phase)||!['baja','media','alta'].includes(r.difficulty)||!Number.isInteger(r.count)||r.count<1||r.count>GEN_ROW_MAX||typeof r.context!=='string'||r.context.length>6000||!Array.isArray(r.documents)||new Set(r.documents).size!==r.documents.length||r.documents.some(id=>!DB.documents.some(x=>x.id===id&&docValid(x)))||!Array.isArray(r.items)||r.items.length>r.count)throw Error('Fila de planificación no válida.');
 if(r.proKind&&(!Object.hasOwn(PRO_DOCS,r.proKind)||!PRO_DOCS[r.proKind].formats.includes(r.proFormat))||!r.proKind&&r.proFormat)throw Error('Modelo documental no válido.');
 if(!safeId(d.id)||!string(d.author)||d.author.length>200||!Object.hasOwn(LICENSES,d.license)||d.license==='Otra acordada con la entidad editora')throw Error('Autoría o licencia no válida.');
}
function genSpec(d,r,p,u){const [ra,ce]=r.key.split(' · ');return{schemaVersion:'1.0',moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,ra,ce,type:r.type,difficulty:r.difficulty,author:d.author,license:d.license,catalogId:p.curriculum.catalogId,curriculumConfirmed:true}}
function genPromptKey(q){return String(q.prompt||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,' ').trim()}
function genDuplicate(d,q,exceptId=null){return [...DB.items,...d.rows.flatMap(r=>r.items.map(x=>x.q)),...genDraftList().filter(x=>x.id!==d.id).flatMap(x=>x.rows.flatMap(r=>r.items.map(y=>y.q)))].some(x=>x.id!==exceptId&&x.moduleCode===q.moduleCode&&genPromptKey(x)===genPromptKey(q))}
function genClean(value,depth=0){
 if(depth>12)throw Error('Estructura demasiado profunda.');
 if(value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return value;
 if(typeof value==='string'){if(value.length>30000)throw Error('Texto demasiado largo.');return value}
 if(Array.isArray(value)){if(value.length>200)throw Error('Lista demasiado extensa.');return value.map(v=>genClean(v,depth+1))}
 if(value&&typeof value==='object'){const out={};for(const [k,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Clave no admitida.');out[k]=genClean(v,depth+1)}return out}
 throw Error('Dato JSON no admitido.');
}
function genCheckItem(q,d,r,p,u){
 const spec=genSpec(d,r,p,u);if(q.librarySource){moduleReuseProvenance(q,d,r);spec.author=q.librarySource.author}for(const [k,v] of Object.entries(spec))if(q[k]!==v)throw Error('Metadato distinto: '+k);
 const errors=[...validate(q),...catalogueResourceErrors(q),...editorialErrors({...q,editorial:{...q.editorial,originality:true,licenseAccepted:true,revisionAccepted:true}})];
 if(q.caseId)errors.push('Los expedientes encadenados requieren el generador específico.');if(r.phase==='exam'&&q.hints.length)errors.push('Las pruebas no incluyen pistas.');
 if(q.documents.some(id=>!r.documents.includes(id)||!DB.documents.some(x=>x.id===id&&docValid(x))))errors.push('Documento no autorizado.');
 if(q.type==='journal'&&q.data.accepted.some(a=>a.some(x=>!/^\d{3,8}$/.test(x[0]))))errors.push('Cuenta contable no numérica.');
 if(errors.length)throw Error(errors.join('; '));
 if(q.type!=='open_response'){const automatic=aedMixed(q)?aedMixedAuto(q):q;if(assessFraction(automatic,aiCanonical(automatic))!==1)throw Error('La respuesta automática prevista no obtiene puntuación completa en el motor.');}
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
  throw Error('JSON inválido: '+e.message+'. Pide a la IA que devuelva el JSON completo en un único bloque de código json copiable o como JSON puro, sin explicaciones ni comas finales.');
 }
}
function generationPromptBase(type,n,exam,context){
 return [
  'Eres diseñador de actividades de Formación Profesional en castellano de España.',
  'Devuelve exclusivamente JSON válido: un objeto con la clave items y exactamente '+n+' elementos. En un chat presenta TODO el JSON en un único recuadro de código Markdown etiquetado json, con triple acento grave de apertura y cierre, listo para copiar. No añadas explicaciones ni texto fuera del recuadro. Si respondes mediante API puedes devolver JSON puro. No fragmentes ni trunques la respuesta.',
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
 return generationPromptBase(r.type,n,r.phase==='exam',{criterion:catalogueText(c),context:r.context,phase:GEN_PHASES[r.phase],difficulty:r.difficulty,allowedDocuments:r.documents.map(id=>({id,name:DB.documents.find(x=>x.id===id)?.name})),avoid:previous,professionalDocument:proDocDraftPrompt(r),revision:change})+(r.proKind?'\nIncluye además professionalDocument según el modelo documental indicado en contexto.':'');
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
 const existing=genDraftList().find(d=>d.planId===p.id&&d.unitId===u.id&&d.planRevision===p.revision);if(existing){genResume(existing.id);return}
 genActivateDraft({id:uid('gen'),planId:p.id,unitId:u.id,planRevision:p.revision,author,license,rows:[],issues:[],createdAt:new Date().toISOString()});genReview()
 }catch(e){notify(e.message)}}
function genOptions(p,u,key){return genTypes(p,key).map(t=>'<option value="'+esc(t)+'">'+esc(TYPES[t])+'</option>').join('')}
function genAddModal(key=''){try{if(genBusy)return;const d=genDraft(),{p,u}=genPlan(d);key=u.criteria.includes(key)?key:u.criteria[0];
 modal('Añadir fila a la matriz','<label>RA / CE<select id="genKey" onchange="genChangeCriterion(this.value)">'+u.criteria.map(k=>'<option value="'+esc(k)+'" '+(key===k?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label><p id="genLiteral">'+esc(catalogueText(catalogueCriterion(p.curriculum.catalogId,...key.split(' · '))))+'</p><div class="grid"><label>Tipo<select id="genType">'+genOptions(p,u,key)+'</select></label><label>Modalidad<select id="genPhase">'+Object.entries(GEN_PHASES).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>Dificultad<select id="genDifficulty"><option>baja</option><option selected>media</option><option>alta</option></select></label><label>Número de actividades<input id="genCount" type="number" min="1" max="100" step="1" value="10"></label></div><label>Contexto y condiciones (solo datos ficticios o públicos)<textarea id="genContext" maxlength="6000"></textarea></label><div class="grid"><label>Nuevo documento por actividad<select id="genProKind" onchange="genProFormat(this.value)">'+proDocKindOptions('',true)+'</select></label><label>Formato<select id="genProFormat"><option value="">—</option></select></label></div><p class="muted">Opcional. La IA propone los datos y Studio crea el archivo localmente tras la revisión. Un documento nuevo por actividad.</p><details><summary>Documentos ya registrados (solo referencias autorizadas)</summary>'+DB.documents.map(x=>'<label class="pick"><input type="checkbox" data-gen-doc="'+esc(x.id)+'"> '+esc(x.name)+'</label>').join('')+'</details><button class="primary" onclick="genAdd()">Añadir fila</button><button onclick="genReview()">Volver</button>')
 }catch(e){notify(e.message)}}
function genChangeCriterion(key){try{const {p,u}=genPlan(genDraft());$('genType').innerHTML=genOptions(p,u,key);$('genLiteral').textContent=catalogueText(catalogueCriterion(p.curriculum.catalogId,...key.split(' · ')))}catch(e){notify(e.message)}}
function genAdd(){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r={id:uid('row'),key:$('genKey').value,type:$('genType').value,phase:$('genPhase').value,difficulty:$('genDifficulty').value,count:Number($('genCount').value),context:$('genContext').value.trim(),proKind:$('genProKind').value,proFormat:$('genProFormat').value,documents:[...document.querySelectorAll('[data-gen-doc]:checked')].map(x=>x.dataset.genDoc),items:[]};genRowValid(d,r,p,u);if(genTotal(d)+r.count>GEN_MAX)throw Error('Máximo de 500 actividades por borrador.');d.rows.push(r);DB.generalDraft=d;persist();genReview()}catch(e){notify(e.message)}}
let genBusy=false,genStop=false,genActiveRow='',genPage=0,genQuickAdvanced=false,quickDownloading=false;
function genReview(rowId=genActiveRow,n=0,advanced=genQuickAdvanced){try{
 if(DB.generalDraft?.quickFlow&&!advanced)return quickUnitReview();genQuickAdvanced=advanced;
 const d=genRememberBinding(genDraft()),stats=genStats(d),r=d.rows.find(x=>x.id===rowId)||d.rows[0];genActiveRow=r?.id||'';genPage=Math.max(0,Math.min(n,Math.ceil((r?.items.length||0)/15)-1));const {p,u}=genPlan(d);
 modal('Producción curricular · '+stats.ready+'/'+stats.target,'<p><b>'+esc(p.moduleName+' · '+u.title)+'</b> · '+stats.approved+' aprobadas · '+(stats.ready-stats.approved)+' por revisar · '+(stats.target-stats.ready)+' por generar</p><progress aria-label="Progreso de generación" value="'+stats.ready+'" max="'+Math.max(1,stats.target)+'" style="width:100%"></progress><p class="muted">Cada lote y cada aprobación se guardan automáticamente. Puedes guardar y salir.</p>'+(d.quickFlow?'<button class="primary" onclick="quickUnitReview()">Volver al asistente sencillo</button>':'')+'<div class="row"><button onclick="genAddModal()" '+(genBusy?'disabled':'')+'>+ Fila</button><button onclick="genQuickModal()" '+(genBusy?'disabled':'')+'>Distribuir por todos los CE</button><button onclick="genAuto()" '+(genBusy||stats.ready===stats.target?'disabled':'')+'>Generar toda la unidad por API</button><button onclick="genStop=true" '+(!genBusy?'disabled':'')+'>Pausar tras lote actual</button><button onclick="genPause()">Guardar y salir</button><button onclick="genApproveAllModal()" '+(genBusy||stats.ready===stats.approved?'disabled':'')+'>Aprobar en bloque</button><button onclick="dl(\'borrador-curricular.json\',JSON.stringify(genDraft(),null,2))">Descargar copia del borrador JSON</button></div><div class="tablewrap"><table><thead><tr><th>RA / CE</th><th>Modalidad / tipo</th><th>Dificultad</th><th>Previstas</th><th>Generadas</th><th>Aprobadas</th><th></th></tr></thead><tbody>'+d.rows.map(x=>'<tr><td>'+esc(x.key)+'</td><td>'+esc(GEN_PHASES[x.phase]+' · '+TYPES[x.type]+(x.proKind?' · '+PRO_DOCS[x.proKind].label+' ('+x.proFormat.toUpperCase()+')':''))+'</td><td>'+esc(x.difficulty)+'</td><td>'+x.count+'</td><td>'+x.items.length+'</td><td>'+x.items.filter(y=>y.approved).length+'</td><td><button onclick="genReview('+js(x.id)+')">Ver</button> <button '+(genBusy?'disabled':'')+' onclick="genResizeModal('+js(x.id)+')">Cantidad</button> '+(!x.items.length?'<button '+(genBusy?'disabled':'')+' onclick="genEditRow('+js(x.id)+')">Editar fila</button>':'')+'</td></tr>').join('')+'</tbody></table></div><h3>Cobertura planificada</h3>'+u.criteria.map(k=>{const a=d.rows.filter(x=>x.key===k),ev=a.filter(x=>['assessment','exam'].includes(x.phase)).reduce((n,x)=>n+x.count,0);return '<span class="pill">'+esc(k)+': '+a.reduce((n,x)=>n+x.count,0)+' previstas · '+ev+' evaluables</span>'}).join('')+(r?'<h3>'+esc(r.key+' · '+TYPES[r.type]+' · '+GEN_PHASES[r.phase])+'</h3><div class="row"><button '+(genBusy||r.items.length===r.count?'disabled':'')+' onclick="genBatchModal('+js(r.id)+')">Preparar siguiente lote</button><button '+(genBusy?'disabled':'')+' onclick="genApproveRow('+js(r.id)+')">Aprobar fila revisada</button></div>'+r.items.slice(genPage*15,genPage*15+15).map((x,i)=>'<div class="step"><b>'+esc(x.q.title)+' · '+(x.approved?'Aprobada':'Pendiente')+' · Rev. '+x.revision+'</b><p>'+esc(x.q.prompt)+'</p><details><summary>Solución y ficha</summary><pre style="white-space:pre-wrap">'+esc(editorialSolution(x.q))+'</pre><p>'+esc(x.q.feedback)+'</p><p>'+esc(x.q.editorial.instructions)+'</p></details>'+(x.proDocument?'<p class="muted">Documento: '+esc(PRO_DOCS[x.proDocument.kind].label)+' · '+(x.proReviewed?'Revisado':'Pendiente de revisión')+'</p><button '+(genBusy?'disabled':'')+' onclick="proDocDraftModal('+js(r.id)+','+(genPage*15+i)+')">Revisar documento</button>':'')+'<div class="row"><button '+(genBusy?'disabled':'')+' onclick="genApprove('+js(r.id)+','+(genPage*15+i)+')">'+(x.approved?'Retirar aprobación':'Aprobar')+'</button>'+(x.q.librarySource?'<span class="pill">Biblioteca · '+esc(x.q.author)+'</span><button '+(genBusy?'disabled':'')+' onclick="moduleReuseRemove('+js(r.id)+','+js(x.q.id)+')">Retirar recurso</button>':'<button '+(genBusy?'disabled':'')+' onclick="genRevisionModal('+js(r.id)+','+(genPage*15+i)+')">Pedir modificación</button>')+'<button '+(genBusy?'disabled':'')+' onclick="genPreview('+js(r.id)+','+(genPage*15+i)+')">Probar interacción</button></div></div>').join('')+'<div class="row"><button '+(genPage?'':'disabled')+' onclick="genReview('+js(r.id)+','+(genPage-1)+')">Anterior</button><span>Página '+(genPage+1)+'</span><button '+((genPage+1)*15<r.items.length?'':'disabled')+' onclick="genReview('+js(r.id)+','+(genPage+1)+')">Siguiente</button></div>':'')+(d.issues?.length?'<details open><summary>Últimas incidencias</summary>'+d.issues.slice(-10).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':'')+'<button class="primary" '+(!genBusy&&stats.target>0&&stats.approved===stats.target?'':'disabled')+' onclick="'+(d.quickFlow?'quickUnitReview()':'genCommit()')+'">'+(d.quickFlow?'Volver al asistente para preparar instrumentos':'Incorporar banco aprobado')+'</button>');
 }catch(e){notify(e.message)}}
function genResizeModal(id){const r=genDraft().rows.find(x=>x.id===id);if(!r)return;modal('Modificar cantidad','<p>Las actividades conservadas mantienen su aprobación. Cero retira toda la fila.</p><label>Nueva cantidad<input id="genNewCount" type="number" min="0" max="100" value="'+r.count+'"></label><label>Motivo<textarea id="genReason" maxlength="2000"></textarea></label><button class="primary" onclick="genResize('+js(id)+')">Aplicar</button><button onclick="genReview('+js(id)+')">Cancelar</button>')}
function genResize(id){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),v=$('genNewCount').value,n=Number(v),reason=$('genReason').value.trim();if(v===''||!Number.isInteger(n)||n<0||n>GEN_ROW_MAX||!reason||genTotal(d)-r.count+n>GEN_MAX)throw Error('Cantidad o motivo no válido.');if(n<r.items.length&&!confirm('Se retirarán '+(r.items.length-n)+' actividades, incluidas las aprobadas. ¿Continuar?'))return;r.history=[...(r.history||[]),{at:new Date().toISOString(),reason,previous:r.count,count:n}];r.count=n;r.items=r.items.slice(0,n);if(!n)d.rows=d.rows.filter(x=>x.id!==id);else genRowValid(d,r,p,u);DB.generalDraft=d;persist();genReview(id)}catch(e){notify(e.message)}}
function genBatchModal(id){try{const d=genDraft(),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),n=Math.min(GEN_BATCH,r.count-r.items.length);if(!n||genBusy)return;const prompt=genPrompt(d,r,p,u,n);
 modal('Lote de '+n+' actividades','<p>Solo se aceptarán actividades válidas y distintas. Si faltan actividades, quedarán pendientes.</p><label>Prompt para IA externa o API<textarea id="genPrompt" rows="12" readonly>'+esc(prompt)+'</textarea></label><button onclick="genCopyPrompt()">Copiar prompt</button><button onclick="dl(\'encargo-curricular.txt\',$(\'genPrompt\').value,\'text/plain\')">Descargar prompt</button><button onclick="genOneAPI('+js(id)+','+n+')">Solicitar por API</button><label>Respuesta JSON<textarea id="genRaw" rows="10"></textarea></label><button class="primary" onclick="genApplyBatch('+js(id)+','+n+')">Validar respuesta</button><button onclick="genReview('+js(id)+')">Volver</button>')
 }catch(e){notify(e.message)}}
function genApplyBatch(id,n){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),out=genReceive(d,id,$('genRaw').value,n);d.issues.push(...out.errors);DB.generalDraft=d;persist();genReview(id);notify(out.accepted+' actividades válidas incorporadas al borrador.')}catch(e){notify(e.message)}}
async function genOneAPI(id,n){if(genBusy)return;try{if(!window.studioDesktop?.generate)throw Error('En HTML utiliza el prompt externo.');if(!confirm('¿Has revisado el prompt y autorizas su envío sin datos personales al proveedor configurado? Puede tener coste.'))return;genBusy=true;const el=$('genRaw'),r=await window.studioDesktop.generate({prompt:$('genPrompt').value});if($('genRaw')===el)el.value=r.content;else notify('Ventana cerrada. No se aplicó ningún cambio.')}catch(e){notify(e.message)}finally{genBusy=false}}
// Process the full matrix in bounded batches; retain successful work even when a row fails.
async function genRunPending(draftId,generate,onProgress=()=>{},shouldStop=()=>false){
 const d=genDraft(),{p,u}=genPlan(d);if(d.id!==draftId)throw Error('Borrador cambiado.');
 for(const r of d.rows)genRowValid(d,r,p,u);
 const planned=d.rows.reduce((n,r)=>n+Math.ceil((r.count-r.items.length)/GEN_BATCH),0),limit=planned*3,failed=new Map(),skip=new Set();let calls=0;
 while(!shouldStop()&&calls<limit){
  const cur=genDraft();if(cur.id!==draftId)break;const {p,u}=genPlan(cur),row=cur.rows.find(r=>r.items.length<r.count&&!skip.has(r.id));if(!row)break;
  const n=Math.min(GEN_BATCH,row.count-row.items.length);calls++;let out;
  try{const res=await generate(genPrompt(cur,row,p,u,n));if(genDraft().id!==draftId)break;const next=clone(genDraft());out=genReceive(next,row.id,res.content,n);next.issues=[...(next.issues||[]),...out.errors.map(e=>row.key+' · '+GEN_PHASES[row.phase]+': '+e)].slice(-200);DB.generalDraft=next}
  catch(e){if(genDraft().id!==draftId)break;out={accepted:0,errors:[String(e.message)]};const next=genDraft();next.issues=[...(next.issues||[]),row.key+' · '+GEN_PHASES[row.phase]+': '+e.message].slice(-200)}
  if(out.accepted===n&&!out.errors.length)failed.set(row.id,0);
  else{const attempts=(failed.get(row.id)||0)+1;failed.set(row.id,attempts);if(attempts>=2)skip.add(row.id)}
  persist();if(window.studioDesktop){await desktopWrite;if($('storageStatus').textContent.startsWith('Error de guardado'))throw Error('No se pudo guardar el borrador. Descarga una copia antes de continuar.')}
  onProgress({calls,limit,rowId:row.id,stats:genStats(genDraft())});
 }
 return {calls,remaining:genStats(genDraft()).target-genStats(genDraft()).ready,blockedRows:skip.size,paused:shouldStop()}
}
async function genAuto(){if(genBusy)return;try{
 if(!window.studioDesktop?.generate)throw Error('En HTML utiliza los prompts y pega las respuestas del chat externo.');
 const d=genDraft(),{p,u}=genPlan(d);for(const r of d.rows)genRowValid(d,r,p,u);
 const planned=d.rows.reduce((n,r)=>n+Math.ceil((r.count-r.items.length)/GEN_BATCH),0);if(!planned)return;
 if(!confirm('Generar toda la unidad: '+(genStats(d).target-genStats(d).ready)+' actividades pendientes, aproximadamente '+planned+' lotes de hasta '+GEN_BATCH+'. Máximo '+(planned*3)+' peticiones contando reintentos. Se guardará cada lote. Confirma el envío al proveedor sin datos personales ni información reservada. Puede tener coste.'))return;
 genBusy=true;genStop=false;genReview();const result=await genRunPending(d.id,prompt=>window.studioDesktop.generate({prompt}),info=>{if($('modal').open&&$('modalTitle').textContent.startsWith('Producción curricular'))genReview(info.rowId)},()=>genStop||!$('modal').open||!$('modalTitle').textContent.startsWith('Producción curricular'));
 notify(result.remaining?'Borrador conservado: '+result.remaining+' actividades pendientes.':'Generación completa. Revisa y aprueba las actividades.');
 }catch(e){notify(e.message)}finally{genBusy=false;if($('modal').open&&$('modalTitle').textContent.startsWith('Producción curricular'))genReview();else render()}}
function genApprovalCandidates(d,scope='all'){
 const {p,u}=genPlan(d),ok=[],blocked=[];
 const counts=new Map();for(const r of d.rows)for(const x of r.items)counts.set(x.q.id,(counts.get(x.q.id)||0)+1);
 for(const r of d.rows){if(scope!=='all'&&scope!==r.phase&&scope!==r.id)continue;
  for(const x of r.items){if(x.approved)continue;try{genRowValid(d,r,p,u);genCheckItem(x.q,d,r,p,u);proDocDraftCheck(r,x);if(counts.get(x.q.id)!==1||DB.items.some(q=>q.id===x.q.id)||genDuplicate(d,x.q,x.q.id))throw Error('Actividad duplicada.');ok.push({rowId:r.id,id:x.q.id,title:x.q.title})}catch(e){blocked.push({rowId:r.id,id:x.q.id,title:x.q.title,reason:e.message})}}
 }
 return {ok,blocked}
}
function genApproveAllModal(scope='all'){try{
 if(genBusy)return;const d=genDraft(),result=genApprovalCandidates(d,scope);
 modal('Aprobación masiva del borrador','<p>Selecciona el alcance. Solo se aprobarán actividades que superen las comprobaciones técnicas y tengan sus documentos revisados. La validez pedagógica, de las soluciones y de los derechos exige tu revisión.</p><label>Alcance<select onchange="genApproveAllModal(this.value)"><option value="all">Toda la unidad</option>'+Object.entries(GEN_PHASES).map(([k,v])=>'<option value="'+k+'" '+(scope===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><p><b>'+result.ok.length+' aptas</b> · '+result.blocked.length+' bloqueadas · '+(genStats(d).target-genStats(d).ready)+' sin generar</p><div class="row"><button onclick="document.querySelectorAll(\'.gen-bulk-item\').forEach(e=>e.checked=true)">Seleccionar todas</button><button onclick="document.querySelectorAll(\'.gen-bulk-item\').forEach(e=>e.checked=false)">Desmarcar todas</button></div><div style="max-height:45vh;overflow:auto">'+result.ok.map(x=>{const q=d.rows.find(r=>r.id===x.rowId).items.find(y=>y.q.id===x.id).q;return '<div class="step"><label class="pick"><input type="checkbox" class="gen-bulk-item" value="'+esc(x.id)+'" checked> <b>'+esc(q.title)+'</b></label><p>'+esc(q.prompt)+'</p>'+(q.librarySource?'<p class="muted">Biblioteca · '+esc(q.author+' · '+q.license)+'</p>':'')+'<details><summary>Solución y ficha</summary><pre style="white-space:pre-wrap">'+esc(editorialSolution(q))+'</pre><p>'+esc(q.feedback)+'</p><p>'+esc(q.editorial.instructions)+'</p></details></div>'}).join('')+'</div>'+(result.blocked.length?'<details open><summary>Incidencias que impiden aprobar</summary>'+result.blocked.map(x=>'<p>'+esc(x.title+': '+x.reason)+'</p>').join('')+'</details>':'')+'<label class="pick"><input id="genBulkConfirm" type="checkbox"> Confirmo que he revisado los enunciados, soluciones, documentos y adecuación curricular de las actividades aptas.</label><button class="primary" '+(!result.ok.length?'disabled':'')+' onclick="genApproveAllApply('+js(scope)+')">Aprobar las seleccionadas</button><button onclick="genReview()">Volver al borrador</button>');
 }catch(e){notify(e.message)}}
function genApproveAll(d,scope='all',selected=null){
 const result=genApprovalCandidates(d,scope);if(selected!==null){const wanted=new Set(selected);result.ok=result.ok.filter(x=>wanted.has(x.id))}const ids=new Set(result.ok.map(x=>x.id));
 for(const r of d.rows)for(const x of r.items)if(ids.has(x.q.id)){x.approved=true;x.approvedAt=new Date().toISOString()}
 return result
}
function genApproveAllApply(scope){try{if(genBusy||!$('genBulkConfirm')?.checked)throw Error('Confirma la revisión docente.');const selected=[...document.querySelectorAll('.gen-bulk-item:checked')].map(e=>e.value);if(!selected.length)throw Error('Selecciona al menos una actividad.');const d=genDraft(),r=genApproveAll(d,scope,selected);persist();genReview();notify(r.ok.length+' aprobadas; '+r.blocked.length+' requieren revisión.')}catch(e){notify(e.message)}}
function genApprove(id,i){try{if(genBusy)return;const r=genDraft().rows.find(r=>r.id===id),x=r?.items[i];if(!x)return;if(!x.approved){const result=genApprovalCandidates(genDraft(),id);const bad=result.blocked.find(y=>y.id===x.q.id);if(bad)throw Error(bad.reason)}x.approved=!x.approved;if(x.approved)x.approvedAt=new Date().toISOString();else delete x.approvedAt;persist();genReview(id,genPage)}catch(e){notify(e.message)}}
function genApproveRow(id){try{if(genBusy)return;const r=genDraft().rows.find(x=>x.id===id);if(!r)return;const result=genApprovalCandidates(genDraft(),id);if(result.blocked.length)throw Error('Hay '+result.blocked.length+' actividades bloqueadas. Utiliza la aprobación en bloque para aprobar solo las aptas.');if(!confirm('¿Has revisado todos los enunciados, soluciones, documentos y adecuación curricular de esta fila?'))return;genApproveAll(genDraft(),id);persist();genReview(id,genPage)}catch(e){notify(e.message)}}
async function genPreview(id,i){try{const x=genDraft().rows.find(r=>r.id===id).items[i],q=clone(x.q),docs=[...DB.documents];if(x.proDocument){const doc=await proDocRender(x.proDocument);docs.push(doc);q.documents.push(doc.id)}const s=newStage('assessment');s.pool=[q.id];s.count=1;preview(build({...clone(DB.project),coverageVersion:0,curriculum:null,planning:null,special:null,primaryRAs:[],kind:'portfolio',title:'Vista previa · '+q.title,moduleCode:q.moduleCode,moduleName:q.moduleName,stages:[s],weights:{}},[q],docs))}catch(e){notify(e.message)}}
function genRevisionModal(id,i){const d=genDraft(),r=d.rows.find(x=>x.id===id),x=r.items[i];if(x.q.librarySource){notify('Retira el recurso reutilizado y genera otro; no se modifica su autoría original.');return}modal('Modificar · '+x.q.title,'<p>'+esc(x.q.prompt)+'</p><label>Petición de modificación<textarea id="genReason" maxlength="2000" placeholder="Indica qué quieres cambiar"></textarea></label><button onclick="genRevisionPrompt('+js(id)+','+i+')">Preparar petición IA</button><details><summary>Edición manual del JSON de contenido</summary><textarea id="genManual" rows="15">'+esc(JSON.stringify({...x.q,...(x.proDocument?{professionalDocument:x.proDocument}:{})},null,2))+'</textarea><button onclick="genRevisionSave('+js(id)+','+i+',false)">Validar edición manual</button></details><button onclick="genReview('+js(id)+','+genPage+')">Cancelar</button>')}
function genRevisionPrompt(id,i){try{const d=genDraft(),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),x=r.items[i],reason=$('genReason').value.trim();if(x.q.librarySource)throw Error('No se modifica un recurso reutilizado.');if(!reason)throw Error('Escribe la petición.');const prompt=genPrompt(d,r,p,u,1,{id:x.q.id,request:reason,original:{...x.q,...(x.proDocument?{professionalDocument:x.proDocument}:{})}});modal('Propuesta de modificación','<p>La actividad anterior no cambia hasta validar y aprobar una nueva versión. El tipo, CE, modalidad y dificultad de la fila se conservan; para otro tipo o dificultad crea otra fila.</p><label>Petición<textarea id="genReason" readonly>'+esc(reason)+'</textarea></label><label>Prompt<textarea id="genPrompt" readonly rows="10">'+esc(prompt)+'</textarea></label><button onclick="genCopyPrompt()">Copiar prompt</button><button onclick="dl(\'revision-curricular.txt\',$(\'genPrompt\').value,\'text/plain\')">Descargar prompt</button><button onclick="genOneAPI('+js(id)+',1)">Solicitar por API</button><label>Respuesta JSON<textarea id="genRaw" rows="10"></textarea></label><button onclick="genRevisionSave('+js(id)+','+i+',true)">Validar y revisar propuesta</button><button onclick="genReview('+js(id)+')">Cancelar</button>')}catch(e){notify(e.message)}}
function genRevisionSave(id,i,ai){try{if(genBusy)throw Error('Generación en curso.');const d=clone(genDraft()),{p,u}=genPlan(d),r=d.rows.find(x=>x.id===id),x=r.items[i],reason=$('genReason').value.trim();if(x.q.librarySource)throw Error('No se modifica un recurso reutilizado.');if(!reason)throw Error('Indica el motivo.');const a=genDecode($(ai?'genRaw':'genManual').value);if(a.length!==1)throw Error('Se requiere una sola actividad.');const q=genNormalize(a[0],d,r,p,u,x.q.id),proDocument=proDocDraftSpec(r,a[0]);if(genDuplicate(d,q,x.q.id))throw Error('Enunciado duplicado con otra actividad.');q.editorial.aiAssisted=ai||x.q.editorial.aiAssisted;if(!confirm('¿Guardar la nueva versión como pendiente de revisión? La solución debe comprobarse de nuevo.'))return;x.history.push({at:new Date().toISOString(),reason,revision:x.revision,previous:clone(x.q),previousDocument:clone(x.proDocument||null),method:ai?'ia':'manual'});x.q=q;x.proDocument=proDocument;x.proReviewed=!proDocument;x.revision++;x.approved=false;delete x.approvedAt;DB.generalDraft=d;persist();genReview(id,genPage)}catch(e){notify(e.message)}}
async function genCommit(quick=false){if(genBusy)return;try{
const d=clone(genDraft()),{p,u}=genPlan(d),stats=genStats(d);if(quick){if(!d.quickFlow||!$('quickEditorial')?.checked)throw Error('Confirma los derechos y la revisión editorial.');quickValidateMatrix(d,u)}if(!stats.target||stats.target>GEN_MAX||stats.approved!==stats.target||stats.ready!==stats.target)throw Error('Completa y aprueba todas las cantidades solicitadas.');
 const items=[];for(const r of d.rows){genRowValid(d,r,p,u);for(const x of r.items){genCheckItem(x.q,d,r,p,u);proDocDraftCheck(r,x);if(genDuplicate(d,x.q,x.q.id)||DB.items.some(q=>q.id===x.q.id)||items.some(q=>q.id===x.q.id))throw Error('Conflicto de actividad.');items.push({...clone(x.q),generationSet:d.id,generationRow:r.id,generationPhase:r.phase,generationRevision:x.revision})}}
 const missing=u.criteria.filter(k=>!d.rows.some(r=>r.key===k&&['assessment','exam'].includes(r.phase)&&r.count>0));if(!quick&&!confirm('¿Incorporar '+items.length+' actividades al banco docente? No se creará ningún instrumento de alumnado.'+(missing.length?' Aviso: sin actividades evaluables en '+missing.join(', ')+'.':'')+' ¿Continuar?'))return;
 genBusy=true;const snapshot=JSON.stringify(genDraft()),newDocs=[],byId=new Map(items.map(q=>[q.id,q]));for(const r of d.rows)for(const x of r.items)if(x.proDocument){const doc=await proDocRender(x.proDocument),q=byId.get(x.q.id);newDocs.push(doc);q.documents.push(doc.id);const layout=aedDocumentSpec(q,x.proDocument);if(layout){q.data.documentLayout=layout;const errs=aedDocumentErrors(q);if(errs.length)throw Error(errs.join('; '))}q.editorial.thirdParty=[...new Set([...q.editorial.thirdParty,'Documento de simulación generado localmente; revisar derechos.'])];}
 if(JSON.stringify(genDraft())!==snapshot)throw Error('El borrador cambió durante la generación.');genPlan(d);for(const q of items){if(DB.items.some(a=>a.id===q.id)||q.documents.some(id=>![...DB.documents,...newDocs].some(z=>z.id===id&&docValid(z))))throw Error('Conflicto en actividad o documento.');}
 if(quick)for(const q of items){q.editorial={...q.editorial,originality:true,licenseAccepted:true,revisionAccepted:true};const errors=[...validate(q),...catalogueResourceErrors(q),...editorialErrors(q)];if(errors.length)throw Error(q.title+': '+errors.join('; '))}
 DB.documents.push(...newDocs);DB.items.push(...items);DB.generalSets=Array.isArray(DB.generalSets)?DB.generalSets:[];DB.generalSets.push({id:d.id,title:u.title,moduleCode:p.moduleCode,planId:p.id,unitId:u.id,author:d.author,quickFlow:!!d.quickFlow,wizard:d.wizard?clone(d.wizard):null,rows:d.rows.map(r=>({key:r.key,type:r.type,difficulty:r.difficulty,phase:r.phase,count:r.count,ids:r.items.map(x=>x.q.id),history:clone(r.history||[]),activityHistory:r.items.filter(x=>x.history.length).map(x=>({id:x.q.id,history:clone(x.history)})),documentModels:r.items.filter(x=>x.proDocument).map(x=>({id:x.q.id,model:clone(x.proDocument)}))}))});delete DB.generalDraft;DB.generalDrafts=(DB.generalDrafts||[]).filter(x=>x.id!==d.id);persist();$('modal').close();if(quick){quickUnitOutput(d.id);notify('Banco revisado incorporado. Los instrumentos están listos para validar y descargar.')}else{go('bank');notify('Banco incorporado. Confirma los derechos editoriales antes de distribuir.')}
 }catch(e){notify(e.message)}finally{genBusy=false}}
function genSavedHTML(){return genDraftCards()+(DB.generalSets||[]).map(s=>'<div class="card"><h3>'+esc(s.moduleCode+' · '+s.title)+'</h3>'+(s.quickFlow?'<button class="primary" onclick="quickUnitOutput('+js(s.id)+')">Descargar portafolio y prueba</button>':'')+'<p>'+s.rows.reduce((n,r)=>n+r.count,0)+' actividades previstas · '+esc(s.author)+'</p><button onclick="genExportSet('+js(s.id)+')">ZIP docente del banco</button> <button onclick="genEditorial('+js(s.id)+')">Revisión editorial conjunta</button>'+(s.wizard?'<div class="row">'+(s.rows.some(r=>r.phase==='assessment')?'<button class="primary" onclick="wizInstrument('+js(s.id)+',\'portfolio\')">Abrir portafolio configurado</button>':'')+(s.rows.some(r=>r.phase==='exam')?'<button class="primary" onclick="wizInstrument('+js(s.id)+',\'exam\')">Abrir prueba objetiva configurada</button>':'')+'</div>':'')+'</div>').join('')}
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
 WIZ={mode,planId:plans[0]?.id||'',unitId:'',catalogId:plans[0]?.curriculum.catalogId||'',group:plans[0]?.group||'',year:plans[0]?.year||'2026-2027',author:SETTINGS.teacherName||'',license:'CC BY-SA 4.0',brief:'',counts:{training:'',guided:'',assessment:'',exam:''},proposal:null,prompt:'',raw:'',confirmed:false};
 wizForm();
}
function wizPlan(){return planFor(WIZ?.planId)}
function wizModule(){return catalogueById(wizPlan()?.curriculum.catalogId||WIZ?.catalogId)}
function wizSelectPlan(id){WIZ.planId=id;WIZ.unitId='';const p=wizPlan();if(p){WIZ.catalogId=p.curriculum.catalogId;WIZ.group=p.group;WIZ.year=p.year}WIZ.confirmed=false;WIZ.proposal=null;wizForm()}
function wizForm(){
 const w=WIZ,p=wizPlan(),m=wizModule(),plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId);
 const bind=(key)=>'oninput="WIZ.'+key+'=this.value"';
 modal(w.mode==='exam'?'Asistente IA · Prueba objetiva':'Asistente IA · Unidad didáctica completa',
 '<p><b>Paso 1 de 3 · Describe lo que necesitas.</b> Elige el módulo y escribe el encargo en lenguaje natural. No necesitas construir manualmente la matriz de actividades.</p>'+
 '<label>Programación<select onchange="wizSelectPlan(this.value)"><option value="">Nueva programación</option>'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(w.planId===x.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group+' · '+x.year)+'</option>').join('')+'</select></label>'+
 (p?'<label>Unidad de referencia<select onchange="WIZ.unitId=this.value;WIZ.proposal=null"><option value="">Crear nueva unidad a partir de las instrucciones</option>'+p.units.map(u=>'<option value="'+esc(u.id)+'" '+(w.unitId===u.id?'selected':'')+'>'+esc(u.title)+'</option>').join('')+'</select></label>':'<label>Módulo y ciclo<select onchange="WIZ.catalogId=this.value;WIZ.confirmed=false;wizForm()">'+catalogueOptions(w.catalogId)+'</select></label><div class="grid"><label>Grupo<input '+bind('group')+' value="'+esc(w.group)+'"></label><label>Curso académico<input '+bind('year')+' value="'+esc(w.year)+'"></label></div>')+
 '<label>Instrucciones para la IA<textarea rows="6" maxlength="6000" '+bind('brief')+' placeholder="Ej.: UD 3, 25 horas, RA2.a–RA2.i, compras y ventas con IGIC 7 %, 100 actividades de portafolio, prueba de 100 preguntas de un banco de 300, un intento y penalización 0,5.">'+esc(w.brief)+'</textarea></label>'+
 '<details><summary>Opcional · Fijar cantidades exactas y autoría</summary><div class="grid">'+Object.entries(GEN_PHASES).filter(([k])=>w.mode!=='exam'||k==='exam').map(([k,v])=>'<label>'+esc(v)+' · tamaño del banco<input type="number" min="0" max="500" step="1" value="'+esc(w.counts[k])+'" placeholder="Según instrucciones" oninput="WIZ.counts['+js(k)+']=this.value"></label>').join('')+'<label>Autoría<input '+bind('author')+' value="'+esc(w.author)+'"></label><label>Licencia<select onchange="WIZ.license=this.value">'+Object.keys(LICENSES).filter(k=>k!=='Otra acordada con la entidad editora').map(k=>'<option '+(k===w.license?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label></div></details>'+
 (m?'<details><summary>Currículo aplicable · '+catalogueCriteria(m).length+' CE</summary><div class="stageList">'+catalogueCriteria(m).map(c=>'<p><b>'+esc(c.ra+' · '+c.ce)+'</b> '+esc(c.description)+'</p>').join('')+'</div></details>':'')+
 '<p class="muted">Solo datos ficticios o públicos. La IA propone; el docente valida el currículo y el contenido. No se publica automáticamente.</p><button class="primary" onclick="wizPrepare()">Preparar propuesta</button>');
}
function wizContext(){
 const w=WIZ,p=wizPlan(),m=wizModule(),u=p?.units.find(x=>x.id===w.unitId);
 if(!m||!string(w.group)||!/^\d{4}-\d{4}$/.test(w.year)||Number(w.year.slice(5))!==Number(w.year.slice(0,4))+1||!string(w.author)||w.author.length>200||!string(w.brief)||w.brief.length>6000)throw Error('Selecciona módulo, grupo, curso, autoría e instrucciones. La autoría se puede guardar en Configuración.');
 const c=catalogueSnapshot(m);if(!curriculumValid(c,m.moduleCode))throw Error('Currículo del catálogo no válido.');
 const criteria=c.criteria.filter(x=>!u||u.criteria.includes(planKey(x))).map(x=>({key:planKey(x),description:x.description,types:recommendedTypes(m,x)}));
 const counts={};for(const k of Object.keys(GEN_PHASES)){if(w.mode==='exam'&&k!=='exam'){counts[k]=0;continue}if(w.counts[k]!==''){const n=Number(w.counts[k]);if(!Number.isInteger(n)||n<0||n>GEN_MAX)throw Error('Cantidad no válida: '+GEN_PHASES[k]);counts[k]=n}}
 if(Object.values(counts).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('El máximo total por borrador es '+GEN_MAX+'.');
 return {m,p,u,c,criteria,counts};
}
function wizPrepare(){try{
 const w=WIZ,x=wizContext(),schema={title:'Nombre de unidad',period:'1',hours:20,criteria:[x.criteria[0]?.key],rows:[{key:x.criteria[0]?.key,phase:w.mode==='exam'?'exam':'assessment',type:x.criteria[0]?.types[0],difficulty:'media',count:10,context:'Condiciones concretas de generación'}],exam:{count:10,minutes:60,penalty:0.5},portfolio:{training:0,guided:0,assessment:10},instructions:'Instrucciones al alumnado'};
 w.prompt=['Diseña un plan de producción para Formación Profesional. NO generes las preguntas aún. Devuelve exclusivamente un objeto JSON según la plantilla. En un chat utiliza un único recuadro de código Markdown etiquetado json, completo y copiable, sin texto fuera; mediante API admite JSON puro.','Modo: '+(w.mode==='exam'?'prueba objetiva independiente (solo filas exam)':'unidad completa: entrenamiento, guiada, portafolio evaluable y prueba objetiva independiente'),'Usa solo claves RA · CE y tipos autorizados. No inventes currículo. Para cada CE elegido incluye al menos una actividad en CADA fase solicitada (entrenamiento, práctica guiada, portafolio y examen). Para una unidad con portafolio incluye obligatoriamente entrenamiento o práctica guiada antes de la evaluación. Cada fila tiene count entero de 1 a 100 y dificultad baja/media/alta. Suma de filas máximo 500. Los tamaños de banco fijados por el profesor son exactos. Divide filas de más de 100. Evita repetir combinación de CE, fase, tipo y dificultad salvo que sea necesario por el límite.','exam.count es cantidad que resolverá el alumno, no tamaño del banco. Debe ser al menos número de CE y no superar el banco de examen; minutes 0–600, penalty 0–1, un intento. portfolio indica cantidades a resolver por fase, cada una no mayor que el banco de esa fase; assessment debe cubrir todos los CE. Si no se solicita una fase, usa 0 y no crees filas. Mantén unidad existente si se facilita. No declares derechos ni inventes legislación.','DATOS: '+JSON.stringify({module:x.m.moduleName,existingUnit:x.u||null,allowedCriteria:x.criteria,counts:x.counts,brief:w.brief}),'PLANTILLA: '+JSON.stringify(schema)].join('\n');
 w.proposal=null;w.error='';w.raw='';w.basePrompt=w.prompt;wizResponse();
 }catch(e){notify(e.message)}}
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
function wizParse(){try{const w=WIZ;w.proposal=wizValidateProposal(generationDecodeJSON(w.raw),w,wizContext());w.error='';wizPreview()}catch(e){WIZ.error=e.message;wizResponse();notify(e.message)}}
function wizPreview(){
 const w=WIZ,a=w.proposal;if(!a)return wizResponse();
 modal('Asistente IA · Revisar planificación','<p><b>Paso 3 de 3 · Comprueba la propuesta antes de incorporar datos.</b></p><h3>'+esc(a.title)+'</h3><p>'+esc(a.hours+' horas · periodo '+a.period+' · '+a.criteria.length+' criterios')+'</p><div class="grid">'+Object.entries(a.counts).map(([k,v])=>'<div class="step"><b>'+esc(GEN_PHASES[k])+'</b><p>'+v+' en banco · '+a.selection[k]+' a resolver</p></div>').join('')+'</div><p>Examen: '+a.minutes+' minutos · penalización '+a.penalty+' · un intento.</p><div class="tablewrap"><table><thead><tr><th>CE</th><th>Modalidad</th><th>Tipo</th><th>Dificultad</th><th>Cantidad</th></tr></thead><tbody>'+a.rows.map(r=>'<tr><td>'+esc(r.key)+'</td><td>'+esc(GEN_PHASES[r.phase])+'</td><td>'+esc(TYPES[r.type])+'</td><td>'+esc(r.difficulty)+'</td><td>'+r.count+'</td></tr>').join('')+'</tbody></table></div><label class="pick"><input id="wizConfirm" type="checkbox"> He comprobado currículo, criterios, cantidades y condiciones de evaluación.</label><div class="row"><button class="primary" onclick="wizApply()">Crear unidad y plan de generación</button><button onclick="wizForm()">Modificar instrucciones</button><button onclick="wizResponse()">Editar respuesta JSON</button></div><p class="muted">Las actividades se generarán por lotes y deberán revisarse. No se exportan instrumentos automáticamente.</p>');
}
function wizApply(){try{
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 if(!$('wizConfirm')?.checked)throw Error('Confirma la revisión curricular.');
 const w=WIZ,x=wizContext(),a=wizValidateProposal(generationDecodeJSON(w.raw),w,x);
 if(x.p&&x.u&&genDraftList().some(d=>d.planId===x.p.id&&d.unitId===x.u.id)&&!confirm('Ya hay un borrador de esta unidad. Se conservará íntegro; ¿crear otro borrador independiente?'))return;
 const p=x.p?clone(x.p):{id:uid('plan'),revision:1,group:w.group.trim(),year:w.year,title:'Programación docente',moduleCode:x.m.moduleCode,moduleName:x.m.moduleName,curriculum:x.c,units:[],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
 const u=x.u?clone(x.u):{id:uid('ud'),title:a.title,period:a.period,hours:a.hours,criteria:clone(a.criteria)};
 if(!x.u){p.units.push(u);if(x.p)p.revision++}
 if(!planValid(p)||DB.plans.some(q=>q.id!==p.id&&q.moduleCode===p.moduleCode&&q.year===p.year&&norm(q.group)===norm(p.group)))throw Error('Programación no válida o duplicada.');
 const d={id:uid('gen'),planId:p.id,unitId:u.id,planRevision:p.revision,author:w.author.trim(),license:w.license,rows:a.rows.map(r=>({...r,id:uid('row'),documents:[],items:[]})),issues:[],createdAt:new Date().toISOString(),wizard:{selection:a.selection,minutes:a.minutes,penalty:a.penalty,instructions:a.instructions,mode:w.mode}};
 for(const r of d.rows)genRowValid(d,r,p,u);
 if(!x.u){DB.plans=x.p?DB.plans.map(q=>q.id===p.id?p:q):[...DB.plans,p];DB.curricula[p.moduleCode]=clone(p.curriculum)}
 genActivateDraft(d);planActive=p.id;persist();genReview();notify('Plan de generación creado. Los borradores anteriores se conservan.');
 }catch(e){notify(e.message)}}
function wizBuildProject(setId,kind){
 const {s,items}=genSetItems(setId),p=planFor(s.planId),u=p?.units.find(x=>x.id===s.unitId);
 if(!['portfolio','exam'].includes(kind)||!s.wizard||!p||!u)throw Error('Programación de origen no disponible.');
 const phases=kind==='exam'?['exam']:['training','guided','assessment'],stages=[];
 for(const phase of phases){
  const pool=s.rows.filter(r=>r.phase===phase).flatMap(r=>r.ids),count=s.wizard.selection[phase];
  if(!pool.length)continue;
  if(!Number.isInteger(count)||count<1||count>pool.length)throw Error('Revisa la cantidad prevista de '+GEN_PHASES[phase]+'.');
  if(pool.some(id=>!items.some(q=>q.id===id)||item(id)?.generationPhase&&item(id).generationPhase!==phase))throw Error('Actividad ausente o reservada a otra fase.');
  const st={...newStage(phase),pool,count,random:count<pool.length};
  for(const id of pool){const q=item(id);if([...editorialErrors(q),...(q.catalogId?catalogueResourceErrors(q):[])].length)throw Error('Completa la revisión curricular y editorial de '+q.title+'.');}
  if(phase==='exam'){st.penalty=s.wizard.penalty;st.minutes=s.wizard.minutes;st.attempts=1;st.hints=false;st.showSolutions=false}
  stages.push(st);
 }
 const project={...clone(BASE.project),title:(kind==='exam'?'Prueba objetiva · ':'Portafolio · ')+u.title,kind,moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,curriculum:clone(p.curriculum),coverageMode:'unit',planning:planSnapshot(p,u),primaryRAs:[],pass:p.pass,weights:clone(p.ceWeights),instructions:s.wizard.instructions||BASE.project.instructions,stages};
 project.stageCoverageVersion=kind==='portfolio'?1:0;const errors=validateProject(project,DB.items,DB.documents).err;if(errors.length)throw Error(errors.join('; '));
 return project;
}
function wizInstrument(setId,kind){try{
 const project=wizBuildProject(setId,kind);
 if(DB.project.stages.some(st=>st.pool.length)&&!confirm('¿Abrir el instrumento generado y sustituir el constructor actual? Los instrumentos archivados se conservan.'))return;
 DB.project=project;persist();go('builder');notify('Instrumento preparado. Revisa derechos, supervisión y exportación.');
 }catch(e){notify(e.message)}}


// Batch preparation uses only reviewed banks; it never invokes AI or overwrites the active constructor.
function planBatchRows(planId){
 const p=planFor(planId);if(!p||!planValid(p))throw Error('Programación no válida.');
 const rows=[];
 for(const u of p.units)for(const kind of ['portfolio','exam']){
  const r={unitId:u.id,title:u.title,kind,ready:false,existing:[],project:null,reason:''};
  r.existing=DB.instruments.filter(z=>!z.special&&z.kind===kind&&z.planning?.planId===p.id&&z.planning?.unitId===u.id);
  if(r.existing.length){r.reason=r.existing.some(z=>z.planning.revision===p.revision)?'Ya archivado en la revisión actual':'Existe una edición anterior. Revisa antes de crear otra.';rows.push(r);continue}
  const banks=(DB.generalSets||[]).filter(s=>s.planId===p.id&&s.unitId===u.id&&s.wizard&&s.rows.some(x=>x.phase===(kind==='exam'?'exam':'assessment')));
  if(banks.length!==1){r.reason=banks.length?'Varios bancos disponibles: selecciona uno desde el banco de actividades.':'Falta un banco configurado para este instrumento.';rows.push(r);continue}
  try{
   r.project=wizBuildProject(banks[0].id,kind);
   r.ready=true;r.reason='Preparado para revisión';r.count=r.project.stages.reduce((n,s)=>n+s.count,0);
  }catch(e){r.reason=e.message}
  rows.push(r)
 }
 // Do not share activities between an exam and its portfolio, including archived editions.
 for(const r of rows.filter(r=>r.ready)){
  const own=new Set(r.project.stages.flatMap(s=>s.pool));
  const other=rows.find(x=>x.unitId===r.unitId&&x.kind!==r.kind);
  const related=[...(other?.existing||[]),...(other?.project?[other.project]:[])];
  if(related.some(x=>x.stages.some(s=>s.pool.some(id=>own.has(id))))){r.ready=false;r.reason='Comparte actividades con el otro instrumento. Separa el banco de examen y portafolio.'}
 }
 return rows
}
function planBatchModal(planId){
 try{
 const p=planFor(planId),rows=planBatchRows(planId),ready=rows.filter(r=>r.ready);
 modal('Preparar instrumentos de toda la programación','<p>'+esc(p.moduleName+' · '+p.group+' · revisión '+p.revision)+'</p><p>Se revisan dos instrumentos por unidad. Solo se archivan configuraciones válidas de bancos ya revisados. No se generan nuevas preguntas, no se sustituye el constructor y no se distribuyen archivos al alumnado.</p><div class="tablewrap"><table><thead><tr><th>Unidad</th><th>Instrumento</th><th>Actividades</th><th>Situación</th><th>Preparar</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.title)+'</td><td>'+(r.kind==='exam'?'Prueba objetiva':'Portafolio')+'</td><td>'+(r.ready?r.count:'—')+'</td><td>'+esc(r.reason)+'</td><td>'+(r.ready?'<input type="checkbox" class="batch-instrument" data-unit="'+esc(r.unitId)+'" data-kind="'+r.kind+'" checked aria-label="Preparar '+esc(r.title+' '+r.kind)+'">':'—')+'</td></tr>').join('')+'</tbody></table></div><p>'+ready.length+' de '+rows.length+' instrumentos preparados para archivar.</p>'+(ready.length?'<label class="pick"><input type="checkbox" id="batchConfirm"> Confirmo las cantidades, criterios, autoría y revisión de los bancos seleccionados.</label><button class="primary" onclick="planBatchApply('+js(planId)+')">Archivar seleccionados y descargar configuraciones ZIP</button>':'<p>Completa los bancos pendientes desde cada unidad.</p>'));
 }catch(e){notify(e.message)}
}
function planBatchArchive(planId,selected){
 const rows=planBatchRows(planId);
 if(!Array.isArray(selected)||!selected.length||new Set(selected.map(x=>JSON.stringify([x.unitId,x.kind]))).size!==selected.length)throw Error('Selecciona instrumentos distintos.');
 const projects=selected.map(x=>{const r=rows.find(z=>z.unitId===x.unitId&&z.kind===x.kind);if(!r?.ready)throw Error('El instrumento ya no está disponible. Actualiza la propuesta.');return r.project});
 const packs=projects.map(p=>build(p,DB.items,DB.documents));
 if(new Set(packs.map(p=>p.packageId)).size!==packs.length||packs.some(p=>DB.instruments.some(q=>q.packageId===p.packageId)))throw Error('Identificador de edición repetido.');
 // Prepare everything before changing the archive.
 const files={'LEEME.txt':'Configuraciones docentes con soluciones. No entregar este ZIP al alumnado. Importa o abre cada instrumento para revisar y exportar su HTML o SCORM por separado.'};
 for(const p of packs)files[safeName(p.title)+'-'+p.packageId+'.json']=JSON.stringify(p,null,2);
 const size=Object.values(files).reduce((n,x)=>n+new TextEncoder().encode(x).length,0);
 if(size>80000000)throw Error('El lote supera 80 MB. Selecciona menos instrumentos.');
 const blob=zip(files);
 DB.instruments.push(...packs.map(clone));persist();
 return {packs,blob};
}
function planBatchApply(planId){
 try{
 if(!$('batchConfirm')?.checked)throw Error('Confirma primero la revisión.');
 const selected=[...document.querySelectorAll('.batch-instrument:checked')].map(e=>({unitId:e.dataset.unit,kind:e.dataset.kind}));
 const result=planBatchArchive(planId,selected);downloadBlob(safeName(planFor(planId).moduleName)+'-configuraciones-docentes.zip',result.blob);$('modal').close();render();notify(result.packs.length+' instrumentos archivados. No se han enviado al alumnado.');
 }catch(e){notify(e.message)}
}


// Primary teacher route: one unit, three steps, deterministic curricular distribution.
function quickUnitStart(planId='',unitId=''){
 try{
 if(genBusy||wizBusy)throw Error('Pausa la generación actual antes de iniciar otra.');
 const plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId&&p.units.length),p=plans.find(x=>x.id===planId)||plans[0],u=p?.units.find(x=>x.id===unitId)||p?.units[0];
 if(!p||!u){quickNewPlan();return}
 const sets=(DB.generalSets||[]).filter(s=>s.quickFlow&&s.planId===p.id&&s.unitId===u.id);
 const n=u.criteria.length,defaults={training:Math.max(n,20),guided:0,assessment:Math.max(n,20),exam:Math.max(n,20)};
 const phaseLabel={training:'Entrenamiento',guided:'Práctica guiada (opcional)',assessment:'Portafolio evaluable',exam:'Prueba objetiva'};
 modal('1 de 3 · Configurar portafolio y prueba','<p>Selecciona la unidad. Studio distribuye las cantidades totales entre sus CE sin que tengas que construir una matriz.</p><div class="grid"><label>Programación<select onchange="quickUnitStart(this.value)">'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(p.id===x.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group+' · '+x.year)+'</option>').join('')+'</select></label><label>Unidad<select onchange="quickUnitStart('+js(p.id)+',this.value)">'+p.units.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===u.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label></div><div class="notice ok">'+n+' criterios de evaluación. Cada fase activa tendrá al menos una actividad por CE.</div><details><summary>Ver criterios</summary>'+u.criteria.map(k=>'<p>'+esc(k)+'</p>').join('')+'</details>'+genDraftCards(p.id,u.id)+sets.map(x=>'<div class="notice"><button onclick="quickUnitOutput('+js(x.id)+')">Abrir instrumentos preparados</button> '+esc(x.title)+'</div>').join('')+'<div class="row"><button onclick="moduleProductionStart('+js(p.id)+')">Panel del módulo</button><button onclick="quickNewPlan()">Crear otra programación desde el catálogo</button></div><h3>¿Cuántas actividades quieres?</h3><div class="tablewrap"><table><thead><tr><th>Fase</th><th>Banco total</th><th>A realizar por alumno</th></tr></thead><tbody>'+Object.keys(defaults).map(k=>'<tr><td>'+phaseLabel[k]+'</td><td><input aria-label="'+phaseLabel[k]+' banco" id="quick-bank-'+k+'" type="number" min="0" max="500" step="1" value="'+defaults[k]+'" onchange="quickUnitCount(this,\''+k+'\')"></td><td><input aria-label="'+phaseLabel[k]+' a realizar" id="quick-pick-'+k+'" type="number" min="0" max="500" step="1" value="'+defaults[k]+'"></td></tr>').join('')+'</tbody></table></div><label>Indicaciones para las actividades<textarea id="quickBrief" rows="4" maxlength="6000" placeholder="Ej.: operaciones comerciales con IGIC, predominio de asientos contables, casos realistas."></textarea></label><div class="grid"><label>Dificultad<select id="quickDifficulty"><option>baja</option><option selected>media</option><option>alta</option></select></label><label>Autoría<input id="quickAuthor" value="'+esc(SETTINGS.teacherName||'')+'"></label><label>Duración prueba (minutos)<input id="quickMinutes" type="number" min="0" max="600" value="60"></label><label>Penalización por error (0–1)<input id="quickPenalty" type="number" min="0" max="1" step=".05" value="0.5"></label></div><p class="muted">Licencia propuesta CC BY-SA 4.0. El banco total se divide por criterios; las cantidades a realizar pueden ser menores para generar variantes aleatorias.</p><button class="primary" onclick="quickUnitCreate('+js(p.id)+','+js(u.id)+')">Continuar a generación →</button>');
 }catch(e){notify(e.message)}
}
function quickUnitCount(el,k){const v=$('quick-pick-'+k);if(v)v.value=el.value}
function quickMatrix(p,u,config){
 const keys=u.criteria,n=keys.length;if(!n)throw Error('La unidad no tiene CE.');
 const {bank,selection,author,difficulty,brief,minutes,penalty}=config;
 if(!string(author)||author.length>200||!['baja','media','alta'].includes(difficulty)||typeof brief!=='string'||brief.length>6000||!num(minutes)||minutes<0||minutes>600||!num(penalty)||penalty<0||penalty>1)throw Error('Revisa autoría, dificultad, duración y penalización.');
 if(!bank.training&&!bank.guided||!bank.assessment||!bank.exam)throw Error('Incluye práctica previa, evaluación y prueba objetiva.');
 for(const k of Object.keys(GEN_PHASES)){const b=bank[k],v=selection[k];if(!Number.isInteger(b)||!Number.isInteger(v)||b<0||v<0||v>b||b>GEN_MAX||b===0&&v!==0||b>0&&(b<n||v<n))throw Error(GEN_PHASES[k]+': cada cantidad activa debe cubrir los '+n+' CE y la selección no puede superar el banco.')}
 if(Object.values(bank).reduce((a,b)=>a+b,0)>GEN_MAX)throw Error('Máximo de 500 actividades por unidad en este borrador.');
 const rows=[];
 for(const phase of Object.keys(GEN_PHASES)){if(!bank[phase])continue;keys.forEach((key,i)=>{
  const allowed=genTypes(p,key),types=phase==='exam'?allowed.filter(t=>t!=='open_response'):allowed;
  if(!types.length)throw Error('No hay tipo compatible para '+key+' en '+GEN_PHASES[phase]);
  // Prefer professional interaction over test questions where the catalogue permits it.
  const professional=types.filter(t=>!['single','multi','truefalse','text','open_response'].includes(t)),choices=professional.length?professional:types;
  let count=Math.floor(bank[phase]/n)+(i<bank[phase]%n?1:0),j=0;
  while(count){const type=choices[j++%choices.length],part=Math.min(GEN_ROW_MAX,count);rows.push({id:uid('row'),key,phase,type,difficulty,count:part,context:brief,documents:[],items:[]});count-=part}
 })}
 const d={id:uid('gen'),planId:p.id,unitId:u.id,planRevision:p.revision,author:author.trim(),license:'CC BY-SA 4.0',rows,issues:[],createdAt:new Date().toISOString(),quickFlow:true,wizard:{selection:clone(selection),minutes,penalty,instructions:BASE.project.instructions,mode:'unit'}};
 for(const r of rows)genRowValid(d,r,p,u);quickValidateMatrix(d,u);return d
}
function quickValidateMatrix(d,u){
 const phases=Object.keys(GEN_PHASES),totals=Object.fromEntries(phases.map(k=>[k,d.rows.filter(r=>r.phase===k).reduce((n,r)=>n+r.count,0)]));
 if(!totals.training&&!totals.guided||!totals.assessment||!totals.exam)throw Error('Falta entrenamiento, evaluación o prueba.');
 for(const k of phases){const count=d.wizard?.selection?.[k];if(!Number.isInteger(count)||count<0||count>totals[k]||totals[k]&&count<u.criteria.length||totals[k]&&u.criteria.some(ce=>!d.rows.some(r=>r.phase===k&&r.key===ce&&r.count>0)))throw Error('Cobertura o cantidad incorrecta en '+GEN_PHASES[k]+'. Revisa la matriz avanzada.')}
}
function quickUnitCreate(planId,unitId){try{
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 const p=planFor(planId),u=p?.units.find(x=>x.id===unitId);if(!p||!u||!planValid(p))throw Error('Programación no válida.');
 const existing=genDraftList().find(d=>d.quickFlow&&d.planId===p.id&&d.unitId===u.id&&d.planRevision===p.revision);
 if(existing){genResume(existing.id);return}
 const read=prefix=>Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,$(prefix+k).value===''?NaN:Number($(prefix+k).value)]));
 const d=quickMatrix(p,u,{bank:read('quick-bank-'),selection:read('quick-pick-'),author:$('quickAuthor').value,difficulty:$('quickDifficulty').value,brief:$('quickBrief').value.trim(),minutes:Number($('quickMinutes').value),penalty:Number($('quickPenalty').value)});
 genActivateDraft(d);quickUnitReview()
 }catch(e){notify(e.message)}}
function quickUnitReview(){try{
 genQuickAdvanced=false;const d=genDraft(),{p,u}=genPlan(d),st=genStats(d),next=d.rows.find(r=>r.items.length<r.count),done=st.target>0&&st.approved===st.target&&st.ready===st.target;
 const status=Object.keys(GEN_PHASES).map(k=>{const rows=d.rows.filter(r=>r.phase===k);return {phase:k,target:rows.reduce((n,r)=>n+r.count,0),ready:rows.reduce((n,r)=>n+r.items.length,0),approved:rows.reduce((n,r)=>n+r.items.filter(x=>x.approved).length,0)}}).filter(x=>x.target);
 modal('Producción curricular · 2 de 3 · Generar y revisar','<h3>'+esc(p.moduleName+' · '+u.title)+'</h3><p><b>'+st.ready+' de '+st.target+' generadas</b> · '+st.approved+' aprobadas · '+(st.ready-st.approved)+' por revisar</p><progress aria-label="Progreso" value="'+st.ready+'" max="'+Math.max(1,st.target)+'" style="width:100%"></progress><div class="tablewrap"><table><thead><tr><th>Fase</th><th>Generadas</th><th>Aprobadas</th><th>A realizar</th></tr></thead><tbody>'+status.map(x=>'<tr><td>'+esc(GEN_PHASES[x.phase])+'</td><td>'+x.ready+'/'+x.target+'</td><td>'+x.approved+'/'+x.target+'</td><td>'+d.wizard.selection[x.phase]+'</td></tr>').join('')+'</tbody></table></div><p class="muted">El borrador se guarda después de cada lote y aprobación. No necesitas finalizar hoy.</p><div class="row">'+(moduleReuseRows(d).length?'<button '+(genBusy?'disabled':'')+' onclick="moduleReuseOpen()">Buscar en Biblioteca antes de generar</button>':'')+(next?(window.studioDesktop?.generate?'<button class="primary" '+(genBusy?'disabled':'')+' onclick="genAuto()">Generar toda la unidad por API</button>':'')+'<button '+(!window.studioDesktop?.generate?'class="primary" ':'')+(genBusy?'disabled':'')+' onclick="genBatchModal('+js(next.id)+')">Siguiente prompt para chat externo</button>':'')+(genBusy?'<button onclick="genStop=true">Pausar tras lote actual</button>':'')+'<button '+(genBusy||st.ready===st.approved?'disabled':'')+' onclick="genApproveAllModal()">Revisar y aprobar en bloque</button><button onclick="genPause()">Guardar y salir</button><button '+(genBusy?'disabled':'')+' onclick="moduleProductionStart('+js(p.id)+')">Volver al módulo</button><button onclick="genDownloadDraft('+js(d.id)+')">Copia JSON</button></div>'+(done?'<div class="notice ok"><b>Banco completo y aprobado.</b><label class="pick"><input id="quickEditorial" type="checkbox"> Confirmo las autorías, atribuciones, derechos y licencias, incluidos los recursos reutilizados, y la revisión curricular, técnica y pedagógica del banco.</label><button class="primary" '+(genBusy?'disabled':'')+' onclick="genCommit(true)">Preparar portafolio y prueba →</button></div>':'')+(d.issues?.length?'<details><summary>Incidencias de generación ('+d.issues.length+')</summary>'+d.issues.slice(-20).map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':'')+'<details><summary>Opciones avanzadas</summary><p>Modifica cantidades, tipos, documentos, enunciados y soluciones individuales.</p><button '+(genBusy?'disabled':'')+' onclick="quickSelectionModal()">Cambiar cantidades a realizar</button><button '+(genBusy?'disabled':'')+' onclick="genReview(\'\',0,true)">Abrir matriz avanzada</button></details>');
 }catch(e){notify(e.message)}}
function quickUnitOutput(setId){try{
 const {s}=genSetItems(setId),p=planFor(s.planId);const kinds=['portfolio','exam'],projects=[],errors=[];
 for(const kind of kinds)try{projects.push(wizBuildProject(setId,kind))}catch(e){errors.push((kind==='exam'?'Prueba':'Portafolio')+': '+e.message)}
 modal('3 de 3 · Descargar portafolio y prueba','<h3>'+esc(p?.moduleName||s.moduleCode)+' · '+esc(s.title)+'</h3>'+projects.map(q=>'<div class="step"><b>'+esc(q.title)+'</b><p>'+q.stages.map(t=>esc(t.label)+': '+t.count).join(' · ')+'</p><button onclick="wizInstrument('+js(setId)+','+js(q.kind)+')">Ajustes avanzados del instrumento</button></div>').join('')+(errors.length?'<div class="notice bad">'+errors.map(esc).join('<br>')+'</div><button onclick="genEditorial('+js(setId)+')">Revisar banco</button>':'<div class="notice ok">Ambos instrumentos validados. Las ediciones se archivarán al descargar.</div><label class="pick"><input id="quickSupervised" type="checkbox" checked> HTML supervisado (PIN configurado obligatorio)</label><p class="muted">PIN: '+(SETTINGS.pinVerifier?'configurado':'pendiente; configúralo en Configuración antes de descargar HTML supervisado')+'. SCORM no utiliza el PIN offline.</p><div class="row"><button class="primary" onclick="quickUnitDownload('+js(setId)+',\'offline\')">Descargar ambos HTML (ZIP)</button><button onclick="quickUnitDownload('+js(setId)+',\'scorm\')">Descargar ambos SCORM (ZIP)</button><button onclick="quickUnitDownload('+js(setId)+',\'json\')">Configuraciones docentes ZIP</button></div>')+'<button onclick="moduleProductionStart('+js(s.planId)+')">Volver al módulo</button><button onclick="$(\'modal\').close();go(\'planning\')">Volver a Programación</button>');
 }catch(e){notify(e.message)}}
function quickUnitPackages(setId,supervised){
 const projects=['portfolio','exam'].map(k=>wizBuildProject(setId,k));for(const p of projects)p.supervised=supervised;
 const seen=new Set(projects[0].stages.flatMap(t=>t.pool));if(projects[1].stages.some(t=>t.pool.some(id=>seen.has(id))))throw Error('Portafolio y prueba comparten actividades.');
 return projects.map(p=>{
  const draft=build(p,DB.items,DB.documents);
  const canonical=x=>{const y=clone(x);delete y.packageId;for(const st of y.stages)delete st.id;return JSON.stringify(y)};
  return DB.instruments.find(x=>canonical(x)===canonical(draft))||draft
 })
}
async function quickUnitDownload(setId,mode){if(quickDownloading)return;quickDownloading=true;try{
 const supervised=$('quickSupervised')?.checked!==false;
 if(mode==='offline'&&supervised&&!SETTINGS.pinVerifier)throw Error('Configura el PIN docente antes de descargar HTML supervisado.');
 const packs=quickUnitPackages(setId,supervised),files={};
 for(const p of packs){const name=safeName(p.title)+'-'+p.kind;
  if(mode==='offline')files[name+'.html']=runtimeHTML(p,'offline',SETTINGS.pinVerifier);
  else if(mode==='scorm')files[name+'-SCORM12.zip']=new Uint8Array(await zip({'imsmanifest.xml':manifest(p),'index.html':runtimeHTML(p,'scorm')}).arrayBuffer());
  else if(mode==='json')files[name+'-configuracion.json']=JSON.stringify(p,null,2);else throw Error('Formato desconocido.');
 }
 const size=Object.values(files).reduce((n,x)=>n+(typeof x==='string'?new TextEncoder().encode(x).length:x.length),0);if(size>160000000)throw Error('El lote supera 160 MB; exporta por separado.');
 const blob=zip(files);for(const p of packs)if(!DB.instruments.some(x=>x.packageId===p.packageId))DB.instruments.push(clone(p));persist();downloadBlob(safeName(packs[0].unit)+'-'+mode+'.zip',blob);notify('Portafolio y prueba archivados y preparados para descargar.');
 }catch(e){notify(e.message)}finally{quickDownloading=false}}

function quickSelectionModal(){try{
 if(genBusy)return;const d=genDraft();modal('Cambiar actividades a realizar','<p>No se eliminan actividades del banco ni se pierden aprobaciones.</p>'+Object.keys(GEN_PHASES).map(k=>{const total=d.rows.filter(r=>r.phase===k).reduce((n,r)=>n+r.count,0);return '<label>'+esc(GEN_PHASES[k])+' · banco '+total+'<input type="number" id="quick-select-'+k+'" min="0" max="'+total+'" value="'+d.wizard.selection[k]+'"></label>'}).join('')+'<button class="primary" onclick="quickSelectionApply()">Guardar cantidades</button><button onclick="quickUnitReview()">Cancelar</button>');
 }catch(e){notify(e.message)}}
function quickSelectionApply(){try{
 if(genBusy)return;const d=genDraft(),{u}=genPlan(d),next=clone(d);next.wizard.selection=Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,$('quick-select-'+k).value===''?NaN:Number($('quick-select-'+k).value)]));quickValidateMatrix(next,u);DB.generalDraft=next;persist();quickUnitReview();
 }catch(e){notify(e.message)}}


// Direct entry for a teacher who has not yet registered a programme.
function quickNewPlan(catalogId='',group='',year='2026-2027'){
 try{
 if(genBusy||wizBusy)throw Error('Pausa la generación actual.');
 const m=catalogueById(catalogId),criteria=m?catalogueCriteria(m):[],ras=[...new Set(criteria.map(c=>c.ra))];
 modal('1 de 3 · Elegir módulo y crear programación','<p>No necesitas preparar una programación manualmente. Selecciona el módulo y valida su currículo; Studio creará por defecto una unidad por cada resultado de aprendizaje, con todos sus criterios.</p><label>Ciclo y módulo<select id="quick-new-module" onchange="quickNewPlan(this.value,$(\'quick-new-group\').value,$(\'quick-new-year\').value)">'+catalogueOptions(catalogId)+'</select></label><div class="grid"><label>Grupo<input id="quick-new-group" value="'+esc(group)+'" placeholder="Ej.: 1.º GA A"></label><label>Curso académico<input id="quick-new-year" value="'+esc(year)+'"></label></div>'+(m?'<div class="notice ok">'+ras.length+' unidades propuestas · '+criteria.length+' criterios de evaluación</div><div class="stageList">'+ras.map((ra,i)=>'<details><summary>UD '+(i+1)+' · '+esc(ra)+' ('+criteria.filter(c=>c.ra===ra).length+' CE)</summary><p>'+esc(criteria.find(c=>c.ra===ra)?.raDescription||ra)+'</p>'+criteria.filter(c=>c.ra===ra).map(c=>'<p>'+esc(c.ce+' · '+c.description)+'</p>').join('')+'</details>').join('')+'</div><details><summary>Fuentes del currículo</summary><p>'+esc(catalogueSnapshot(m).source)+'</p></details><label class="pick"><input id="quick-new-confirm" type="checkbox"> Confirmo que el currículo seleccionado corresponde a mi grupo. Revisaré la distribución y las horas de las unidades en Programación docente.</label><button class="primary" onclick="quickCreatePlan()">Crear programación y continuar →</button>':'<p>Selecciona primero un módulo profesional.</p>')+'<button onclick="$(\'modal\').close()">Cancelar</button>');
 }catch(e){notify(e.message)}}
function quickCreatePlan(){
 try{
 if(genBusy||wizBusy)throw Error('Generación en curso.');
 const m=catalogueById($('quick-new-module').value),group=$('quick-new-group').value.trim(),year=$('quick-new-year').value.trim().replace('/','-');
 if(!m||!$('quick-new-confirm')?.checked)throw Error('Selecciona y valida el currículo.');
 const c=catalogueSnapshot(m);
 const old=DB.plans.find(p=>p.moduleCode===m.moduleCode&&p.year.replace('/','-')===year&&norm(p.group)===norm(group));
 if(old){if(old.curriculum.catalogId!==m.id||!old.units.length)throw Error('Ya existe una programación para este grupo. Revísala en Programación docente.');quickUnitStart(old.id,old.units[0].id);return}
 const ras=[...new Set(c.criteria.map(x=>x.ra))];
 const p={id:uid('plan'),revision:1,group,year,title:'Programación docente',moduleCode:m.moduleCode,moduleName:m.moduleName,curriculum:c,units:ras.map((ra,i)=>({id:uid('ud'),title:'UD '+(i+1)+' · '+ra,period:String(Math.min(3,Math.floor(i*3/ras.length)+1)),hours:0,criteria:c.criteria.filter(x=>x.ra===ra).map(planKey)})),ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
 if(!planValid(p)||!p.units.length)throw Error('Comprueba grupo, curso y currículo.');
 planSave(p);DB.curricula[m.moduleCode]=clone(c);persist();quickUnitStart(p.id,p.units[0].id);
 }catch(e){notify(e.message)}
}


// Module production: use existing validated unit workflow without replacing older work.
const modulePhaseNames={training:'Entrenamiento',guided:'Práctica guiada',assessment:'Portafolio evaluable',exam:'Prueba objetiva'};
function moduleProductionPlans(){return DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId&&p.units.length)}
function moduleProductionRows(p){
 const drafts=genDraftList().filter(d=>d.planId===p.id),sets=(DB.generalSets||[]).filter(s=>s.planId===p.id&&s.quickFlow);
 return p.units.map(u=>{
  const ds=drafts.filter(d=>d.unitId===u.id),ss=sets.filter(s=>s.unitId===u.id).slice().reverse();
  const current=ds.filter(d=>d.planRevision===p.revision),validSets=[],invalidSets=[];
  for(const s of ss){try{wizBuildProject(s.id,'portfolio');wizBuildProject(s.id,'exam');const {items}=genSetItems(s.id),a=new Set(s.rows.filter(r=>r.phase!=='exam').flatMap(r=>r.ids));if(s.rows.some(r=>r.phase==='exam'&&r.ids.some(id=>a.has(id))))throw Error('Actividades compartidas entre instrumentos.');validSets.push({s,items})}catch(e){invalidSets.push({s,error:e.message})}}
  const draft=current.find(d=>d.quickFlow)||current[0]||null,stats=draft?genStats(draft):null,ready=validSets[0]||null;
  const state=ready?'prepared':draft?(stats.target>0&&stats.approved===stats.target&&stats.ready===stats.target?'approved':stats.ready===stats.target?'review':stats.ready?'partial':'draft'):ds.length||ss.length?'blocked':u.criteria.length?'pending':'empty';
  return {u,ds,ss,validSets,invalidSets,draft,stats,ready,state,eligible:state==='pending'};
 })
}
const moduleProductionLabels={prepared:'Instrumentos validados',approved:'Banco aprobado',review:'Pendiente de aprobación',partial:'Generación parcial',draft:'Borrador sin generar',blocked:'Revisión necesaria',pending:'Sin preparar',empty:'Sin CE'};
function moduleProductionStart(planId=''){
 try{
  if(genBusy||wizBusy||quickDownloading)throw Error('Finaliza o pausa la operación actual.');
  const plans=moduleProductionPlans(),p=plans.find(x=>x.id===planId)||plans[0];
  if(!p){quickNewPlan();return}
  const rows=moduleProductionRows(p),ready=rows.filter(r=>r.ready).length,pending=rows.filter(r=>r.eligible).length,active=rows.filter(r=>r.draft).length,blocked=rows.filter(r=>['blocked','empty'].includes(r.state)).length;
  const links=rows.map(r=>{
   let actions='';
   if(r.draft)actions+='<button class="primary" onclick="genResume('+js(r.draft.id)+')">Continuar borrador</button>';
   if(r.ready)actions+='<button onclick="quickUnitOutput('+js(r.ready.s.id)+')">Abrir instrumentos</button>';
   if(r.eligible)actions+='<button onclick="quickUnitStart('+js(p.id)+','+js(r.u.id)+')">Configurar unidad</button>';
   if(r.state==='blocked'||r.ds.length>1||r.invalidSets.length)actions+='<button onclick="quickUnitStart('+js(p.id)+','+js(r.u.id)+')">Revisar versiones y borradores</button>';
   if(r.state==='empty')actions+='<button onclick="$(\'modal\').close();planActive='+js(p.id)+';go(\'planning\')">Asignar CE</button>';
   const total=r.stats?.target||r.ready?.items.length||0,n=r.stats?.ready||r.ready?.items.length||0;
   const status=r.ready?r.ready.items.length+' actividades · portafolio y prueba':r.stats?r.stats.ready+'/'+r.stats.target+' generadas · '+r.stats.approved+'/'+r.stats.target+' aprobadas':r.state==='blocked'?'Revisar versiones anteriores':r.state==='empty'?'Asigna criterios en Programación docente':'Se puede preparar un borrador';
   return '<tr><td><b>'+esc(r.u.title)+'</b><br><span class="muted">'+r.u.criteria.length+' CE · periodo '+esc(r.u.period)+'</span></td><td><b>'+moduleProductionLabels[r.state]+'</b><br><span class="muted">'+esc(status)+'</span>'+(total?'<progress aria-label="Actividades preparadas" value="'+n+'" max="'+total+'" style="width:100%"></progress>':'')+'</td><td><div class="row">'+actions+'</div></td></tr>'
  }).join('');
  modal('Producción del módulo · Portafolios y pruebas','<div class="notice ok">Un portafolio y una prueba por unidad, con cobertura de todos sus criterios en cada fase activa. No se repiten ni se sustituyen borradores existentes.</div><label>Programación<select id="module-production-plan" onchange="moduleProductionStart(this.value)">'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(p.id===x.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group+' · '+x.year)+'</option>').join('')+'</select></label><div class="cards">'+[[rows.length,'Unidades'],[ready,'Pares validados'],[active,'Con borrador'],[pending,'Sin preparar']].map(([n,t])=>'<div class="card"><div class="metric">'+n+'</div><div class="muted">'+t+'</div></div>').join('')+'</div>'+(blocked?'<div class="notice">'+blocked+' unidades necesitan revisión curricular o del banco. No se crearán borradores duplicados.</div>':'')+'<div class="row"><button class="primary" '+(!pending?'disabled':'')+' onclick="moduleProductionSetup('+js(p.id)+')">Preparar unidades pendientes</button><button '+(!ready?'disabled':'')+' onclick="moduleProductionExportForm('+js(p.id)+')">Descargar instrumentos validados</button>'+ (window.studioDesktop?.generate?'<button '+(!moduleBatchCandidates(p).length?'disabled':'')+' onclick="moduleBatchForm('+js(p.id)+')">Generar unidades pendientes por IA</button>':'<span class="muted">Para generación conjunta por API utiliza Studio de escritorio.</span>')+'<button onclick="quickNewPlan()">Nueva programación</button></div><div class="tablewrap"><table><thead><tr><th>Unidad</th><th>Estado de producción</th><th>Continuar</th></tr></thead><tbody>'+links+'</tbody></table></div><p class="muted">Preparar crea borradores locales, no hace llamadas de IA. Después genera las unidades mediante la cola de IA de escritorio o los prompts externos, y revisa y aprueba cada unidad. Los bancos y las ediciones anteriores se conservan.</p><button onclick="$(\'modal\').close()">Cerrar panel</button>')
 }catch(e){notify(e.message)}
}
function moduleProductionSetup(planId){
 try{
  if(genBusy||wizBusy)throw Error('Pausa la generación.');
  const p=planFor(planId);if(!p||!moduleProductionPlans().some(x=>x.id===p.id))throw Error('Programación no válida.');
  const rows=moduleProductionRows(p).filter(r=>r.eligible);if(!rows.length)throw Error('No quedan unidades pendientes.');
  const commonN=Math.max(20,...rows.map(r=>r.u.criteria.length)),phases=Object.keys(GEN_PHASES);
  const number=(id,n,label)=>'<input id="'+id+'" aria-label="'+esc(label)+'" type="number" min="0" max="500" step="1" value="'+n+'" style="min-width:72px;width:100%">';
  const fields=(prefix,n)=>phases.map(k=>'<td>'+number(prefix+'bank-'+k,k==='guided'?0:n,modulePhaseNames[k]+' banco')+number(prefix+'pick-'+k,k==='guided'?0:n,modulePhaseNames[k]+' a realizar')+'</td>').join('');
  modal('Preparar unidades del módulo','<p>Define autoría, dificultad y contexto comunes. En cada fase: banco total (arriba) y actividades a resolver por alumno (abajo). Ajusta cada unidad si lo necesitas.</p><div class="grid"><label>Autoría<input id="mod-author" value="'+esc(SETTINGS.teacherName||'')+'"></label><label>Dificultad<select id="mod-difficulty"><option>baja</option><option selected>media</option><option>alta</option></select></label><label>Duración prueba (minutos)<input id="mod-minutes" type="number" min="0" max="600" value="60"></label><label>Penalización por error (0–1)<input id="mod-penalty" type="number" min="0" max="1" step=".05" value="0.5"></label></div><label>Indicaciones comunes<textarea id="mod-brief" rows="3" maxlength="6000" placeholder="Ej.: supuestos realistas con IGIC y documentos profesionales."></textarea></label><p class="muted">Licencia propuesta CC BY-SA 4.0; revisión y aprobación editorial obligatorias. Máximo 500 actividades por unidad. Cada fase activa debe cubrir todos los CE.</p><div class="tablewrap"><table><thead><tr><th>Unidad / selección</th>'+phases.map(k=>'<th>'+modulePhaseNames[k]+'<br><small>Banco / alumno</small></th>').join('')+'</tr></thead><tbody><tr><td><b>Configuración común</b><br><button onclick="moduleProductionApplyCommon()">Aplicar a marcadas</button></td>'+fields('mod-common-',commonN)+'</tr>'+rows.map(r=>'<tr><td><label class="pick"><input type="checkbox" class="mod-pending" value="'+esc(r.u.id)+'" checked> '+esc(r.u.title)+'</label><span class="muted">'+r.u.criteria.length+' CE</span></td>'+fields('mod-'+r.u.id+'-',Math.max(20,r.u.criteria.length))+'</tr>').join('')+'</tbody></table></div><div class="row"><button onclick="document.querySelectorAll(\'.mod-pending\').forEach(e=>e.checked=true)">Marcar todas</button><button onclick="document.querySelectorAll(\'.mod-pending\').forEach(e=>e.checked=false)">Desmarcar todas</button><button class="primary" onclick="moduleProductionPrepare('+js(p.id)+','+p.revision+')">Crear borradores seleccionados</button><button onclick="moduleProductionStart('+js(p.id)+')">Volver al panel</button></div><div id="mod-errors" role="status"></div>')
 }catch(e){notify(e.message)}
}
function moduleProductionApplyCommon(){
 for(const e of document.querySelectorAll('.mod-pending:checked'))for(const k of Object.keys(GEN_PHASES))for(const field of ['bank','pick'])$('mod-'+e.value+'-'+field+'-'+k).value=$('mod-common-'+field+'-'+k).value;
}
function moduleProductionBuild(p,specs){
 if(!p||!planValid(p)||!p.curriculum.catalogId||!Array.isArray(specs)||!specs.length||new Set(specs.map(s=>s.unitId)).size!==specs.length)throw Error('Selecciona unidades distintas de una programación válida.');
 const rows=moduleProductionRows(p),byId=new Map(rows.map(r=>[r.u.id,r])),drafts=[];
 for(const spec of specs){const r=byId.get(spec.unitId);if(!r?.eligible)throw Error('La unidad '+(r?.u.title||spec.unitId)+' ya tiene producción o no admite nuevos borradores.');try{drafts.push(genRememberBinding(quickMatrix(p,r.u,spec.config)))}catch(e){throw Error(r.u.title+': '+e.message)}}
 const ids=[...genDraftList().map(d=>d.id),...(DB.generalSets||[]).map(s=>s.id),...drafts.map(d=>d.id)];
 if(new Set(ids).size!==ids.length)throw Error('Conflicto de identificadores. No se han creado borradores.');
 return drafts
}
function moduleProductionStore(drafts){
 if(!drafts.length)throw Error('No hay borradores nuevos.');
 const old=genDraftList(),ids=new Set(old.map(d=>d.id));if(drafts.some(d=>ids.has(d.id))||new Set(drafts.map(d=>d.id)).size!==drafts.length)throw Error('Conflicto de borradores.');
 const before={active:DB.generalDraft,saved:DB.generalDrafts};
 try{DB.generalDrafts=[...old,...drafts.slice(1)];DB.generalDraft=drafts[0];genActiveRow='';genPage=0;genQuickAdvanced=false;persist()}
 catch(e){DB.generalDraft=before.active;DB.generalDrafts=before.saved;throw e}
}
function moduleProductionPrepare(planId,revision){
 try{
  if(genBusy||wizBusy)throw Error('Generación en curso.');
  const p=planFor(planId);if(!p||p.revision!==revision)throw Error('La programación ha cambiado. Abre de nuevo el panel.');
  const n=id=>$(id).value===''?NaN:Number($(id).value),common={author:$('mod-author').value,difficulty:$('mod-difficulty').value,brief:$('mod-brief').value.trim(),minutes:n('mod-minutes'),penalty:n('mod-penalty')};
  const specs=[...document.querySelectorAll('.mod-pending:checked')].map(e=>({unitId:e.value,config:{...common,bank:Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,n('mod-'+e.value+'-bank-'+k)])),selection:Object.fromEntries(Object.keys(GEN_PHASES).map(k=>[k,n('mod-'+e.value+'-pick-'+k)]))}}));
  const drafts=moduleProductionBuild(p,specs);moduleProductionStore(drafts);moduleProductionStart(p.id);notify(drafts.length+' borradores guardados. Continúa por la unidad que prefieras.')
 }catch(e){const err=$('mod-errors');if(err)err.textContent=e.message;notify(e.message)}
}
function moduleProductionExportForm(planId){
 try{
  if(genBusy||wizBusy||quickDownloading)throw Error('Operación en curso.');
  const p=planFor(planId),rows=p&&moduleProductionRows(p).filter(r=>r.ready);if(!rows?.length)throw Error('No hay instrumentos validados.');
  modal('Descargar instrumentos del módulo','<p>Se incluyen únicamente los pares validados y seleccionados. Las unidades pendientes o bloqueadas no se incluyen.</p>'+rows.map(r=>'<label class="pick"><input class="mod-export" type="checkbox" value="'+esc(r.ready.s.id)+'" checked> '+esc(r.u.title)+' · portafolio y prueba</label>').join('')+'<label>Formato<select id="mod-format"><option value="offline">HTML autónomo</option><option value="scorm">SCORM 1.2</option><option value="json">Configuraciones docentes JSON</option></select></label><label class="pick"><input type="checkbox" id="mod-supervised" checked> HTML supervisado (PIN configurado obligatorio)</label><p class="muted">Máximo 160 MB por ZIP. Cada unidad tiene su carpeta. Las ediciones se archivan al preparar la descarga; no se envían automáticamente al alumnado.</p><div class="row"><button class="primary" onclick="moduleProductionDownload('+js(p.id)+','+p.revision+')">Descargar selección</button><button onclick="moduleProductionStart('+js(p.id)+')">Volver al panel</button></div>')
 }catch(e){notify(e.message)}
}
function moduleProductionExportPairs(p,ids,supervised){
 if(!p||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Selecciona unidades distintas.');
 const bySet=new Map();for(const r of moduleProductionRows(p))for(const v of r.validSets)bySet.set(v.s.id,r);
 const units=new Set(),packages=new Set(),result=[];
 for(const id of ids){const r=bySet.get(id);if(!r||units.has(r.u.id))throw Error('Banco no válido o unidad repetida.');units.add(r.u.id);const pair=quickUnitPackages(id,supervised);if(pair.length!==2||!pair.some(x=>x.kind==='portfolio')||!pair.some(x=>x.kind==='exam'))throw Error('El banco no produce los dos instrumentos.');for(const q of pair){if(packages.has(q.packageId))throw Error('Edición repetida.');packages.add(q.packageId)}result.push({u:r.u,pair})}
 return result
}
async function moduleProductionDownload(planId,revision){
 if(quickDownloading||genBusy||wizBusy)return;quickDownloading=true;
 try{
  const p=planFor(planId);if(!p||p.revision!==revision)throw Error('La programación ha cambiado.');
  const mode=$('mod-format').value,supervised=$('mod-supervised').checked,ids=[...document.querySelectorAll('.mod-export:checked')].map(e=>e.value);
  if(!['offline','scorm','json'].includes(mode))throw Error('Formato no válido.');
  if(mode==='offline'&&supervised&&!SETTINGS.pinVerifier)throw Error('Configura el PIN docente para exportar HTML supervisado.');
  const snapshot=JSON.stringify([p,DB.items,DB.documents,DB.generalSets,DB.instruments]),pairs=moduleProductionExportPairs(p,ids,supervised),files={},enc=new TextEncoder();let total=0;
  for(let i=0;i<pairs.length;i++){const {u,pair}=pairs[i],folder=String(i+1).padStart(2,'0')+'-'+safeName(u.title)+'/';for(const q of pair){
   const name=folder+q.kind;let value,ext;
   if(mode==='offline'){value=runtimeHTML(q,'offline',SETTINGS.pinVerifier);ext='.html'}
   else if(mode==='scorm'){value=new Uint8Array(await zip({'imsmanifest.xml':manifest(q),'index.html':runtimeHTML(q,'scorm')}).arrayBuffer());ext='-SCORM12.zip'}
   else{value=JSON.stringify(q,null,2);ext='-configuracion.json'}
   total+=typeof value==='string'?enc.encode(value).length:value.length;if(total>160000000)throw Error('ZIP superior a 160 MB. Selecciona menos unidades.');files[name+ext]=value;
  }}
  if(JSON.stringify([planFor(planId),DB.items,DB.documents,DB.generalSets,DB.instruments])!==snapshot)throw Error('Los datos cambiaron durante la exportación. Vuelve a preparar la selección.');
  const blob=zip(files);if(blob.size>160000000)throw Error('ZIP superior a 160 MB.');
  for(const {pair} of pairs)for(const q of pair)if(!DB.instruments.some(x=>x.packageId===q.packageId))DB.instruments.push(clone(q));
  persist();downloadBlob(safeName(p.moduleName)+'-'+mode+'.zip',blob);notify(pairs.length+' unidades · '+pairs.length*2+' instrumentos preparados.')
 }catch(e){notify(e.message)}finally{quickDownloading=false}
}



// Module batch generation. A queue of existing quick-flow drafts; never approves or commits.
function moduleBatchCandidates(p){
 return moduleProductionRows(p).filter(r=>!r.ready&&r.draft?.quickFlow&&r.stats.target>r.stats.ready).map(r=>({u:r.u,d:r.draft,stats:r.stats}))
}
function moduleBatchPlan(p,ids){
 if(!p||!planValid(p)||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Selecciona borradores distintos de una programación válida.');
 const byId=new Map(moduleBatchCandidates(p).map(r=>[r.d.id,r]));
 let pending=0,lots=0;const entries=[];
 for(const id of ids){
  const entry=byId.get(id);if(!entry)throw Error('Borrador ya completo, no válido o fuera de esta programación.');
  const {d,u}=entry;genPlan(d);quickValidateMatrix(d,u);
  for(const row of d.rows)genRowValid(d,row,p,u);
  const remaining=entry.stats.target-entry.stats.ready,planned=d.rows.reduce((n,r)=>n+Math.ceil((r.count-r.items.length)/GEN_BATCH),0);
  pending+=remaining;lots+=planned;entries.push({id,unitId:u.id,title:u.title,remaining,planned});
 }
 return {entries,pending,lots,maxCalls:lots*3}
}
function moduleBatchForm(planId){
 try{
  if(genBusy||wizBusy||quickDownloading)throw Error('Finaliza o pausa la operación actual.');
  if(!window.studioDesktop?.generate)throw Error('La generación conjunta por API requiere Studio de escritorio. En HTML usa los prompts externos de cada unidad.');
  const p=planFor(planId),entries=p&&moduleBatchCandidates(p);if(!entries?.length)throw Error('Prepara primero los borradores pendientes.');
  modal('Generar varias unidades mediante IA','<p>Selecciona los borradores que quieres completar. Se conservan las actividades válidas y las aprobaciones anteriores; las nuevas quedan pendientes de revisión.</p>'+entries.map(({u,d,stats})=>'<label class="pick"><input class="module-batch-pick" type="checkbox" value="'+esc(d.id)+'" checked onchange="moduleBatchEstimate('+js(p.id)+')"> '+esc(u.title)+' · '+(stats.target-stats.ready)+' pendientes de '+stats.target+'</label>').join('')+'<div id="module-batch-estimate" role="status"></div><p class="notice">La aplicación enviará los prompts al proveedor configurado y puede generar costes. Revisa antes las indicaciones y los datos de las unidades. No introduzcas datos personales, documentos reservados ni credenciales en los prompts. Puedes detener la cola después del lote actual.</p><label class="pick"><input id="module-batch-consent" type="checkbox"> Autorizo el envío al proveedor y he revisado los datos de los prompts.</label><div class="row"><button id="module-batch-start" class="primary" onclick="moduleBatchStart('+js(p.id)+','+p.revision+')">Generar selección</button><button onclick="moduleProductionStart('+js(p.id)+')">Volver al módulo</button></div>');
  moduleBatchEstimate(p.id)
 }catch(e){notify(e.message)}
}
function moduleBatchSelected(){return [...document.querySelectorAll('.module-batch-pick:checked')].map(e=>e.value)}
function moduleBatchEstimate(planId){
 const target=$('module-batch-estimate'),btn=$('module-batch-start');
 if(!target||!btn)return;
 try{const q=moduleBatchPlan(planFor(planId),moduleBatchSelected());target.textContent=q.entries.length+' unidades · '+q.pending+' actividades pendientes · '+q.lots+' lotes previstos (hasta '+GEN_BATCH+' actividades por lote) · máximo '+q.maxCalls+' peticiones contando reintentos.';btn.disabled=false}
 catch(e){target.textContent=e.message;btn.disabled=true}
}
// Reuse genRunPending and its per-row retry limits. Stop the entire queue on three
// consecutive requests without any new valid activity. Each draft is saved on activation.
async function moduleBatchRun(planId,revision,ids,generate,onProgress=()=>{},shouldStop=()=>false,ensureSaved=async()=>{}){
 const p=planFor(planId);if(!p||p.revision!==revision)throw Error('La programación ha cambiado.');
 const initial=moduleBatchPlan(p,ids);let calls=0,reason='',empty=0;const results=[];
 for(const entry of initial.entries){
  if(shouldStop()){reason='paused';break}
  const currentPlan=planFor(planId);if(!currentPlan||currentPlan.revision!==revision)throw Error('La programación ha cambiado durante la generación.');
  const d=genDraftList().find(x=>x.id===entry.id);
  if(!d||d.planId!==planId||d.unitId!==entry.unitId||d.planRevision!==revision)throw Error('El borrador ha cambiado.');
  const {u}=genPlan(d);quickValidateMatrix(d,u);for(const r of d.rows)genRowValid(d,r,currentPlan,u);
  if(genStats(d).ready===genStats(d).target){results.push({id:d.id,remaining:0,calls:0});continue}
  genActivateDraft(d);await ensureSaved();
  if(shouldStop()){reason='paused';break}
  let previous=genStats(d).ready,unitCalls=0,stopEmpty=false;
  onProgress({calls,current:entry.id,title:entry.title,results:[...results],maxCalls:initial.maxCalls});
  const result=await genRunPending(d.id,generate,info=>{
   unitCalls=info.calls;
   if(info.stats.ready>previous)empty=0;else empty++;
   previous=info.stats.ready;if(empty>=3)stopEmpty=true;
   onProgress({calls:calls+unitCalls,current:entry.id,title:entry.title,results:[...results],maxCalls:initial.maxCalls});
  },()=>shouldStop()||stopEmpty);
  await ensureSaved();
  calls+=result.calls;results.push({id:d.id,remaining:result.remaining,calls:result.calls,blockedRows:result.blockedRows});
  if(shouldStop()){reason='paused';break}
  if(stopEmpty){reason='no-progress';break}
 }
 const remaining=initial.entries.reduce((n,e)=>{const d=genDraftList().find(x=>x.id===e.id);if(!d)throw Error('No se encuentra un borrador de la cola.');const s=genStats(d);return n+s.target-s.ready},0);
 return {calls,remaining,reason:reason||(remaining?'incomplete':'complete'),results,initial}
}
function moduleBatchVisible(){return $('modal').open&&$('modalTitle').textContent.startsWith('Generación conjunta ·')}
function moduleBatchView(p,ids,info,finished=false,message=''){
 const byId=new Map(genDraftList().map(d=>[d.id,d])),rows=ids.map(id=>{const d=byId.get(id),u=p.units.find(x=>x.id===d?.unitId),s=d&&genStats(d);return {id,title:u?.title||id,stats:s}});
 const total=rows.reduce((n,r)=>n+(r.stats?.target||0),0),ready=rows.reduce((n,r)=>n+(r.stats?.ready||0),0),approved=rows.reduce((n,r)=>n+(r.stats?.approved||0),0);
 modal('Generación conjunta · '+(finished?'Resumen':'En curso'),'<h3>'+esc(p.moduleName)+'</h3><div class="notice" role="status">'+esc(message||(info.title?'Unidad activa: '+info.title:'Preparando cola…'))+'</div><p><b>'+ready+'/'+total+' generadas</b> · '+approved+' aprobadas · '+(ready-approved)+' por revisar · '+info.calls+'/'+info.maxCalls+' peticiones (límite)</p><progress aria-label="Progreso del módulo" value="'+ready+'" max="'+Math.max(1,total)+'" style="width:100%"></progress><div class="tablewrap"><table><thead><tr><th>Unidad</th><th>Generadas</th><th>Aprobadas</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.title)+(r.id===info.current&&!finished?' · en curso':'')+'</td><td>'+(r.stats?r.stats.ready+'/'+r.stats.target:'No disponible')+'</td><td>'+(r.stats?r.stats.approved+'/'+r.stats.target:'—')+'</td></tr>').join('')+'</tbody></table></div>'+(finished?'<div class="row"><button class="primary" onclick="moduleProductionStart('+js(p.id)+')">Volver al módulo y revisar</button><button onclick="backup()">Descargar copia del proyecto</button></div>':'<button onclick="genStop=true;this.disabled=true;this.textContent=\'Pausa solicitada: esperando el lote actual…\'">Pausar después del lote actual</button><p class="muted">Cerrar esta ventana también solicita la pausa. No se aprueba ni publica ninguna actividad automáticamente.</p>'))
}
async function moduleBatchStart(planId,revision){
 if(genBusy||wizBusy||quickDownloading)return;
 let p,ids,info={calls:0,maxCalls:0},started=false;
 try{
  if(!window.studioDesktop?.generate||!desktopReady)throw Error('Abre Studio de escritorio con almacenamiento operativo.');
  if(!$('module-batch-consent')?.checked)throw Error('Confirma la revisión y el envío al proveedor.');
  p=planFor(planId);if(!p||p.revision!==revision)throw Error('La programación ha cambiado.');
  ids=moduleBatchSelected();const q=moduleBatchPlan(p,ids);info.maxCalls=q.maxCalls;
  if(!confirm('¿Generar '+q.pending+' actividades en '+q.entries.length+' unidades? Máximo '+q.maxCalls+' peticiones incluyendo reintentos. Puede tener coste.'))return;
  genBusy=true;genStop=false;started=true;moduleBatchView(p,ids,info);
  const saved=async()=>{await desktopWrite;if(!desktopReady||$('storageStatus').textContent.startsWith('Error de guardado'))throw Error('No se ha podido guardar. Descarga una copia del proyecto antes de continuar.')};
  const r=await moduleBatchRun(planId,revision,ids,prompt=>window.studioDesktop.generate({prompt}),event=>{info=event;if(moduleBatchVisible())moduleBatchView(p,ids,info)},()=>genStop||!moduleBatchVisible(),saved);
  info={calls:r.calls,maxCalls:q.maxCalls};
  const message=r.reason==='no-progress'?'Cola detenida por tres peticiones consecutivas sin actividades válidas. Revisa las incidencias o el proveedor antes de reanudar.':r.reason==='paused'?'Generación pausada. Los lotes válidos permanecen guardados.':r.remaining?'Quedan unidades incompletas: revisa las incidencias antes de continuar.':'Generación terminada. Revisa y aprueba las actividades.';
  if(moduleBatchVisible())moduleBatchView(p,ids,info,true,message+' Pendientes: '+r.remaining+'.');
  notify(message)
 }catch(e){if(started&&moduleBatchVisible())moduleBatchView(p,ids,info,true,e.message);notify(e.message)}
 finally{if(started){genBusy=false;genStop=false;if(!moduleBatchVisible())render()}}
}



// Reutilización explícita de ejercicios públicos en la práctica y el portafolio.
// No se usa un ejercicio público en la reserva de examen. No se descargan lotes sin permiso.
let moduleReuseState=null;
function moduleReuseEligible(r){return !!r&&['training','guided','assessment'].includes(r.phase)&&r.items.length<r.count&&!r.proKind&&!r.documents.length}
function moduleReuseId(v){return (typeof v==='string'||typeof v==='number')&&/^[1-9][0-9]{0,14}$/.test(String(v))}
function moduleReuseProvenance(q,d,r){
 const v=q.librarySource;
 if(!v||v.service!=='FP360 Biblioteca'||!moduleReuseId(v.resourceId)||!moduleReuseId(v.version)||v.originalId!==q.id||v.author!==q.author||v.license!==q.license||typeof v.originalUnit!=='string'||!string(q.author)||q.license!==d.license||!['CC BY-SA 4.0','CC BY 4.0'].includes(q.license)||!['training','guided','assessment'].includes(r.phase)||r.proKind||r.documents.length||q.documents.length||q.caseId||q.dossierPlanId)throw Error('Procedencia, licencia o fase no válida para reutilización.');
}
function moduleReuseRows(d){return d.rows.filter(moduleReuseEligible)}
function moduleReuseCatalogMatch(r,p,entry){
 const [ra,ce]=r.key.split(' · ');
 return entry&&entry.kind==='exercise'&&entry.ext==='json'&&Number(entry.count)===1&&moduleReuseId(entry.id)&&moduleReuseId(entry.current_version)&&entry.module_code===p.moduleCode&&entry.difficulty===r.difficulty&&Array.isArray(entry.criteria)&&entry.criteria.some(c=>Array.isArray(c)&&c[0]===ra&&c[1]===ce);
}
function moduleReuseDuplicate(d,q){
 return DB.items.some(x=>x.id===q.id)||genDraftList().some(x=>x.rows.some(r=>r.items.some(y=>y.q.id===q.id)))||d.rows.some(r=>r.items.some(x=>x.q.id===q.id))||genDuplicate(d,q)|| (DB.instruments||[]).some(x=>(x.items||[]).some(y=>y.id===q.id||y.moduleCode===q.moduleCode&&genPromptKey(y)===genPromptKey(q)))
}
function moduleReuseCandidate(d,rowId,entry,pkg){
 const {p,u}=genPlan(d),r=d.rows.find(x=>x.id===rowId);
 if(!moduleReuseEligible(r)||!moduleReuseCatalogMatch(r,p,entry))throw Error('Fila completa o recurso incompatible.');
 bibPublic(pkg);
 if(!pkg||pkg.schemaVersion!=='1.0'||!Array.isArray(pkg.items)||pkg.items.length!==1||!Array.isArray(pkg.documents)||pkg.documents.length||pkg.stages||pkg.format)throw Error('Solo se admite un ejercicio autónomo sin adjuntos.');
 const original=pkg.items[0],spec=genSpec(d,r,p,u);
 if(!original||!safeId(original.id)||!Array.isArray(original.documents)||original.documents.length||original.caseId||original.dossierPlanId||original.librarySource||original.generationPhase==='exam')throw Error('Ejercicio vinculado, de examen, ya reutilizado o no autónomo.');
 for(const k of Object.keys(spec))if(!['author','unit'].includes(k)&&original[k]!==spec[k])throw Error('No coincide '+k+'.');
 if(!string(original.author)||!['CC BY-SA 4.0','CC BY 4.0'].includes(original.license)||original.license!==d.license||!string(original.unit))throw Error('Autoría o licencia no compatible con el borrador.');
 if(moduleReuseDuplicate(d,original))throw Error('El ejercicio o su enunciado ya existe en el banco, en otro borrador o en un instrumento archivado.');
 if(editorialErrors(original).length)throw Error('El recurso no tiene la ficha editorial completa.');
 const q=clone(original);q.unit=u.title;
 for(const k of ['generationSet','generationRow','generationPhase','generationRevision'])delete q[k];
 q.librarySource={service:'FP360 Biblioteca',resourceId:Number(entry.id),version:Number(entry.current_version),originalId:original.id,originalUnit:original.unit,author:original.author,license:original.license};
 const attribution='FP360 Biblioteca · recurso '+entry.id+' v'+entry.current_version+' · '+original.author+' · '+original.license+' · unidad de origen: '+original.unit;
 q.editorial={...q.editorial,thirdParty:[...new Set([...(q.editorial.thirdParty||[]),attribution])],originality:false,licenseAccepted:false,revisionAccepted:false};
 genRowValid(d,r,p,u);genCheckItem(q,d,r,p,u);
 return q
}
function moduleReuseOpen(rowId=''){
 try{
  if(genBusy||wizBusy||quickDownloading)throw Error('Termina o pausa la operación actual.');
  const d=genDraft(),{p,u}=genPlan(d),rows=moduleReuseRows(d),r=rows.find(x=>x.id===rowId)||rows[0];
  moduleReuseState=null;
  if(!r){notify('No hay huecos reutilizables en las fases del portafolio.');return}
  modal('Reutilizar desde Biblioteca · '+u.title,'<p>Busca un ejercicio público para una fila concreta. Se conservarán su autoría y licencia. Solo ejercicios autónomos, sin documentos adjuntos, de la misma edición curricular, tipo y dificultad. Las pruebas objetivas quedan fuera de esta reutilización.</p><label>Fila pendiente<select id="module-reuse-row" onchange="moduleReuseOpen(this.value)">'+rows.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===r.id?'selected':'')+'>'+esc(x.key+' · '+GEN_PHASES[x.phase]+' · '+TYPES[x.type]+' · '+x.difficulty+' · '+(x.count-x.items.length)+' pendientes')+'</option>').join('')+'</select></label><div class="row"><button class="primary" onclick="moduleReuseSearch('+js(r.id)+')">Buscar ejercicios compatibles</button><button onclick="genReview()">Volver al borrador</button></div><div id="module-reuse-results" role="status"><p class="muted">Solo se envían el código del módulo y el RA/CE. El catálogo no incluye el tipo exacto: se comprueba al descargar una actividad concreta.</p></div>');
 }catch(e){notify(e.message)}
}
async function moduleReuseSearch(rowId){
 if(genBusy||wizBusy||quickDownloading)return;
 const node=$('module-reuse-results');
 try{
  const d=genDraft(),{p}=genPlan(d),r=d.rows.find(x=>x.id===rowId);
  if(!node||!moduleReuseEligible(r))throw Error('Fila no disponible.');
  genBusy=true;moduleReuseState=null;node.textContent='Consultando el catálogo…';
  const [ra,ce]=r.key.split(' · '),h=await bibJSON('health');
  if(h.service!=='FP360 Biblioteca'||h.protocol!==1)throw Error('Protocolo no compatible.');
  const x=await bibJSON('catalog',{kind:'exercise',module_code:p.moduleCode,ra,ce});
  if(!Array.isArray(x.items)||x.items.length>50)throw Error('Catálogo no válido.');
  if(node!==$('module-reuse-results')||genDraft().id!==d.id||$('module-reuse-row')?.value!==rowId)return;
  genPlan(genDraft());const rows=x.items.filter(entry=>moduleReuseCatalogMatch(r,p,entry));
  moduleReuseState={draftId:d.id,rowId,rows,preview:null};
  node.innerHTML='<p>'+rows.length+' candidatos de la primera página. Tipo, edición curricular, licencia y duplicados se validan en la vista previa.</p>'+rows.map((entry,i)=>'<div class="step"><b>'+esc(entry.title)+'</b><p>'+esc(entry.description||'')+'</p><p class="muted">'+esc(entry.authors||'')+' · '+esc(entry.license||'')+' · '+esc(String(entry.downloads||0))+' descargas</p><button onclick="moduleReusePreview('+i+')">Descargar y revisar</button></div>').join('')+(rows.length?'':'<p>Sin candidatos en esta página. Puedes generar los pendientes mediante IA.</p>');
 }catch(e){if(node&&node===$('module-reuse-results'))node.textContent=e.message;notify(e.message)}finally{genBusy=false}
}
async function moduleReusePreview(i){
 if(genBusy||wizBusy||quickDownloading)return;
 const state=moduleReuseState,entry=state?.rows[i],node=$('module-reuse-results');
 try{
  if(!entry||!node||genDraft().id!==state.draftId||$('module-reuse-row')?.value!==state.rowId)throw Error('Selección caducada. Vuelve a buscar.');
  if(!confirm('¿Descargar «'+entry.title+'» para revisar su enunciado y solución? La biblioteca contará una descarga.'))return;
  genBusy=true;state.preview=null;node.textContent='Descargando y validando…';
  const b=await bibFetch('download',{id:entry.id,version:entry.current_version}),pkg=JSON.parse(await b.text());
  if(node!==$('module-reuse-results')||moduleReuseState!==state||genDraft().id!==state.draftId)return;
  const q=moduleReuseCandidate(genDraft(),state.rowId,entry,pkg);
  state.preview={entry,pkg,id:q.id};
  node.innerHTML='<div class="step"><h3>'+esc(q.title)+'</h3><p class="muted">'+esc(q.author+' · '+q.license)+' · recurso '+entry.id+' v'+entry.current_version+'</p><p>'+esc(q.prompt)+'</p><details open><summary>Solución y ficha docente</summary><pre style="white-space:pre-wrap">'+esc(editorialSolution(q))+'</pre><p>'+esc(q.feedback)+'</p><p>'+esc(q.editorial.instructions)+'</p></details><p>Se incorporará como pendiente de aprobación, con su autoría original. No se enviará a la IA. La unidad de destino se actualizará.</p><label class="pick"><input id="module-reuse-confirm" type="checkbox"> He comprobado la adecuación y acepto la atribución y licencia indicadas.</label><button class="primary" onclick="moduleReuseAdd()">Incorporar al borrador</button><button onclick="moduleReuseOpen('+js(state.rowId)+')">Descartar y volver</button></div>';
 }catch(e){if(node&&node===$('module-reuse-results'))node.innerHTML='<p class="notice bad">'+esc(e.message)+'</p><button onclick="moduleReuseOpen('+js(state?.rowId||'')+')">Volver a la búsqueda</button>';notify(e.message)}finally{genBusy=false}
}
function moduleReuseAdd(){
 try{
  if(genBusy||wizBusy||quickDownloading||!$('module-reuse-confirm')?.checked)throw Error('Confirma la revisión del recurso.');
  const s=moduleReuseState,preview=s?.preview,d=clone(genDraft());
  if(!preview||s.draftId!==d.id)throw Error('Selección caducada.');
  const q=moduleReuseCandidate(d,s.rowId,preview.entry,preview.pkg),r=d.rows.find(x=>x.id===s.rowId);
  r.items.push({q,approved:false,revision:1,history:[],proDocument:null,proReviewed:true});
  DB.generalDraft=d;moduleReuseState=null;persist();genReview();notify('Ejercicio incorporado con autoría original; queda pendiente de aprobación.');
 }catch(e){notify(e.message)}
}
function moduleReuseRemove(rowId,id){
 try{
  if(genBusy||wizBusy)return;const d=clone(genDraft()),r=d.rows.find(x=>x.id===rowId),i=r?.items.findIndex(x=>x.q.id===id&&x.q.librarySource);
  if(i==null||i<0)throw Error('Recurso reutilizado no encontrado.');
  if(!confirm('¿Retirar el ejercicio reutilizado del borrador? Se mantiene la cantidad prevista y el hueco queda pendiente.'))return;
  r.items.splice(i,1);DB.generalDraft=d;persist();genReview(rowId,genPage,true);
 }catch(e){notify(e.message)}
}

