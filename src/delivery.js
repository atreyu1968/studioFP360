// Delivery tracking is teacher-only. Never changes the original student report.
const DELIVERY_DEFAULT={late:'review',zero:false,alternative:false};
function deliveryPolicy(p){return {...DELIVERY_DEFAULT,...(p?.deliveryPolicy||{})}}
function deliveryPolicyValid(p){if(p?.deliveryPolicy!==undefined&&(!p.deliveryPolicy||typeof p.deliveryPolicy!=='object'||Array.isArray(p.deliveryPolicy)))return false;const v=deliveryPolicy(p);return ['review','allow'].includes(v.late)&&typeof v.zero==='boolean'&&typeof v.alternative==='boolean'}
function deliveryStore(){const d=DB.delivery;if(!d||typeof d!=='object'||Array.isArray(d))DB.delivery={};for(const k of ['schedules','incidents','arrivals','closures'])if(!DB.delivery[k]||typeof DB.delivery[k]!=='object'||Array.isArray(DB.delivery[k]))DB.delivery[k]={};return DB.delivery}
const deliveryKey=(p,pkg,student=null)=>JSON.stringify([p.id,pkg,student]);
function deliveryHistory(p,pkg,student=null){const x=deliveryStore()[student===null?'schedules':'incidents'][deliveryKey(p,pkg,student)];return Array.isArray(x)?x:[]}
function deliveryLast(h,k){return [...h].reverse().find(x=>x?.kind===k)}
function deliveryRecord(p,pkg,student,kind,data){const d=deliveryStore(),key=deliveryKey(p,pkg,student),map=student===null?d.schedules:d.incidents,h=deliveryHistory(p,pkg,student);map[key]=[...h,{kind,...data,at:Date.now(),teacher:SETTINGS.teacherName||'Docente'}];persist()}
function deliverySchedule(p,pkg,student){const base=deliveryLast(deliveryHistory(p,pkg),'schedule')||{},ext=deliveryLast(deliveryHistory(p,pkg,student),'extension');return{open:Number.isFinite(base.open)?base.open:null,due:Number.isFinite(ext?.due)?Math.max(ext.due,Number.isFinite(base.due)?base.due:ext.due):Number.isFinite(base.due)?base.due:null}}
function deliveryArrival(r){const d=deliveryStore();return Object.hasOwn(d.arrivals,r.reportId)&&Number.isFinite(d.arrivals[r.reportId])?d.arrivals[r.reportId]:null}
function deliveryRegisterArrival(r){const d=deliveryStore();if(!Object.hasOwn(d.arrivals,r.reportId))d.arrivals[r.reportId]=Date.now()}
function deliveryReportState(p,pkg,student,r){
 const schedule=deliverySchedule(p,pkg,student),arrival=deliveryArrival(r),policy=deliveryPolicy(p),h=deliveryHistory(p,pkg,student);
 const late=schedule.due!==null&&arrival!==null&&arrival>schedule.due,early=schedule.open!==null&&arrival!==null&&arrival<schedule.open;
 if(!late&&!early)return {accepted:true,state:arrival===null?'Fecha de recepción no registrada':'Recibida',arrival};
 const decision=[...h].reverse().find(x=>x?.kind==='late'&&x.reportId===r.reportId);
 if(decision?.accept===true)return{accepted:true,state:'Entrega fuera de plazo autorizada',arrival};
 if(decision?.accept===false)return{accepted:false,state:'Entrega fuera de plazo rechazada',arrival};
 if(late&&!early&&policy.late==='allow')return{accepted:true,state:'Entrega tardía admitida por política',arrival};
 return{accepted:false,state:early?'Recibida antes de apertura · revisar':'Entrega tardía · revisar',arrival}
}
function deliveryReports(p,pkg,student){return DB.reports.filter(r=>r.packageId===pkg&&r.group===p.group&&r.studentId===student)}
function deliveryActual(p,pkg,student){
 const rs=deliveryReports(p,pkg,student);
 if(!rs.length)return null;
 if(rs.length!==1)return{accepted:false,invalid:true,state:'Entregas duplicadas · revisar'};
 const r=rs[0];try{return{...deliveryReportState(p,pkg,student,r),report:r,verified:verifyReport(r)}}catch{return{accepted:false,invalid:true,state:'Entrega inválida · revisar',report:r}}
}
function deliveryAlternative(p,pkg,student,decision){
 if(!deliveryPolicy(p).alternative||!decision?.sourcePackage||decision.sourcePackage===pkg.packageId)return null;
 const source=DB.instruments.find(x=>x.packageId===decision.sourcePackage&&x.planning?.planId===p.id&&x.moduleCode===p.moduleCode&&x.planning.group===p.group&&x.planning.year===p.year&&!x.special);
 if(!source)return null;
 const a=deliveryActual(p,source.packageId,student);
 if(!a?.accepted||a.report.reportId!==decision.sourceReport||a.verified.result.pending)return null;
 const roster=rosterFor(p.id).find(x=>x.id===student);if(roster&&norm(roster.name)!==norm(a.report.student))return null;
 const keys=packageKeys(pkg),rr=keys.map(k=>a.verified.result.rr.find(c=>c.key===k));
 if(rr.some(c=>!c||c.grade===null||c.pending))return null;
 return{rr:clone(rr),source:source.title,reportId:a.report.reportId};
}
function deliveryState(p,pkg,student,now=Date.now()){
 const h=deliveryHistory(p,pkg.packageId,student),schedule=deliverySchedule(p,pkg.packageId,student),a=deliveryActual(p,pkg.packageId,student);
 if(a?.accepted)return{state:a.verified.result.pending?'Pendiente de corrección':a.state,actual:a,schedule,resolved:!a.verified.result.pending};
 if(a?.invalid)return{state:a.state,actual:a,schedule,resolved:false};
 if(a&&a.state!=='Entrega fuera de plazo rechazada')return{state:a.state,actual:a,schedule,resolved:false};
 const d=deliveryLast(h,'resolution'),absence=deliveryLast(h,'absence');
 if(d?.mode==='alternative'){
   const alt=deliveryAlternative(p,pkg,student,d);
   if(alt)return{state:'Evidencia alternativa validada',alternative:alt,decision:d,actual:a,schedule,resolved:true};
 }
 if(d?.mode==='zero'&&deliveryPolicy(p).zero&&schedule.due!==null&&d.at>schedule.due&&now>schedule.due&&!absence?.justified)
   return{state:'No entrega · cero acordado',zero:true,decision:d,actual:a,schedule,resolved:true};
 if(absence?.justified)return{state:'Ausencia justificada',actual:a,schedule,resolved:false};
 return{state:a?.state||(schedule.open!==null&&now<schedule.open?'No abierto':schedule.due===null?'Sin plazo establecido':now>schedule.due?'No entregado':'Pendiente de entrega'),actual:a,schedule,resolved:false};
}
function deliveryCriterion(p,pkg,student,key){
 if(!p||!pkg.planning||pkg.special||pkg.planning.planId!==p.id)return null;
 const s=deliveryState(p,pkg,student);
 if(s.zero)return{key,grade:0,pending:0,deliveryResolution:'zero'};
 if(s.alternative){const c=s.alternative.rr.find(x=>x.key===key);return c?{...c,deliveryResolution:'alternative',sourceReport:s.alternative.reportId}:null}
 return null;
}
function deliveryPolicyModal(id){const p=planFor(id);if(!p)return;const v=deliveryPolicy(p);modal('Política de entregas · '+p.group,'<p>Estas reglas se aplican exclusivamente a instrumentos ordinarios vinculados a esta programación. No hay ceros automáticos.</p><label>Entregas fuera de plazo<select id="deliveryLate"><option value="review" '+(v.late==='review'?'selected':'')+'>Revisión docente individual</option><option value="allow" '+(v.late==='allow'?'selected':'')+'>Admitir entregas tardías</option></select></label><label class="pick"><input type="checkbox" id="deliveryZero" '+(v.zero?'checked':'')+'>Permitir asignar cero por falta de entrega, conforme a la programación y tras decisión justificada</label><label class="pick"><input type="checkbox" id="deliveryAlt" '+(v.alternative?'checked':'')+'>Permitir evidencias alternativas verificadas que cubran todos los CE del instrumento</label><button class="primary" onclick="deliveryPolicySave('+js(id)+')">Guardar política</button>')}
function deliveryPolicySave(id){try{const p=clone(planFor(id));p.deliveryPolicy={late:$('deliveryLate').value,zero:$('deliveryZero').checked,alternative:$('deliveryAlt').checked};planSave(p);$('modal').close();notify('Política de entregas guardada.')}catch(e){notify(e.message)}}
function deliveryDate(t){return Number.isFinite(t)?new Date(t).toLocaleString('es-ES'):'Sin establecer'}
function deliveryInput(t){if(!Number.isFinite(t))return '';const d=new Date(t);return new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function deliveryRead(id){const v=$(id).value;if(!v)return null;const t=new Date(v).getTime();if(!Number.isFinite(t))throw Error('Fecha no válida.');return t}
function deliveryContext(pkg,student=null){
 const a=activeEvaluation(),p=a.plan,x=a.ps.find(x=>x.packageId===pkg),st=student===null?null:a.rows.find(r=>r.id===student);
 if(!p||!x||student!==null&&!st)throw Error('Selecciona el grupo, instrumento y alumno en la evaluación activa.');
 return{a,p,x,st}
}
function deliveryScheduleModal(pkg){try{const {p,x}=deliveryContext(pkg),h=deliveryHistory(p,pkg),v=deliveryLast(h,'schedule')||{};modal('Plazo · '+x.title,'<p>Horas locales de este equipo. La fecha de recepción se registra al importar el informe; no se presume la fecha de envío al centro.</p><label>Apertura<input type="datetime-local" id="deliveryOpen" value="'+esc(deliveryInput(v.open))+'"></label><label>Fecha límite<input type="datetime-local" id="deliveryDue" value="'+esc(deliveryInput(v.due))+'"></label><label>Motivo del establecimiento o cambio<textarea id="deliveryReason" maxlength="2000"></textarea></label><button class="primary" onclick="deliveryScheduleSave('+js(pkg)+')">Guardar plazo</button>')}catch(e){notify(e.message)}}
function deliveryReason(){const s=$('deliveryReason').value.trim();if(!s||s.length>2000)throw Error('Indica un motivo breve y documentado, sin datos sensibles.');return s}
function deliveryScheduleSave(pkg){try{const {p}=deliveryContext(pkg),open=deliveryRead('deliveryOpen'),due=deliveryRead('deliveryDue'),reason=deliveryReason();if(open!==null&&due!==null&&open>due)throw Error('La apertura no puede ser posterior al cierre.');deliveryRecord(p,pkg,null,'schedule',{open,due,reason});$('modal').close();render()}catch(e){notify(e.message)}}
function deliveryAltChoices(p,x,student){return DB.instruments.filter(z=>z.packageId!==x.packageId&&!z.special&&z.planning?.planId===p.id&&z.planning.group===p.group&&z.planning.year===p.year&&z.moduleCode===p.moduleCode).flatMap(z=>{const a=deliveryActual(p,z.packageId,student);if(!a?.accepted)return[];const d={sourcePackage:z.packageId,sourceReport:a.report.reportId};return deliveryAlternative(p,x,student,d)?[{...d,title:z.title}]:[]})}
function deliveryIncidentModal(pkg,student){try{
 const {p,x,st}=deliveryContext(pkg,student),s=deliveryState(p,x,student),h=deliveryHistory(p,pkg,student),pol=deliveryPolicy(p),choices=deliveryAltChoices(p,x,student);
 modal('Entrega · '+st.name,'<p><b>'+esc(x.title)+'</b> · '+esc(s.state)+'</p><p>Fecha límite: '+esc(deliveryDate(s.schedule.due))+' · CE: '+esc(packageKeys(x).join(', '))+'</p>'+
 '<label>Motivo / referencia documental (sin datos médicos ni sensibles)<textarea id="deliveryReason" maxlength="2000"></textarea></label><div class="grid"><label>Ampliación individual<input id="deliveryExtension" type="datetime-local" value="'+esc(deliveryInput(deliveryLast(h,'extension')?.due))+'"></label><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'extension\')">Guardar ampliación / retirar si vacía</button></div>'+
 '<div class="row"><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'absence\')">Justificar ausencia</button><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'clearAbsence\')">Retirar justificación</button></div>'+
 (s.actual?.report&&!s.actual.invalid&&s.actual.arrival!==null&&(s.schedule.due!==null&&s.actual.arrival>s.schedule.due||s.schedule.open!==null&&s.actual.arrival<s.schedule.open)?'<div class="row"><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'acceptLate\')">Autorizar recepción</button><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'rejectLate\')">Rechazar recepción</button></div>':'')+
 '<div class="row"><button '+(pol.zero&&!s.actual?.accepted&&!s.actual?.invalid&&(!s.actual||s.actual.state==='Entrega fuera de plazo rechazada')&&s.schedule.due!==null&&Date.now()>s.schedule.due&&!deliveryLast(h,'absence')?.justified?'':'disabled')+' onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'zero\')">Asignar cero por no entrega</button><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'reopen\')">Reabrir resolución</button><button onclick="specialModal('+js(student)+')">Recuperar CE pendientes</button></div>'+
 (pol.alternative&&choices.length?'<label>Evidencia alternativa verificada<select id="deliveryAltSource">'+choices.map(z=>'<option value="'+esc(z.sourcePackage)+'">'+esc(z.title)+'</option>').join('')+'</select></label><button onclick="deliveryIncidentSave('+js(pkg)+','+js(student)+',\'alternative\')">Validar evidencia alternativa</button>':'')+
 '<h3>Historial de incidencias</h3>'+h.map(z=>'<div class="step"><b>'+esc(z.kind)+' · '+esc(deliveryDate(z.at))+'</b><p>'+esc(z.teacher)+' · '+esc(z.reason)+(z.due!==undefined?' · '+esc(deliveryDate(z.due)):'')+(z.mode?' · '+esc(z.mode):'')+'</p></div>').join(''));
 }catch(e){notify(e.message)}}
function deliveryIncidentSave(pkg,student,action){try{
 const {p,x}=deliveryContext(pkg,student),s=deliveryState(p,x,student),h=deliveryHistory(p,pkg,student),pol=deliveryPolicy(p),reason=deliveryReason();
 let kind,data={reason};
 if(action==='extension'){kind='extension';data.due=deliveryRead('deliveryExtension');const base=deliverySchedule(p,pkg,null);if(data.due!==null&&(base.open!==null&&data.due<base.open||base.due!==null&&data.due<base.due))throw Error('La ampliación no puede acortar el plazo general.')}
 else if(action==='absence'||action==='clearAbsence'){kind='absence';data.justified=action==='absence'}
 else if(action==='acceptLate'||action==='rejectLate'){if(!s.actual?.report||s.actual.invalid||s.actual.arrival===null||!(s.schedule.due!==null&&s.actual.arrival>s.schedule.due||s.schedule.open!==null&&s.actual.arrival<s.schedule.open))throw Error('No hay recepción fuera de plazo que resolver.');kind='late';data.reportId=s.actual.report.reportId;data.accept=action==='acceptLate'}
 else if(action==='zero'){if(!pol.zero||s.actual?.accepted||s.actual?.invalid||s.actual&&s.actual.state!=='Entrega fuera de plazo rechazada'||s.schedule.due===null||Date.now()<=s.schedule.due||deliveryLast(h,'absence')?.justified)throw Error('No procede asignar cero.');if(!confirm('Se incorporará un cero a los CE de este instrumento, como decisión por falta de entrega, no como evidencia de aprendizaje. ¿Confirmar?'))return;kind='resolution';data.mode='zero'}
 else if(action==='alternative'){if(s.actual?.accepted||s.actual?.invalid||s.actual&&s.actual.state!=='Entrega fuera de plazo rechazada')throw Error('Resuelve primero la entrega existente.');const z=deliveryAltChoices(p,x,student).find(v=>v.sourcePackage===$('deliveryAltSource').value);if(!z)throw Error('No hay fuente verificable que cubra todos los CE.');kind='resolution';data={...data,...z,mode:'alternative'}}
 else if(action==='reopen'){kind='resolution';data.mode='pending'}
 else throw Error('Acción no válida.');
 deliveryRecord(p,pkg,student,kind,data);$('modal').close();render();notify('Incidencia registrada.');
 }catch(e){notify(e.message)}}
let deliveryFilter='pending',deliveryPage=0;
function deliveryRows(a){if(!a.plan)return[];return a.rows.flatMap(st=>a.ps.map(x=>{let s=deliveryState(a.plan,x,st.id);if(!s.resolved&&(!s.actual||s.actual.state==='Entrega fuera de plazo rechazada')&&!s.actual?.invalid){const keys=packageKeys(x),covered=keys.length>0&&keys.every(k=>{const c=st.ces.find(z=>z.key===k);return c?.complete&&(c.history?.some(h=>h.accepted)||c.equivalence||c.cumulative&&c.cumulative.unitId!==x.planning?.unitId)});if(covered)s={...s,state:'CE resueltos mediante recuperación o evidencia posterior',resolved:true}}return{st,x,s}}))}
function deliveryFilterSet(v){deliveryFilter=v;deliveryPage=0;render()}
function deliveryPageSet(n){deliveryPage=Math.max(0,n);render()}
function renderDelivery(a){
 if(!a.plan)return '<div class="card"><h2>Control de entregas</h2><p>Selecciona una programación y registra su alumnado para detectar también a quienes no han presentado ningún informe.</p></div>';
 const all=deliveryRows(a),rows=all.filter(v=>deliveryFilter==='all'||(deliveryFilter==='resolved'?v.s.resolved:!v.s.resolved)),count=Math.ceil(rows.length/80)||1,page=Math.min(deliveryPage,count-1);
 return '<div class="card"><div class="row spread"><h2>Control de entregas</h2><button onclick="deliveryPolicyModal('+js(a.plan.id)+')">Política de entregas</button></div><p>'+all.length+' entregas previstas · '+all.filter(v=>!v.s.resolved).length+' pendientes de resolver · '+rosterFor(a.plan.id).length+' alumnos en lista</p>'+
 (!rosterFor(a.plan.id).length?'<div class="notice bad">Sin lista de alumnado: no se pueden detectar alumnos sin ninguna entrega.</div>':'')+
 '<div class="row"><button onclick="editRoster('+js(a.plan.id)+')">Alumnado</button><button onclick="deliveryExport()">Exportar registro JSON</button><button onclick="deliveryClose()">Registrar cierre de evaluación</button><button onclick="deliveryClosureList()">Historial de cierres</button></div><h3>Calendario de instrumentos seleccionados</h3>'+
 a.ps.map(x=>'<div class="fileline"><span class="flex1">'+esc(x.title)+' · '+esc(deliveryDate(deliverySchedule(a.plan,x.packageId,null).due))+'</span><button onclick="deliveryScheduleModal('+js(x.packageId)+')">Configurar plazo</button></div>').join('')+
 '<label>Estado<select onchange="deliveryFilterSet(this.value)"><option value="pending" '+(deliveryFilter==='pending'?'selected':'')+'>Pendientes</option><option value="resolved" '+(deliveryFilter==='resolved'?'selected':'')+'>Resueltas</option><option value="all" '+(deliveryFilter==='all'?'selected':'')+'>Todas</option></select></label>'+
 '<div class="tablewrap"><table><thead><tr><th>Alumno</th><th>Instrumento / CE</th><th>Plazo individual</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>'+rows.slice(page*80,page*80+80).map(({st,x,s})=>'<tr><td>'+esc(st.name)+'</td><td>'+esc(x.title)+'<br><small>'+esc(packageKeys(x).join(', '))+'</small></td><td>'+esc(deliveryDate(s.schedule.due))+'</td><td>'+esc(s.state)+'</td><td><button onclick="deliveryIncidentModal('+js(x.packageId)+','+js(st.id)+')">Gestionar</button></td></tr>').join('')+'</tbody></table></div>'+
 '<div class="row"><button '+(!page?'disabled':'')+' onclick="deliveryPageSet('+ (page-1)+')">Anterior</button><span>Página '+(page+1)+' de '+count+'</span><button '+(page+1>=count?'disabled':'')+' onclick="deliveryPageSet('+(page+1)+')">Siguiente</button></div><p class="muted">La calificación puede estar resuelta por recuperación aunque la entrega ordinaria siga ausente. El registro no modifica la evidencia original ni constituye un acta oficial.</p></div>';
}
function deliverySnapshot(a){const e=DB.evaluation,p=a.plan;return{format:'aulafp360-delivery-register',schemaVersion:'1.0',createdAt:new Date().toISOString(),teacher:SETTINGS.teacherName||'Docente',planId:p.id,planRevision:p.revision,group:p.group,year:p.year,module:p.moduleCode,scope:e.scope,period:e.period,unitId:e.unitId,policy:deliveryPolicy(p),rules:{pass:e.pass,coverage:e.coverage,requireAllRA:e.requireAllRA,allowFailedCE:a.allowFailedCE,weights:clone(e.weights),ceWeights:clone(e.ceWeights),expected:e.expected,selected:clone(e.selected),continuousMode:p.continuousMode||'average',unitWeightMode:p.unitWeightMode||'criteria'},instruments:a.ps.map(x=>({packageId:x.packageId,title:x.title,history:clone(deliveryHistory(p,x.packageId))})),deliveries:deliveryRows(a).map(({st,x,s})=>({studentId:st.id,student:st.name,packageId:x.packageId,state:s.state,resolved:s.resolved,open:s.schedule.open,due:s.schedule.due,reportId:s.actual?.report?.reportId||null,receivedAt:s.actual?.arrival??null,alternativeReportId:s.alternative?.reportId||null,history:clone(deliveryHistory(p,x.packageId,st.id))})),results:a.rows.map(r=>({studentId:r.id,student:r.name,grade:r.grade,complete:r.complete,passed:r.passed,ces:clone(r.ces),ras:clone(r.ras),unitGrades:clone(r.unitGrades)}))}}
function deliveryExport(){try{const a=activeEvaluation();if(!a.plan)throw Error('Selecciona programación.');if(!confirm('El registro contiene datos personales del alumnado y calificaciones. Guárdalo de forma segura. ¿Exportar?'))return;dl('registro-entregas-'+safeName(a.plan.moduleCode)+'-'+safeName(a.plan.group)+'.json',JSON.stringify(deliverySnapshot(a),null,2))}catch(e){notify(e.message)}}
function deliveryClose(){try{
 const a=activeEvaluation(),p=a.plan;if(!p||!rosterFor(p.id).length||!a.ps.length||!a.rows.length)throw Error('Registra alumnado y selecciona instrumentos.');
 if(a.rows.some(r=>!r.complete||r.conflict)||deliveryRows(a).some(v=>!v.s.resolved))throw Error('Hay evaluaciones provisionales o entregas sin resolver. Resuelve los CE y las incidencias antes de cerrar.');
 const selected=new Set([...a.ps,...a.extras].map(x=>x.packageId));
 if(DB.reports.some(r=>selected.has(r.packageId)&&r.group===p.group&&(()=>{try{verifyReport(r);return false}catch{return true}})()))throw Error('Hay informes inválidos.');
 if(!confirm('Se guardará una instantánea histórica del cálculo y de las incidencias, incluso entregas ausentes resueltas mediante recuperación. No bloquea cambios posteriores ni sustituye el acta oficial. ¿Registrar cierre?'))return;
 const snap=deliverySnapshot(a),d=deliveryStore(),key=JSON.stringify([p.id,snap.scope,snap.scope==='unit'?snap.unitId:snap.scope==='period'?snap.period:'']);
 const prior=Array.isArray(d.closures[key])?d.closures[key]:[];d.closures[key]=[...prior,snap];persist();dl('cierre-evaluacion-'+safeName(p.moduleCode)+'-'+safeName(p.group)+'.json',JSON.stringify(snap,null,2));notify('Instantánea de cierre registrada y exportada.');
 }catch(e){notify(e.message)}}

function deliveryClosureKey(a){const e=DB.evaluation;return JSON.stringify([a.plan.id,e.scope,e.scope==='unit'?e.unitId:e.scope==='period'?e.period:''])}
function deliveryClosureList(){try{const a=activeEvaluation();if(!a.plan)throw Error('Selecciona programación.');const key=deliveryClosureKey(a),h=deliveryStore().closures[key]||[];modal('Historial de cierres · '+a.plan.group,'<p>Instantáneas históricas del ámbito activo. Los cambios posteriores no modifican las instantáneas anteriores.</p>'+h.map((x,i)=>'<div class="fileline"><span class="flex1">'+esc(x.createdAt)+' · '+esc(x.teacher)+' · '+x.results.length+' alumnos · Rev. '+x.planRevision+'</span><button onclick="deliveryClosureDownload('+js(key)+','+i+')">Exportar JSON</button><button onclick="auditExportClosure('+js(key)+','+i+')">PDF histórico</button></div>').join('')+(h.length?'':'<p>No hay cierres registrados para este ámbito.</p>'))}catch(e){notify(e.message)}}
function deliveryClosureDownload(key,i){try{const a=activeEvaluation();if(!a.plan||deliveryClosureKey(a)!==key)throw Error('Ha cambiado el ámbito de evaluación.');const x=deliveryStore().closures[key]?.[i];if(!x)throw Error('Cierre no encontrado.');if(!confirm('El cierre contiene datos personales. ¿Exportar?'))return;dl('cierre-evaluacion-'+safeName(x.module)+'-'+safeName(x.group)+'-'+(i+1)+'.json',JSON.stringify(x,null,2))}catch(e){notify(e.message)}}
