// Confidential teacher evaluation exports. All grading is taken from the existing evaluation engine.
const AUDIT_LIMIT=100*1024*1024;
const auditDate=t=>t==null?'No consta':new Date(t).toLocaleString('es-ES');
const auditGrade=g=>g==null?'Sin calificación':fmtGrade(g)+'/10';
const auditStatus=r=>r.conflict?'Provisional: revisar identidad o evidencias':!r.complete?'Provisional':r.passed?'Completa · superado':'Completa · no superado';
function auditScope(a,e=DB.evaluation){return e.scope==='unit'?'Unidad: '+(a.plan?.units.find(u=>u.id===e.unitId)?.title||e.unitId):e.scope==='period'?'Periodo: '+e.period:'Módulo completo'}
function auditJSON(x){return JSON.stringify(x,null,2)}
// Do not export the workspace or teacher settings. Unexpected credential fields in archived objects block export.
function auditNoSecrets(x){
 const stack=[x];while(stack.length){const v=stack.pop();if(!v||typeof v!=='object')continue;for(const [k,val] of Object.entries(v)){if(/^(api.?key|access.?token|refresh.?token|authorization|password|pinVerifier|encryptedApiKey|secret|credentials)$/i.test(k))throw Error('El archivo archivado contiene un campo reservado. No se exportará: '+k);if(val&&typeof val==='object')stack.push(val)}}
 return x
}
function auditPackage(p){const x=clone(p);delete x.pinVerifier;delete x.apiKey;delete x.settings;return auditNoSecrets(x)}
function auditCorrectionRows(r,v){
 const map=DB.corrections?.[r.reportId]||{},out=[];
 r.lists.forEach((list,j)=>list.forEach(id=>{const q=v.p.items.find(x=>x.id===id);if(q?.type!=='open_response')return;const h=map[j+':'+id];if(!Array.isArray(h))return;
 out.push({stage:j,activity:id,history:h.map(x=>{let grade=null;try{grade=rubricDecision(q,x.ratings)*10}catch{}return{ratings:clone(x.ratings??{}),note:String(x.note??''),grade,teacher:String(x.teacher??''),at:x.at,method:x.method,aiProvider:x.aiProvider,aiModel:x.aiModel}})})}));
 return out
}
function auditReport(r,role='Instrumento seleccionado'){
 const p=DB.instruments.find(x=>x.packageId===r.packageId);if(!p)throw Error('Instrumento archivado no encontrado.');
 const plan=p.planning&&planFor(p.planning.planId),arrival=deliveryArrival(r),admission=plan&&!p.special?deliveryReportState(plan,p.packageId,r.studentId,r):{accepted:true,state:p.special?'Recuperación / prueba final':'Sin política de entregas vinculada',arrival};
 let verified=null,error=null;
 try{verified=verifyReport(r)}catch(e){error=String(e.message||e)}
 return{role,p,r,verified,error,admission,arrival,corrections:verified?auditCorrectionRows(r,verified):[]};
}
function auditStudent(a,row){
 const e=DB.evaluation,ps=[...a.ps,...a.extras],ids=new Set(ps.map(p=>p.packageId));
 const reports=DB.reports.filter(r=>r.group===e.group&&r.studentId===row.id&&ids.has(r.packageId));
 const deliveries=a.plan?deliveryRows({...a,rows:[row]}).map(({x,s})=>({packageId:x.packageId,title:x.title,criteria:packageKeys(x),state:s.state,resolved:s.resolved,open:s.schedule.open,due:s.schedule.due,reportId:s.actual?.report?.reportId||null,receivedAt:s.actual?.arrival??null,alternativeReportId:s.alternative?.reportId||null,history:clone(deliveryHistory(a.plan,x.packageId,row.id)),scheduleHistory:clone(deliveryHistory(a.plan,x.packageId))})):a.ps.map(p=>({packageId:p.packageId,title:p.title,criteria:packageKeys(p),state:reports.some(r=>r.packageId===p.packageId)?'Informe registrado':'Sin informe registrado',resolved:row.reports.has(p.packageId),history:[],scheduleHistory:[]}));
 const sources=new Set([...deliveries.map(d=>d.alternativeReportId),...row.ces.flatMap(c=>(c.deliveryResolutions||[]).map(d=>d.sourceReport))].filter(Boolean));
 const records=reports.map(r=>auditReport(r));
 for(const id of sources){if(records.some(x=>x.r.reportId===id))continue;const r=DB.reports.find(x=>x.reportId===id&&x.group===e.group&&x.studentId===row.id),p=r&&DB.instruments.find(x=>x.packageId===r.packageId);if(r&&p&&a.plan&&p.planning?.planId===a.plan.id)records.push(auditReport(r,'Evidencia alternativa vinculada fuera del ámbito'))}
 const applicable=ps.filter(p=>!p.special?.studentId||p.special.studentId===row.id);
 const packages=[...new Map([...applicable,...records.map(x=>x.p)].map(p=>[p.packageId,p])).values()];
 const snapshot={format:'aulafp360-evaluation-audit',schemaVersion:'1.0',createdAt:new Date().toISOString(),teacher:SETTINGS.teacherName||'Docente',scope:auditScope(a,e),group:e.group,module:e.module,moduleName:a.plan?.moduleName||packages[0]?.moduleName||e.module,year:a.plan?.year||null,planId:a.plan?.id||null,planRevision:a.plan?.revision||null,curriculumVersion:a.catalog?.version||null,curriculumValid:a.catalogOK,planCoverageComplete:a.planOK,rules:{pass:e.pass,coverage:e.coverage,requireAllRA:e.requireAllRA,allowFailedCE:a.allowFailedCE,weights:clone(e.weights),ceWeights:clone(e.ceWeights),continuousMode:a.plan?.continuousMode||'average',unitWeightMode:a.plan?.unitWeightMode||'criteria',deliveryPolicy:a.plan?deliveryPolicy(a.plan):null},student:{id:row.id,name:row.name},result:{grade:row.grade,complete:row.complete,passed:row.passed,conflict:row.conflict,evidence:row.evidence,coverage:row.coverage,ces:clone(row.ces),ras:clone(row.ras),unitGrades:clone(row.unitGrades||[])},instruments:packages.map(p=>({packageId:p.packageId,title:p.title,kind:p.kind,criteria:packageKeys(p),weight:e.weights[p.packageId]||a.plan?.instrumentWeights[p.kind]||1,special:p.special?clone(p.special):null})),deliveries,records:records.map(x=>({reportId:x.r.reportId,packageId:x.p.packageId,role:x.role,verified:!!x.verified,error:x.error,admission:clone(x.admission),receivedAt:x.arrival,result:x.verified?clone(x.verified.result):null,rawResult:x.verified?clone(x.verified.rawResult):null,corrections:x.corrections}))};
 return{snapshot,records,packages};
}
// A4 PDF, locally generated; unsupported WinAnsi glyphs are represented visibly by their Unicode code point.
function auditPDF(title,blocks){
 const cp={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
 const clean=v=>Array.from(String(v??'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,'    ')).map(c=>c==='\n'||Object.hasOwn(cp,c)||c.codePointAt(0)>=32&&c.codePointAt(0)<=126||c.codePointAt(0)>=160&&c.codePointAt(0)<=255?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
 const hex=v=>Array.from(clean(v)).map(c=>(cp[c]??c.codePointAt(0)).toString(16).padStart(2,'0')).join('');
 const pages=[];let lines=[],y=754;
 function pushPage(){if(lines.length)pages.push(lines);lines=[];y=754}
 function wrap(v,size){
  const max=Math.floor(483/(size*0.94)),out=[];
  for(const para of clean(v).split('\n')){let line='';for(const w0 of para.split(/ +/)){let w=w0;while(w.length>max){if(line){out.push(line);line=''}out.push(w.slice(0,max));w=w.slice(max)}if(line&&line.length+w.length+1>max){out.push(line);line=''}line+=(line?' ':'')+w}out.push(line)}
  return out
 }
 function put(v,size,bold=false){for(const line of wrap(v,size)){if(y<65)pushPage();lines.push({line,y,size,bold});y-=size+4}}
 put(title,18,true);y-=12;
 for(const b of blocks){if(y<108)pushPage();if(b[0]){y-=8;put(b[0],12,true)}put(b[1]||'No consta',10);y-=5}
 pushPage();
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];
 pages.forEach((ls,i)=>{const id=objs.length+1;kids.push(id+' 0 R');let content='0.06 0.18 0.29 rg\nBT /F2 12 Tf 52 805 Td <'+hex('AulaFP360 STUDIO')+'> Tj ET\n0.0 0.48 0.49 RG 52 786 m 543 786 l S\n';
 for(const l of ls)content+='BT /'+(l.bold?'F2':'F1')+' '+l.size+' Tf 52 '+l.y+' Td <'+hex(l.line)+'> Tj ET\n';
 content+='0.0 0.48 0.49 RG 52 43 m 543 43 l S\nBT /F1 9 Tf 52 29 Td <'+hex('Confidencial · Uso docente · '+(i+1)+' / '+pages.length)+'> Tj ET\n';
 objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+content.length+' >>\nstream\n'+content+'endstream')});
 objs[1]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';let pdf='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const pos=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n';return new TextEncoder().encode(pdf)
}
function auditCriterionText(c){
 const details=[c.key+' · '+auditGrade(c.grade)+' · '+(c.complete?'Resuelto':'Provisional')+' · Peso '+c.weight,'Ordinaria: '+auditGrade(c.original)+' · Instrumentos contabilizados: '+c.present+'/'+c.expected];
 if(c.noEvidence)details.push('Incluye resolución por falta de entrega; no equivale a una evidencia real.');
 for(const d of c.deliveryResolutions||[])details.push((d.mode==='zero'?'Cero por no entrega':'Evidencia alternativa')+' · '+d.packageId+(d.sourceReport?' · Fuente '+d.sourceReport:''));
 for(const h of c.history||[])details.push('Recuperación: '+h.title+' · '+auditGrade(h.raw)+' → '+auditGrade(h.effective)+' · '+(h.accepted?'Aplicada':'No aplicada')+' · Informe '+h.reportId);
 if(c.equivalence)details.push('Equivalencia curricular: '+c.equivalence.from+' · '+c.equivalence.reason);
 if(c.cumulative)details.push('Evidencia acumulativa: '+c.cumulative.title);
 return details.join('\n')
}
function auditHistoryText(h){return (h||[]).map(x=>auditDate(x.at)+' · '+x.teacher+' · '+x.kind+(x.mode?' / '+x.mode:'')+(x.accept!==undefined?' / '+(x.accept?'Aceptada':'Rechazada'):'')+(x.justified!==undefined?' / '+(x.justified?'Justificada':'Retirada'):'')+(x.due!==undefined?' · Plazo '+auditDate(x.due):'')+' · '+(x.reason||'Sin motivo registrado')).join('\n')}
function auditSummaryBlocks(s){
 const r=s.result;return [
 ['Identificación',s.student.name+' · ID '+s.student.id+'\n'+s.module+' · '+s.moduleName+'\nGrupo: '+s.group+' · Curso: '+(s.year||'No consta')+'\n'+s.scope+'\nDocente: '+s.teacher+' · Generado: '+auditDate(s.createdAt)],
 ['Resultado vigente',auditGrade(r.grade)+' · '+auditStatus(r)+'\nCE con evidencia completa: '+fmtGrade(r.evidence)+' % · CE superados: '+fmtGrade(r.coverage)+' %\nNo constituye acta oficial. Las calificaciones provisionales no se deben tratar como definitivas.'],
 ['Reglas de evaluación','Nota mínima: '+s.rules.pass+' · CE mínimos superados: '+s.rules.coverage+' %\nTodos los RA exigidos al cierre del módulo: '+(s.rules.requireAllRA?'Sí':'No')+' · Compensación CE: '+(s.rules.allowFailedCE?'Sí':'No')+'\nPonderación de unidades: '+s.rules.unitWeightMode+' · Evaluación continua: '+s.rules.continuousMode+'\nCurrículo: '+(s.curriculumVersion||'No consta')+' · '+(s.curriculumValid?'Validado':'No validado')+' · Revisión programación: '+(s.planRevision??'No consta')+(s.planCoverageComplete===false?' · Cobertura de programación incompleta':'')],
 ['Instrumentos previstos',s.instruments.map(x=>x.title+' · '+x.packageId+' · '+(x.special?'Recuperación / final; no ponderación ordinaria':'Peso relativo '+x.weight)).join('\n')],
 ['Resultados de aprendizaje',r.ras.map(x=>x.ra+' · '+auditGrade(x.grade)+' · '+raStatus(x)+' · '+x.covered+'/'+x.total+' CE resueltos\nNo superados: '+(x.failed.join(', ')||'Ninguno')+'\nPendientes: '+(x.pending.join(', ')||'Ninguno')).join('\n\n')],
 ['Unidades didácticas',r.unitGrades.map(u=>u.title+' · '+auditGrade(u.grade)+' · Peso relativo '+fmtGrade(u.weight)+' · '+(u.complete?'Completa':'Provisional')).join('\n')||'Sin unidades vinculadas.'],
 ...r.ces.map(c=>['Criterio de evaluación',auditCriterionText(c)]),
 ...s.deliveries.map(d=>['Entrega · '+d.title,d.state+' · '+(d.resolved?'Resuelta':'Sin resolver')+'\nApertura: '+auditDate(d.open)+' · Límite: '+auditDate(d.due)+' · Recepción en Studio: '+auditDate(d.receivedAt)+(d.reportId?'\nInforme: '+d.reportId:'')+(d.alternativeReportId?'\nEvidencia alternativa: '+d.alternativeReportId:'')+'\n'+(auditHistoryText(d.history)||'Sin incidencias registradas')+(d.scheduleHistory?.length?'\nHistorial de plazos:\n'+auditHistoryText(d.scheduleHistory):'')])
 ]
}
function auditAnswer(q,answer){
 if(blank(answer))return 'Sin respuesta';
 if(CT.includes(q.type)){const ids=Array.isArray(answer)?answer:[answer];return ids.map(id=>q.data.options.find(o=>o.id===id)?.text||String(id)).join('\n')}
 if(q.type==='ordering'&&Array.isArray(answer))return answer.map((id,i)=>(i+1)+'. '+(q.data.items.find(o=>o.id===id)?.text||id)).join('\n');
 if(q.type==='matching'&&Array.isArray(answer))return answer.map((id,i)=>q.data.left[i]+' → '+(q.data.right.find(o=>o.id===id)?.text||id)).join('\n');
 if(q.type==='journal'&&Array.isArray(answer))return 'Cuenta | Debe | Haber\n'+answer.map(x=>Array.isArray(x)?x.join(' | '):String(x)).join('\n');
 if(Array.isArray(answer)&&q.data.fields)return answer.map((v,i)=>(q.data.fields[i]?.label||i+1)+': '+String(v??'')).join('\n');
 return typeof answer==='string'?answer:JSON.stringify(answer,null,2)
}
function auditInstrumentBlocks(x){
 const {r,p,verified:v}=x,blocks=[['Instrumento',p.title+' · '+p.packageId+'\n'+x.role+'\nAlumno: '+r.student+' · '+r.studentId+' · '+r.group+'\nDocente autor: '+(p.items.map(q=>q.author).filter(Boolean).filter((z,i,a)=>a.indexOf(z)===i).join(', ')||'No consta')+'\nInforme: '+r.reportId+'\nFinalización declarada: '+auditDate(r.completedAt)+' · Recepción en Studio: '+auditDate(x.arrival)+'\nAdmisión: '+x.admission.state]];
 if(!v){blocks.push(['Informe no verificado',x.error+' · No se presentan calificaciones como válidas. Consultar el archivo original.']);return blocks}
 blocks.push(['Resultado del instrumento',auditGrade(v.result.grade)+' · '+(v.result.pending?'Provisional: '+v.result.pending+' pendientes de rúbrica':'Corrección completa del instrumento')+'\nNota original: '+auditGrade(v.rawResult.grade)+'\n'+(x.admission.accepted?'Admitido según registro de entrega.':'No admitido en el cálculo ordinario.')+'\nCorrección por '+(p.grading==='criteria'?'CE ponderados':'actividades')+'; la nota del instrumento no es necesariamente la nota de la unidad.'],['Desglose curricular',v.result.rr.map(c=>c.key+' · '+auditGrade(c.grade)+' · Peso '+c.weight+' · '+(c.pending||0)+' pendientes').join('\n')]);
 if(r.supervision)blocks.push(['Supervisión declarada por el HTML', 'Eventos registrados: '+(r.supervision.events?.length||0)+' · Registro de supervisión incluido en el JSON original. No constituye prueba criptográfica de identidad ni ausencia de IA.']);
 const byId=new Map(p.items.map(q=>[q.id,q])),manual=correctionMap(r,p);
 r.lists.forEach((list,j)=>{const st=p.stages[j];if(!['assessment','exam'].includes(st.kind))return;list.forEach((id,i)=>{
 const q=byId.get(id),e=v.entries[j][id],key=j+':'+id,isOpen=q.type==='open_response',pending=isOpen&&!blank(e.answer)&&!Object.hasOwn(manual,key),score=pending?null:isOpen?(manual[key]??0):e.score;
 const history=x.corrections.find(c=>c.stage===j&&c.activity===id)?.history||[];
 let body=q.ra+' · '+q.ce+' · '+(q.author||'Autoría no registrada')+'\nEnunciado: '+q.prompt+'\nRespuesta final:\n'+auditAnswer(q,e.answer)+'\nIntentos: '+e.tries+' · Puntuación de actividad: '+(pending?'Pendiente de rúbrica':fmtGrade(score*10)+'/10')+(score!==null&&score<0?' (penalización)':'');
 if(e.officeName)body+='\nArchivo declarado: '+e.officeName+' · Huella: '+(e.officeHash||'No disponible')+' (no se incorpora un archivo original si no está en el informe).';
 if(e.history?.length>1)body+='\nIntentos registrados:\n'+e.history.map((a,k)=>(k+1)+'. '+auditAnswer(q,a)).join('\n');
 body+='\nSolución de referencia:\n'+editorialSolution(q)+'\nExplicación: '+(q.feedback||'No consta');
 if(isOpen){body+='\nHistorial de corrección:\n'+(history.map((h,k)=>'Revisión '+(k+1)+' · '+auditGrade(h.grade)+' · '+h.teacher+' · '+auditDate(h.at)+' · '+h.method+(h.aiProvider?' · '+h.aiProvider+' / '+h.aiModel:'')+'\n'+q.data.rubric.map(ind=>ind.label+': '+(h.ratings[ind.id]??'Sin nivel')+'/10 · '+(ind.levels.find(l=>l.points===h.ratings[ind.id])?.description||'Nivel inválido')).join('\n')+'\nJustificación: '+h.note).join('\n\n')||'Sin corrección docente registrada')}
 else body+='\nRegla automática: '+(st.kind==='exam'?'Penalización por error: '+st.penalty:'Factor de reintento: '+st.retryFactor)+' · Fracción de acierto '+fmtGrade(assessFraction(q,e.answer)*100)+' %.';
 blocks.push([st.label+' · Actividad '+(i+1)+' · '+q.title,body]);
 })});return blocks
}
function auditStudentPDF(d,detail=true){return auditPDF('Informe justificativo de evaluación',[...auditSummaryBlocks(d.snapshot),...(detail?d.records.flatMap(auditInstrumentBlocks):[])])}
function auditConsent(){return confirm('Documento confidencial: contiene datos personales, respuestas, notas y soluciones. Descarga y custodia únicamente en los sistemas autorizados del centro. ¿Continuar?')}
function auditExportStudent(id,detail=true){try{const a=activeEvaluation(),row=a.rows.find(x=>x.id===id);if(!row)throw Error('Alumno no disponible en el ámbito activo.');if(!auditConsent())return;const d=auditStudent(a,row);dl('informe-'+safeName(row.id)+'-'+safeName(DB.evaluation.module)+'.pdf',auditStudentPDF(d,detail),'application/pdf')}catch(e){notify(e.message)}}
function auditExportInstrument(i){try{const r=DB.reports[i];if(!r)throw Error('Informe no encontrado.');if(!auditConsent())return;const x=auditReport(r);dl('instrumento-'+safeName(r.reportId)+'.pdf',auditPDF('Informe justificativo del instrumento',auditInstrumentBlocks(x)),'application/pdf')}catch(e){notify(e.message)}}
function auditFiles(){let size=0;const files=Object.create(null),enc=new TextEncoder();return {files,add(name,data){if(Object.hasOwn(files,name))throw Error('Nombre de archivo duplicado: '+name);const n=data instanceof Uint8Array?data.byteLength:enc.encode(data).byteLength;size+=n;if(size>AUDIT_LIMIT||Object.keys(files).length>=5000)throw Error('El expediente supera 100 MiB o 5000 archivos. Exporta por alumno o por unidad.');files[name]=data}}}
function auditBuildZIP(a,rows){
 const b=auditFiles(),manifest={format:'aulafp360-evaluation-evidence',schemaVersion:'1.0',createdAt:new Date().toISOString(),scope:auditScope(a),module:DB.evaluation.module,group:DB.evaluation.group,teacher:SETTINGS.teacherName||'Docente',students:[],packages:[]},packages=new Map();
 b.add('LEEME.txt','EXPEDIENTE CONFIDENCIAL DE EVALUACIÓN\nUso docente restringido. No publicar ni compartir con el alumnado. Los JSON originales y las configuraciones contienen respuestas y soluciones. No contiene la configuración de API ni el espacio de trabajo completo. Los PDF son copias justificativas, no actas oficiales. Los informes antiguos pueden carecer de fecha de recepción. No se garantiza autenticidad criptográfica de los informes originales. Los caracteres fuera de WinAnsi se indican por código Unicode en PDF; el JSON conserva el original.');
 rows.forEach((row,index)=>{const d=auditStudent(a,row),dir='alumnos/'+String(index+1).padStart(4,'0')+'-'+safeName(row.id)+'/';b.add(dir+'informe.pdf',auditStudentPDF(d));b.add(dir+'evaluacion.json',auditJSON(auditNoSecrets(d.snapshot)));manifest.students.push({studentId:row.id,folder:dir,grade:row.grade,complete:row.complete});d.packages.forEach(p=>packages.set(p.packageId,p));
 d.records.forEach((x,i)=>{const prefix=dir+'evidencias/'+String(i+1).padStart(3,'0')+'-'+safeName(x.r.reportId);b.add(prefix+'-original.json',auditJSON(auditNoSecrets(x.r)));b.add(prefix+'-correcciones.json',auditJSON(auditNoSecrets(x.corrections)))})});
 let i=0;for(const p of packages.values()){const name='instrumentos/'+String(++i).padStart(4,'0')+'-'+safeName(p.packageId)+'.json';b.add(name,auditJSON(auditPackage(p)));manifest.packages.push({packageId:p.packageId,path:name})}
 b.add('indice.json',auditJSON(manifest));return b.files
}
function auditExportZIP(id=null){try{const a=activeEvaluation(),rows=id===null?a.rows:a.rows.filter(r=>r.id===id);if(!rows.length)throw Error('No hay alumnado en el ámbito elegido.');if(!auditConsent())return;const files=auditBuildZIP(a,rows);downloadBlob('expediente-'+safeName(DB.evaluation.module)+'-'+safeName(id??DB.evaluation.group)+'.zip',zip(files));notify('Expediente generado. Custodia confidencial.')}catch(e){notify(e.message)}}
function auditExportGroupPDF(){try{const a=activeEvaluation();if(!a.rows.length)throw Error('No hay alumnado.');if(!auditConsent())return;const blocks=[['Ámbito',auditScope(a)+' · '+DB.evaluation.module+' · '+DB.evaluation.group+'\nDocente: '+(SETTINGS.teacherName||'Docente')+' · '+auditDate(Date.now())+'\nResumen de evaluación, no acta oficial.']];for(const row of a.rows)blocks.push([row.name+' · '+row.id,auditGrade(row.grade)+' · '+auditStatus(row)+'\nCE con evidencia: '+fmtGrade(row.evidence)+' % · CE superados: '+fmtGrade(row.coverage)+' %\n'+row.ras.map(x=>x.ra+': '+auditGrade(x.grade)+' · '+raStatus(x)).join('\n')]);dl('resumen-grupo-'+safeName(DB.evaluation.module)+'-'+safeName(DB.evaluation.group)+'.pdf',auditPDF('Resumen justificativo del grupo',blocks),'application/pdf')}catch(e){notify(e.message)}}
function auditExportClosure(key,i){try{const a=activeEvaluation();if(!a.plan||deliveryClosureKey(a)!==key)throw Error('Ha cambiado el ámbito de evaluación.');const s=deliveryStore().closures[key]?.[i];if(!s)throw Error('Cierre no encontrado.');if(!auditConsent())return;const blocks=[['Instantánea histórica',s.module+' · '+s.group+' · '+s.year+'\nÁmbito: '+s.scope+' · Unidad '+(s.unitId||'—')+' · Periodo '+(s.period||'—')+'\nDocente: '+s.teacher+' · '+auditDate(s.createdAt)+' · Revisión '+s.planRevision+'\nEste PDF refleja la instantánea del cierre, no el estado actual. No incluye los originales históricos de respuestas.']];for(const r of s.results){blocks.push([r.student+' · '+r.studentId,auditGrade(r.grade)+' · '+auditStatus(r)]);for(const c of r.ces||[])blocks.push(['Criterio',auditCriterionText(c)]);for(const d of s.deliveries.filter(x=>x.studentId===r.studentId))blocks.push(['Entrega · '+d.packageId,d.state+' · '+auditDate(d.due)+'\n'+auditHistoryText(d.history)])}dl('cierre-historico-'+safeName(s.module)+'-'+(i+1)+'.pdf',auditPDF('Cierre histórico de evaluación',blocks),'application/pdf')}catch(e){notify(e.message)}}
