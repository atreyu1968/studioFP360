// Portable teaching packages. No grades, pupil rosters, credentials or personal recovery instruments.
const SHARE_FORMAT='aulafp360-teaching-package';
const SHARE_LIMIT=80000000;
function sharedPlan(p,units){return {id:p.id,revision:p.revision,group:'PLANTILLA',year:p.year,title:p.title,moduleCode:p.moduleCode,moduleName:p.moduleName,curriculum:clone(p.curriculum),units:clone(units),ceWeights:clone(p.ceWeights||{}),instrumentWeights:clone(p.instrumentWeights),pass:p.pass,coverage:p.coverage,requireAllRA:p.requireAllRA,allowFailedCE:p.allowFailedCE!==false,deliveryPolicy:deliveryPolicy(p),unitWeightMode:p.unitWeightMode||'criteria',continuousMode:p.continuousMode||'average',continuousLinks:clone((p.continuousLinks||[]).filter(l=>units.some(u=>u.criteria.includes(l.from))&&units.some(u=>u.criteria.includes(l.to))&&units.length>1))} }
function makeTeachingPackage(planId,unitId=''){
 let p=planFor(planId);if(!p||!planValid(p))throw Error('Selecciona una programación válida.');let units=p.units.filter(u=>!unitId||u.id===unitId);if(!units.length)throw Error('No hay unidades para compartir.');
 let unitIds=new Set(units.map(u=>u.id)),keys=new Set(units.flatMap(u=>u.criteria)),all=DB.items.filter(q=>q.moduleCode===p.moduleCode&&(!q.dossierPlanId||q.dossierPlanId===p.id&&unitIds.has(q.dossierUnitId))),selected=unitId?all.filter(q=>keys.has(q.ra+' · '+q.ce)):all,caseIds=new Set(selected.map(q=>q.caseId).filter(Boolean));selected=all.filter(q=>selected.includes(q)||caseIds.has(q.caseId));
 let instruments=DB.instruments.filter(x=>!x.special&&x.planning?.planId===p.id&&unitIds.has(x.planning.unitId));let draft=DB.project;if(!draft.special&&draft.planning?.planId===p.id&&unitIds.has(draft.planning.unitId)&&!validateProject(draft).err.length){let d=build(draft),canon=x=>{let v=clone(x);delete v.packageId;return JSON.stringify(v)};if(!instruments.some(x=>canon(x)===canon(d)))instruments=[...instruments,d]}
 instruments=instruments.map(x=>{let y=clone(x);y.planning.group='PLANTILLA';delete y.special;delete y.pinVerifier;delete y.apiKey;delete y.settings;return y});
 let needed=new Set(selected.flatMap(q=>q.documents)),documents=DB.documents.filter(d=>needed.has(d.id));let pack={format:SHARE_FORMAT,schemaVersion:'1.0',packageId:uid('share'),kind:unitId?'unit':'module',createdAt:new Date().toISOString(),plan:sharedPlan(p,units),items:clone(selected),documents:clone(documents),instruments};validateTeachingPackage(pack);return pack;
}
function validateTeachingPackage(x){
 if(!x||x.format!==SHARE_FORMAT||x.schemaVersion!=='1.0'||!safeId(x.packageId)||!['unit','module'].includes(x.kind)||!planValid(x.plan)||x.plan.group!=='PLANTILLA'||!x.plan.units.length||x.kind==='unit'&&x.plan.units.length!==1)throw Error('Paquete docente o programación no válidos.');
 for(let [a,max,key] of [[x.items,5000,'id'],[x.documents,1000,'id'],[x.instruments,500,'packageId']])if(!Array.isArray(a)||a.length>max||new Set(a.map(v=>v?.[key])).size!==a.length)throw Error('Colección de recursos no válida o duplicada.');
 let docs=new Set(x.documents.map(d=>d.id));if(x.documents.some(d=>!docValid(d)))throw Error('Documentos no válidos.');
 let errors=[];for(let q of x.items){if(q.moduleCode!==x.plan.moduleCode)throw Error('Actividad de otro módulo: '+q.id);errors.push(...validate(q).map(e=>q.id+': '+e));if(q.documents?.some(id=>!docs.has(id)))errors.push('Falta documento de '+q.id);if(q.catalogId)errors.push(...catalogueResourceErrors(q).map(e=>q.id+': '+e));}
 if(errors.length)throw Error(errors.slice(0,8).join('\n'));
 for(let z of x.instruments){if(!safeId(z.packageId)||z.special||z.moduleCode!==x.plan.moduleCode||z.planning?.planId!==x.plan.id||z.planning?.group!=='PLANTILLA'||!x.plan.units.some(u=>u.id===z.planning?.unitId)||!Array.isArray(z.items)||!Array.isArray(z.documents)||!Array.isArray(z.stages)||new Set(z.items.map(q=>q.id)).size!==z.items.length||new Set(z.documents.map(d=>d.id)).size!==z.documents.length||z.documents.some(d=>!docValid(d)))throw Error('Instrumento no compartible o ajeno a la unidad.');let v=validateProject(z,z.items,z.documents);if(v.err.length)throw Error('Instrumento '+z.title+': '+v.err.join('; '));}
 return true;
}
function teachingZIP(x){let files={'studio-package.json':JSON.stringify(x),'LEEME.txt':'AulaFP360 · Paquete docente '+(x.kind==='unit'?'de unidad':'de módulo')+'\nContiene soluciones. No entregar al alumnado. Importar ZIP en Programación docente.\nNo incluye listas de alumnado, notas, informes, credenciales ni recuperaciones individuales. Revisar cualquier dato personal presente en textos o documentos adjuntos.\n'};
 let docs=new Map(x.documents.map(d=>[d.id,d]));for(let q of x.items){let dir='recursos/'+safeName(q.id)+'/';files[dir+'actividad.json']=JSON.stringify({schemaVersion:'1.0',items:[q],documents:q.documents.map(id=>docs.get(id))},null,2);if(q.editorial&&q.curricularReference)files[dir+'ficha-docente.pdf']=resourcePDF(q,q.documents.map(id=>docs.get(id)))}
 for(let d of x.documents)files['documentos/'+d.id+'-'+safeName(d.name)]=Uint8Array.from(atob(d.base64),c=>c.charCodeAt(0));let z=zip(files);if(z.size>SHARE_LIMIT)throw Error('El paquete supera 80 MB. Reduce documentos o comparte unidades por separado.');return z;}
function exportTeachingPackage(unitId=''){try{let x=makeTeachingPackage(planActive,unitId);if(!confirm(`Se incluirán ${x.plan.units.length} unidades, ${x.items.length} actividades (todas las relacionadas con los CE elegidos y sus expedientes), ${x.instruments.length} instrumentos ordinarios y ${x.documents.length} documentos del banco. Incluye soluciones. Comprueba que los textos y adjuntos no contienen datos personales. ¿Exportar paquete docente?`))return;let name=unitId?x.plan.units[0].title:x.plan.moduleName;downloadBlob(safeName(name)+'-docente.zip',teachingZIP(x));notify('Paquete docente generado.')}catch(e){notify(e.message)}}
// ZIP reader: extract only known JSON entries, no filesystem writes, CRC and bounded decompression.
async function readTeachingZIP(file){if(!file||file.size<22||file.size>SHARE_LIMIT)throw Error('ZIP vacío o superior a 80 MB.');let b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===b.length){end=i;break}if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error('ZIP inválido o multipartes.');let count=v.getUint16(end+10,true),at=v.getUint32(end+16,true),sizeDir=v.getUint32(end+12,true),entries=new Map(),names=new Set(),total=0;if(!count||count>12000||at+sizeDir!==end)throw Error('Directorio ZIP inválido.');for(let i=0;i<count;i++){if(at+46>end||v.getUint32(at,true)!==0x02014b50)throw Error('Directorio ZIP truncado.');let flags=v.getUint16(at+8,true),method=v.getUint16(at+10,true),crc=v.getUint32(at+16,true),comp=v.getUint32(at+20,true),size=v.getUint32(at+24,true),nl=v.getUint16(at+28,true),el=v.getUint16(at+30,true),cl=v.getUint16(at+32,true),pos=v.getUint32(at+42,true);if(at+46+nl+el+cl>end)throw Error('Directorio ZIP truncado.');let name=new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(at+46,at+46+nl));at+=46+nl+el+cl;if(!name||name.includes('\\')||name.startsWith('/')||name.split('/').includes('..')||names.has(name)||flags&1||![0,8].includes(method))throw Error('Entrada ZIP no admitida.');names.add(name);if((total+=size)>160000000)throw Error('Contenido descomprimido excesivo.');if(!['studio-package.json','actividad.json'].includes(name))continue;if(size>SHARE_LIMIT||pos+30>b.length||v.getUint32(pos,true)!==0x04034b50)throw Error('Entrada JSON inválida.');let start=pos+30+v.getUint16(pos+26,true)+v.getUint16(pos+28,true);if(start+comp>b.length)throw Error('ZIP truncado.');let raw=b.slice(start,start+comp);if(method===8){let reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[],n=0;for(;;){let x=await reader.read();if(x.done)break;n+=x.value.length;if(n>size||n>SHARE_LIMIT){await reader.cancel();throw Error('Contenido descomprimido excesivo.')}chunks.push(x.value)}raw=new Uint8Array(n);let off=0;for(let c of chunks){raw.set(c,off);off+=c.length}}if(raw.length!==size||crc32(raw)!==crc)throw Error('La comprobación de integridad del ZIP ha fallado.');entries.set(name,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));}if(at!==end||entries.size!==1)throw Error('No es un ZIP docente de Studio.');return entries.get('studio-package.json')||entries.get('actividad.json')}
let sharePending=null;
function prepareTeachingImport(x){validateTeachingPackage(x);sharePending=x;let compatible=DB.plans.filter(p=>p.moduleCode===x.plan.moduleCode&&curriculumFingerprint(p.curriculum)===curriculumFingerprint(x.plan.curriculum));modal('Importar '+(x.kind==='unit'?'unidad':'módulo')+' docente',`<p><b>${esc(x.plan.moduleName)}</b> · ${x.plan.units.length} unidades · ${x.items.length} actividades · ${x.instruments.length} instrumentos.</p><div class="notice">Se crearán nuevos identificadores de instrumentos y no se importarán informes ni alumnos. Los recursos idénticos se reutilizan; un conflicto de contenido detiene toda la importación.</div><label>Destino<select id="shareTarget" onchange="$('shareNew').hidden=!!this.value"><option value="">Nueva programación</option>${compatible.map(p=>`<option value="${esc(p.id)}">Añadir unidades a ${esc(p.group+' · '+p.year)}</option>`).join('')}</select></label><div id="shareNew" class="grid"><label>Grupo de destino<input id="shareGroup" placeholder="1.º GA B"></label><label>Curso académico<input id="shareYear" value="${esc(x.plan.year)}"></label></div><p class="muted">Si añades a una programación existente se mantienen sus reglas de evaluación y sus pesos.</p><button class="primary" onclick="commitTeachingImport()">Importar sin sobrescribir</button>`)}
// Imported scoped activities must retain their phase but belong to the destination unit.
function sharedScopedCopy(q,source,p,unitMap){
 const y=clone(q);if(!y.dossierPlanId)return y;
 if(y.dossierPlanId!==source.id||!unitMap.has(y.dossierUnitId))throw Error('Expediente ajeno a la programación o unidad compartida: '+y.id);
 const unit=unitMap.get(y.dossierUnitId),scope=p.id+'|'+unit+'|';
 const stable=(kind,id)=>{const raw=scope+kind+'|'+id,enc=new TextEncoder();return 'shared-'+kind+'-'+crc32(enc.encode(raw)).toString(16).padStart(8,'0')+'-'+crc32(enc.encode([...raw].reverse().join(''))).toString(16).padStart(8,'0')};
 y.id=stable('act',y.id);if(y.caseId)y.caseId=stable('case',y.caseId);
 y.dossierPlanId=p.id;y.dossierUnitId=unit;
 for(const k of ['generationSet','generationRow','generationRevision','portfolioSet','portfolioBlock'])delete y[k];
 return y
}
function sharedScopedInstrument(z,source,p,unitMap){
 const y=clone(z),ids=new Map();y.items=y.items.map(q=>{const a=sharedScopedCopy(q,source,p,unitMap);ids.set(q.id,a.id);return a});
 if(new Set(y.items.map(q=>q.id)).size!==y.items.length)throw Error('Conflicto de identificadores al importar expediente.');
 y.stages=y.stages.map(s=>({...s,pool:s.pool.map(id=>{if(!ids.has(id))throw Error('Actividad ausente del instrumento compartido: '+id);return ids.get(id)})}));
 return y
}
function importTeachingPackage(x,{targetId='',group='',year='' }={}){validateTeachingPackage(x);let source=x.plan,target=targetId?planFor(targetId):null;if(targetId&&(!target||target.moduleCode!==source.moduleCode||curriculumFingerprint(target.curriculum)!==curriculumFingerprint(source.curriculum)))throw Error('El destino no tiene el mismo currículo.');let p=target?clone(target):{...sharedPlan(source,[]),id:uid('plan'),revision:1,group:group.trim(),year:year.trim().replace('/','-')};if(!p.group||p.group==='PLANTILLA')throw Error('Indica el grupo real de destino.');if(DB.plans.some(z=>z.id!==p.id&&z.moduleCode===p.moduleCode&&z.year===p.year&&norm(z.group)===norm(p.group)))throw Error('Ya existe una programación para este módulo, grupo y curso.');
 let map=new Map();for(let u of source.units){let existing=p.units.find(z=>norm(z.title)===norm(u.title));if(existing){if(existing.period!==u.period||existing.hours!==u.hours||!same([...existing.criteria].sort(),[...u.criteria].sort()))throw Error('Unidad con mismo título y distinta configuración: '+u.title);map.set(u.id,existing.id)}else{let id=uid('ud');p.units.push({...clone(u),id});map.set(u.id,id)}}if(target)p.revision++;else p.continuousLinks=clone(source.continuousLinks||[]);if(!planValid(p))throw Error('Programación de destino no válida.');
 let newDocs=[],newItems=[],newInstruments=[];for(let d of x.documents){let old=DB.documents.find(v=>v.id===d.id);if(old&&!same(old,d))throw Error('Conflicto de documento: '+d.id);if(!old)newDocs.push(clone(d))}for(let original of x.items){let q=sharedScopedCopy(original,source,p,map),old=item(q.id)||newItems.find(v=>v.id===q.id);if(old&&!same(old,q))throw Error('Conflicto de actividad: '+q.id);if(!old)newItems.push(q)}
 for(let z of x.instruments){let y=sharedScopedInstrument(z,source,p,map),u=p.units.find(u=>u.id===map.get(z.planning.unitId));y.packageId=uid('pkg');y.planning={...y.planning,planId:p.id,unitId:u.id,unitTitle:u.title,revision:p.revision,group:p.group,year:p.year,period:u.period};delete y.special;delete y.pinVerifier;delete y.apiKey;delete y.settings;let canonical=v=>{let a=clone(v);delete a.packageId;if(a.planning)delete a.planning.revision;return JSON.stringify(a)};if([...DB.instruments,...newInstruments].some(v=>canonical(v)===canonical(y)))continue;let v=validateProject(y,y.items,y.documents);if(v.err.length)throw Error('Instrumento incompatible: '+y.title+' · '+v.err.join('; '));newInstruments.push(y)}
 DB.documents.push(...newDocs);DB.items.push(...newItems);DB.instruments.push(...newInstruments);if(target)DB.plans=DB.plans.map(z=>z.id===p.id?p:z);else DB.plans.push(p);if(!DB.curricula[p.moduleCode])DB.curricula[p.moduleCode]=clone(p.curriculum);planActive=p.id;persist();return {planId:p.id,units:p.units.length,items:newItems.length,instruments:newInstruments.length};}
function commitTeachingImport(){try{if(!sharePending)throw Error('No hay paquete seleccionado.');let r=importTeachingPackage(sharePending,{targetId:$('shareTarget').value,group:$('shareGroup').value,year:$('shareYear').value});sharePending=null;$('modal').close();go('planning');notify('Paquete importado · '+r.items+' actividades nuevas · '+r.instruments+' instrumentos nuevos.')}catch(e){notify(e.message)}}
async function importTeachingFile(file){let x=await readTeachingZIP(file);if(x.format===SHARE_FORMAT){prepareTeachingImport(x);return}let r=importData(x);persist();render();notify(r.added+' actividades incorporadas'+(r.errors.length?' · '+r.errors.join('; '):''));}


// Biblioteca FP360, protocolo 1. No envía cookies, tokens ni copias completas.
const BIB_API='https://biblioteca.redfp360.net/studio-api.php',BIB_MAX=80000000;
let bib={rows:[],filters:{},offset:0,selected:new Set(),busy:false,status:'Conecta para buscar materiales publicados.'};
const bibKinds={exercise:'Ejercicio',bank:'Banco',portfolio:'Portafolio',exam:'Prueba objetiva',unit:'Unidad',module:'Módulo'};
function bibPublic(x){
 if(!x||typeof x!=='object')return;
 for(let [k,v] of Object.entries(x)){
  if(['apikey','pinverifier','password','roster','rosters','students','reports','credentials','accesstoken','refreshtoken','studentid','corrections'].includes(k.toLowerCase())&&v!==null&&v!==undefined&&v!==false&&v!==''&&!(Array.isArray(v)&&!v.length))throw Error('Datos privados: '+k);
  if(v&&typeof v==='object')bibPublic(v)
 }
}
function bibURL(route,params={}){let u=new URL(BIB_API);u.searchParams.set('route',route);for(let [k,v] of Object.entries(params))if(v!==''&&v!=null)u.searchParams.set(k,String(v));return u.href}
async function bibFetch(route,params={},options={}){
 let c=new AbortController(),t=setTimeout(()=>c.abort(),120000);
 try{
  let r=await fetch(bibURL(route,params),{...options,credentials:'omit',cache:'no-store',redirect:'error',signal:c.signal});
  if(!r.ok){let msg='HTTP '+r.status;try{let x=await r.json();if(typeof x.error==='string')msg=x.error.slice(0,600)}catch{}throw Error(msg)}
  if(Number(r.headers.get('Content-Length')||0)>BIB_MAX||!r.body)throw Error('Respuesta vacía o demasiado grande.');
  let rd=r.body.getReader(),chunks=[],n=0;
  try{for(;;){let x=await rd.read();if(x.done)break;if((n+=x.value.length)>BIB_MAX){await rd.cancel();throw Error('Respuesta superior a 80 MB.')}chunks.push(x.value)}}finally{rd.releaseLock()}
  return new Blob(chunks,{type:r.headers.get('Content-Type')||'application/octet-stream'})
 }catch(e){if(e.name==='AbortError')throw Error('Tiempo de conexión agotado.');if(e instanceof TypeError)throw Error('Conexión no disponible: revisa HTTPS, túnel y CORS. Usa el catálogo web como alternativa.');throw e}finally{clearTimeout(t)}
}
async function bibJSON(route,params={},opts={}){return JSON.parse(await(await bibFetch(route,params,opts)).text())}
function bibRefresh(){if(page==='community')render()}
async function bibRun(fn){if(bib.busy)return;bib.busy=true;bib.status='Procesando…';bibRefresh();try{await fn()}catch(e){bib.status=e.message;notify(e.message)}finally{bib.busy=false;bibRefresh()}}
function bibRead(){for(let k of ['q','module_code','ra','ce','kind','sort'])bib.filters[k]=$('bib-'+k).value.trim();bibSearch(0)}
function bibSearch(offset=0){return bibRun(async()=>{
 let h=await bibJSON('health');if(h.service!=='FP360 Biblioteca'||h.protocol!==1)throw Error('Protocolo incompatible.');
 let x=await bibJSON('catalog',{...bib.filters,offset});
 if(!Array.isArray(x.items)||x.items.length>50)throw Error('Catálogo inválido.');
 bib.rows=x.items.filter(r=>Number.isSafeInteger(Number(r.id))&&Number(r.id)>0&&Number.isSafeInteger(Number(r.current_version))&&Number(r.current_version)>0&&Object.hasOwn(bibKinds,r.kind)&&['json','zip'].includes(r.ext));
 bib.offset=offset;bib.selected.clear();bib.status=bib.rows.length+' recursos · Biblioteca '+h.version
})}
function bibToggle(i,on){if(bib.busy||bib.rows[i]?.kind!=='exercise')return;if(on)bib.selected.add(i);else bib.selected.delete(i);$('bib-count').textContent=bib.selected.size+' seleccionados'}
function bibBank(x){
 bibPublic(x);
 if(!x||x.schemaVersion!=='1.0'||!Array.isArray(x.items)||!x.items.length||!Array.isArray(x.documents)||x.stages||x.format===SHARE_FORMAT)throw Error('Banco incompatible.');
 if(x.items.some(q=>q.caseId||q.dossierPlanId))throw Error('Importa expedientes mediante unidad o módulo docente.');
 let before=clone(DB);
 try{let r=importData(x),bad=r.errors.filter(e=>!e.endsWith(': ya importada'));if(bad.length)throw Error(bad.slice(0,8).join('\n'));persist();return r.added+' actividades nuevas; '+r.errors.length+' ya existentes.'}catch(e){DB=before;throw e}
}
function bibOne(i){let r=bib.rows[i];if(!r||bib.busy||!confirm('¿Importar '+r.title+'? Incluye soluciones.'))return;return bibRun(async()=>{
 let b=await bibFetch('download',{id:r.id,version:r.current_version}),x=r.ext==='zip'?await readTeachingZIP(b):JSON.parse(await b.text());bibPublic(x);
 if(['unit','module'].includes(r.kind)){if(x.format!==SHARE_FORMAT||x.kind!==r.kind)throw Error('Paquete docente incompatible.');prepareTeachingImport(x);bib.status='Elige la programación de destino.';return}
 if(['portfolio','exam'].includes(r.kind)){if(x.kind!==r.kind||x.special||x.planning&&x.planning.group!=='PLANTILLA')throw Error('Instrumento no compartible.');let n=importInstrument(x);if(n)persist();bib.status=n?'Configuración archivada. Revisa antes de asignar a un grupo.':'Ya archivado.'}
 else bib.status=bibBank(x);notify(bib.status)
})}
function bibMany(){let rows=[...bib.selected].map(i=>bib.rows[i]);if(!rows.length||rows.length>100||rows.some(r=>r?.kind!=='exercise'))return notify('Selecciona de 1 a 100 ejercicios.');
 if(!confirm('¿Importar '+rows.length+' ejercicios?'))return;
 return bibRun(async()=>{let x=await bibJSON('selection',{}, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:rows.map(r=>({id:Number(r.id),version:Number(r.current_version)}))})});bib.status=bibBank(x);bib.selected.clear();notify(bib.status)})
}
let bibPending=null;
function bibForm(x,name,blob){
 bibPublic(x);if(bib.busy||blob.size>BIB_MAX||!x.items?.length)throw Error('Operación no disponible o archivo superior a 80 MB.');
 bibPending={blob,name};let q=x.items[0];
 modal('Compartir en Biblioteca','<p>'+esc(name)+' · '+x.items.length+' actividades</p><p class="notice">Las soluciones serán públicas tras moderación. Revisa textos y adjuntos.</p><div class="grid">'+[['Title','Título',x.title||x.plan?.units?.[0]?.title||q.title],['Family','Familia','Administración y Gestión'],['Cycle','Ciclo',''],['Authors','Autoría',[...new Set(x.items.map(q=>q.author).filter(Boolean))].join('; ')],['License','Licencia',[...new Set(x.items.map(q=>q.license).filter(Boolean))].join('; ')],['Desc','Descripción pedagógica','']].map(([k,t,v])=>'<label>'+t+'<input id="bibPub'+k+'" value="'+esc(v)+'"></label>').join('')+'</div><p><label><input id="bibRights" type="checkbox"> Dispongo de derechos y he comprobado que no hay datos personales ni confidenciales.</label></p><p><label><input id="bibAck" type="checkbox"> Acepto que los materiales y soluciones sean públicos tras moderación.</label></p><p><a href="https://biblioteca.redfp360.net/privacidad.php" target="_blank" rel="noopener noreferrer">Condiciones de aportación</a></p><button id="bibSend" class="primary" onclick="bibSend()">Enviar a revisión</button><p id="bibResult" role="status"></p>')
}
function bibPublishItems(){try{
 let ids=[...document.querySelectorAll('#bib-local input:checked')].map(e=>e.value),items=ids.map(item);
 if(!items.length||items.some(q=>!q||q.caseId||q.dossierPlanId)||new Set(items.map(q=>q.moduleCode)).size!==1)throw Error('Selecciona ejercicios autónomos de un solo módulo.');
 let documents=DB.documents.filter(d=>items.some(q=>q.documents.includes(d.id)));
 for(let q of items)if(validate(q).length||q.documents.some(id=>!documents.some(d=>d.id===id&&docValid(d))))throw Error('Actividad o documentación inválida: '+q.title);
 let x={schemaVersion:'1.0',items:clone(items),documents:clone(documents)};bibForm(x,safeName(items.length===1?items[0].title:'Banco-'+items[0].moduleCode)+'.json',new Blob([JSON.stringify(x)],{type:'application/json'}))
}catch(e){notify(e.message)}}
function bibPublishInstrument(){try{
 let x=build();if(x.special||x.items.some(q=>q.caseId||q.dossierPlanId))throw Error('Los instrumentos vinculados se comparten por unidad o módulo; las recuperaciones individuales no se comparten.');
 if(x.planning)x.planning.group='PLANTILLA';for(let k of ['special','pinVerifier','apiKey','settings'])delete x[k];
 bibForm(x,safeName(x.title)+'.json',new Blob([JSON.stringify(x)],{type:'application/json'}))
}catch(e){notify(e.message)}}
function bibUnits(){let p=planFor($('bib-plan').value);$('bib-unit').innerHTML='<option value="">Módulo completo</option>'+((p?.units||[]).map(u=>'<option value="'+esc(u.id)+'">'+esc(u.title)+'</option>').join(''))}
function bibPublishPlan(){try{let x=makeTeachingPackage($('bib-plan').value,$('bib-unit').value);bibForm(x,safeName(x.kind==='unit'?x.plan.units[0].title:x.plan.moduleName)+'-docente.zip',teachingZIP(x))}catch(e){notify(e.message)}}
async function bibSend(){
 let p=bibPending;if(!p||bib.busy)return;
 let st=$('bibResult'),bt=$('bibSend'),f=new FormData();
 try{
  for(let [k,id] of Object.entries({title:'Title',family:'Family',cycle:'Cycle',authors:'Authors',license:'License',description:'Desc'})){let v=$('bibPub'+id).value.trim();if(!v)throw Error('Completa todos los metadatos.');f.set(k,v)}
  if(!$('bibRights').checked||!$('bibAck').checked)throw Error('Confirma derechos y acceso público.');
  f.set('rights','1');f.set('public_ack','1');f.set('mode','pending');f.set('file',p.blob,p.name);bib.busy=true;bt.disabled=true;st.textContent='Enviando…';
  let x=await bibJSON('publish',{}, {method:'POST',body:f});if(x.status!=='pending'||!Number.isSafeInteger(Number(x.id))||Number(x.id)<=0)throw Error('Respuesta no confirmada; consulta antes de reenviar.');
  bibPending=null;st.textContent='Aportación #'+x.id+' pendiente de moderación.';notify(st.textContent)
 }catch(e){st.textContent=e.message;bt.disabled=false}finally{bib.busy=false;if(!bibPending)bt.disabled=true}
}
function renderCommunity(){
 let s=bib,f=s.filters,d=s.busy?' disabled':'',input=(k,t)=>'<label>'+t+'<input id="bib-'+k+'" value="'+esc(f[k]||'')+'"></label>',local=DB.items.filter(q=>!q.caseId&&!q.dossierPlanId);
 return head('FP360 Biblioteca','Importa y comparte materiales sin registro ni token.','<a href="https://biblioteca.redfp360.net/" target="_blank" rel="noopener noreferrer">Abrir catálogo web ↗</a>')+
 '<div class="notice" role="status">'+esc(s.status)+'</div><div class="card"><h2>Importar desde Biblioteca</h2><div class="grid">'+input('q','Buscar')+input('module_code','Módulo')+input('ra','RA exacto')+input('ce','CE exacto')+'<label>Tipo<select id="bib-kind"><option value="">Todos</option>'+Object.entries(bibKinds).map(([k,v])=>'<option value="'+k+'" '+(f.kind===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Orden<select id="bib-sort"><option value="">Recientes</option><option value="downloads" '+(f.sort==='downloads'?'selected':'')+'>Más descargados</option></select></label></div><div class="row"><button class="primary" onclick="bibRead()"'+d+'>Conectar / buscar</button><button onclick="bibMany()"'+d+'>Importar selección</button><span id="bib-count">'+s.selected.size+' seleccionados</span></div><div class="tablewrap"><table><thead><tr><th></th><th>Recurso</th><th>Módulo y tipo</th><th>Descargas</th><th></th></tr></thead><tbody>'+s.rows.map((r,i)=>'<tr><td>'+(r.kind==='exercise'?'<input type="checkbox" aria-label="Seleccionar ejercicio" '+(s.selected.has(i)?'checked':'')+' onchange="bibToggle('+i+',this.checked)"'+d+'>':'')+'</td><td><b>'+esc(r.title)+'</b><br>'+esc(r.authors||'')+' · '+esc(r.license||'')+'</td><td>'+esc(r.module_code)+' · '+bibKinds[r.kind]+'</td><td>'+esc(String(r.downloads||0))+'</td><td><button onclick="bibOne('+i+')"'+d+'>Importar</button></td></tr>').join('')+'</tbody></table></div><div class="row"><button onclick="bibSearch('+Math.max(0,s.offset-50)+')"'+(!s.offset?' disabled':d)+'>Anterior</button><button onclick="bibSearch('+(s.offset+50)+')"'+(s.rows.length<50?' disabled':d)+'>Siguiente</button></div></div>'+
 '<div class="card"><h2>Compartir en Biblioteca</h2><details><summary>Seleccionar ejercicios autónomos ('+local.length+')</summary><div id="bib-local" style="max-height:300px;overflow:auto">'+local.map(q=>'<label style="display:block"><input type="checkbox" value="'+esc(q.id)+'"> '+esc(q.moduleCode+' · '+q.title)+'</label>').join('')+'</div><button onclick="bibPublishItems()"'+d+'>Preparar selección</button></details><button onclick="bibPublishInstrument()"'+d+'>Compartir instrumento activo</button><div class="grid"><label>Programación<select id="bib-plan" onchange="bibUnits()"><option value="">Selecciona programación</option>'+DB.plans.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.moduleCode+' · '+p.title)+'</option>').join('')+'</select></label><label>Alcance<select id="bib-unit"><option value="">Módulo completo</option></select></label></div><button onclick="bibPublishPlan()"'+d+'>Preparar unidad / módulo</button><p>Las aportaciones requieren confirmación de derechos y moderación. No se envían copias de seguridad.</p></div>'
}

