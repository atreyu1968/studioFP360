// Catalogue is read-only and embedded in Studio at build time. It is not stored in pupil reports.
const ADG_RAW=__CATALOGUE_JSON__;
const ADG_REV='CoordinaFP · revisión curricular 31/10/2026';
const ADG_COMMIT='0832b81f831cf831ceea1683b9c156565c315be4';
function catalogueEntries(raw){
  const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const signature=m=>JSON.stringify(m.outcomes.map(o=>[o.code,o.description,o.criteria.map(c=>[c.code,c.description])]));
  const modules=raw.modules||[],variants=new Map();
  for(const m of modules){if(!m.code)continue;if(!variants.has(m.code))variants.set(m.code,new Set());variants.get(m.code).add(signature(m))}
  return modules.map(m=>{
    const cycle=slug(m.cycle),id=cycle+'--'+(m.code||slug(m.name));
    const moduleCode=m.code?(variants.get(m.code).size>1?m.code+'-'+cycle:m.code):'FPA-'+cycle.replace(/^fpa-/,'').slice(0,40)+'-'+slug(m.name).slice(0,30);
    return {id,moduleCode,officialCode:m.code||'',moduleName:m.name,cycle:m.cycle,level:m.level,sourceNotes:m.sourceNotes||'',outcomes:m.outcomes.map(o=>({...o,criteria:o.criteria.map(c=>({...c,ce:/^\d+\.[a-z]+$/i.test(c.code)?'CE'+c.code:c.code}))}))};
  });
}
const ADG=catalogueEntries(ADG_RAW);
function catalogueById(id){return ADG.find(m=>m.id===id)}
function catalogueCriteria(m){return m.outcomes.flatMap(o=>o.criteria.map(c=>({ra:o.code,ce:c.ce,literalCode:c.literalCode||c.code,description:c.description,raDescription:o.description,sources:[...o.sources]})))}
function catalogueSnapshot(m){let criteria=catalogueCriteria(m);return {moduleCode:m.moduleCode,officialCode:m.officialCode,moduleName:m.moduleName,cycle:m.cycle,catalogId:m.id,source:[...new Set(criteria.flatMap(c=>c.sources))].join('\n'),version:ADG_REV+' · '+ADG_COMMIT.slice(0,12),confirmed:true,demo:false,criteria};}
function catalogueOptions(id=''){return '<option value="">Selecciona módulo y ciclo…</option>'+[...new Set(ADG.map(m=>m.cycle))].map(cycle=>`<optgroup label="${esc(cycle)}">${ADG.filter(m=>m.cycle===cycle).map(m=>`<option value="${esc(m.id)}" ${m.id===id?'selected':''}>${esc((m.officialCode||'Sin código oficial')+' · '+m.moduleName)}</option>`).join('')}</optgroup>`).join('')}
function catalogueText(c){return c?`${c.ra} · ${c.raDescription||''}\n${c.ce} (referencia literal ${c.literalCode||c.ce}) · ${c.description}\nFuente: ${(c.sources||[]).join('\n')}`:''}
// Recommendations are deterministic, derived from the exact criterion and professional context;
// no AI can silently invent or approve a curricular mapping. A knowledge test is not a substitute for performance.
function recommendedTypes(m,c){
  if(!m||!c)return [];
  const n=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const t=n(c.description),r=n(c.raDescription),name=n(m.moduleName);
  let out=[],add=(...xs)=>{for(const x of xs)if(Object.hasOwn(TYPES,x)&&!out.includes(x))out.push(x)};
  const conceptual=/\b(identific|reconoc|diferenci|distingu|describ|defin|clasific|enumer|relacion|interpret|analiz|valor|compar)/.test(t);
  const execution=/\b(realiz|elabor|confeccion|cumpliment|registr|contabiliz|calcul|determin|aplic|utiliz|resuel|gestion|prepar|comprob|verific|obten|seleccion|proces|organiz|diseñ|redact)/.test(t);
  const topic=t+' '+r;
  if(/asient|partida doble|contabiliz|libro diario|cargo y abono|registro contable/.test(topic))add('journal','ledger','trial_balance','error_detection');
  if(/balance de comprobacion|saldos|libro mayor/.test(topic))add('ledger','trial_balance','journal');
  if(/cuentas anuales|balance de situacion|perdidas y ganancias|cierre contable|resultado contable/.test(topic))add('annual_accounts','trial_balance','journal','spreadsheet');
  if(/tesoreria|cobros y pagos|liquidez|extracto bancario|conciliacion|movimientos bancarios/.test(topic))add('treasury','reconciliation','cash_flow','spreadsheet','numeric_sequence');
  if(/viabilidad|rentabilidad|inversion|financiacion|prestamo|amortizacion|interes compuesto|operacion financiera|coste financiero/.test(topic))add('finance','viability','cash_flow','numeric','spreadsheet','xlsx_submission');
  if(/almacen|existencias|inventario|stock|aprovisionamiento|pedido|mercaderias/.test(topic))add('inventory','stock_valuation','document_form','spreadsheet','numeric_sequence');
  if(/impuesto|tribut|fiscal|igic|iva|retencion|liquidacion/.test(topic))add('tax_return','document_form','numeric_sequence','spreadsheet');
  if(/nomina|salario|devengo|retribucion|recibo de salarios|deduccion/.test(topic))add('payroll','social_security','spreadsheet','document_form');
  if(/seguridad social|cotizaci|afiliaci|alta y baja/.test(topic))add('social_security','document_form','payroll','fields');
  if(/contrat|expediente|factur|albaran|presupuest|solicitud|formulario|documentacion|documento|correspondencia|archivo/.test(topic))add('document_form','document_register','document_choice','fields','ordering');
  if(/hoja de calculo|excel|formula|tabla|grafico|funciones.*calculo/.test(topic))add('xlsx_submission','spreadsheet','numeric_sequence','fields');
  if(/tratamiento de texto|procesador de texto|redaccion|redact|documento escrito|autoedicion|maquet/.test(topic))add('docx_submission','document_form','fields','error_detection');
  if(/cliente|reclamacion|atencion|comercial|venta|comunicacion/.test(topic))add('crm','document_form','matrix','ordering','error_detection');
  if(/presupuesto|desviacion|costes/.test(topic))add('budget','viability','spreadsheet','numeric');
  if(/calculo|calcul|porcentaje|magnitud|importe|cuantia|tipo de interes/.test(topic))add('numeric','numeric_sequence','spreadsheet');
  if(/procedimiento|proceso|fase|secuencia|protocolo|organiza|planific/.test(topic))add('ordering','matrix','fields','error_detection');
  if(conceptual)add('classification','matching','multi','single','matrix','error_detection');
  if(execution)add('fields','matrix','ordering','error_detection');
  if(!out.length)add('fields','matrix','classification','matching','error_detection');
  // When the criterion is narrowly conceptual, do not offer unrelated professional simulators.
  if(conceptual&&!execution){const abstract=['classification','matching','multi','single','matrix','error_detection','document_choice','ordering','fields'];out=out.filter(x=>abstract.includes(x));if(!out.length)add('classification','matching','single')}
  return ['aed',...out.slice(0,10),...(conceptual||/justific|argument|razon|explic|evalu|contrast|interpret|analiz|valor|comunic|redact|propon|fundament/.test(t)||!execution?['open_response']:[])];
}
function catalogueCriterion(id,ra,ce){let m=catalogueById(id);return m?catalogueCriteria(m).find(c=>c.ra===ra&&c.ce===ce):null}
function catalogueSelection(o,mode){let m=catalogueById(o.catalogId),criteria=m?catalogueCriteria(m):[],ras=[...new Set(criteria.map(c=>c.ra))],cs=criteria.filter(c=>c.ra===o.ra),c=cs.find(c=>c.ce===o.ce),types=c?recommendedTypes(m,c):[],fn=mode==='ai'?'aiCatalogueSet':'editorCatalogueSet';return `<div class="card" style="border-left:4px solid #007c83"><h3>Currículo precargado</h3><div class="grid"><label>Módulo y ciclo<select onchange="${fn}('catalogId',this.value)">${catalogueOptions(o.catalogId)}</select></label><label>Resultado / competencia específica<select onchange="${fn}('ra',this.value)"><option value="">Selecciona…</option>${ras.map(ra=>`<option value="${esc(ra)}" ${o.ra===ra?'selected':''}>${esc(ra+' · '+criteria.find(c=>c.ra===ra).raDescription)}</option>`).join('')}</select></label><label>Criterio<select onchange="${fn}('ce',this.value)"><option value="">Selecciona…</option>${cs.map(c=>`<option value="${esc(c.ce)}" ${o.ce===c.ce?'selected':''}>${esc(c.ce+' · '+c.description)}</option>`).join('')}</select></label><label>Tipo de actividad recomendado<select onchange="${fn}('type',this.value)" ${c?'':'disabled'}><option value="">Selecciona…</option>${types.map(k=>`<option value="${k}" ${o.type===k?'selected':''}>${esc(TYPES[k])}</option>`).join('')}</select></label></div><label>Texto curricular y fuente verificada (obligatorio)<textarea readonly rows="7">${esc(catalogueText(c))}</textarea></label><label class="pick"><input type="checkbox" ${o.curriculumConfirmed?'checked':''} ${c?'':'disabled'} onchange="${fn}('confirmed',this.checked)"> He validado que el criterio, la fuente y el tipo de actividad son adecuados para mi programación.</label>${m?.sourceNotes?`<p class="muted">${esc(m.sourceNotes)}</p>`:''}<p class="muted">Recomendación automática por criterio: confirma su idoneidad. Algunos desempeños prácticos requieren evidencias complementarias que el motor no puede observar.</p></div>`}
function catalogueSelect(o,k,v,editorMode=false){if(k==='confirmed'){o.curriculumConfirmed=v;return}if(k==='catalogId'){let m=catalogueById(v);o.catalogId=v;o.moduleCode=m?.moduleCode||'';o.moduleName=m?.moduleName||'';o.ra='';o.ce='';o.type='';}else if(k==='ra'){o.ra=v;o.ce='';o.type=''}else if(k==='ce'){o.ce=v;o.type=''}else if(k==='type'){o.type=v;if(editorMode)o.data=blankData(v)}o.curriculumConfirmed=false;let c=catalogueCriterion(o.catalogId,o.ra,o.ce);o.curriculum=catalogueText(c);if(c&&k!=='type'){o.type=recommendedTypes(catalogueById(o.catalogId),c)[0]||'';if(editorMode&&o.type)o.data=blankData(o.type)}}
function aiCatalogueSet(k,v){catalogueSelect(aiForm,k,v);aiPrompt='';aiSpec=null;aiDrafts=[];aiIssues=[];aiRaw='';if(k!=='confirmed')render()}
function editorCatalogueSet(k,v){catalogueSelect(edit,k,v,true);if(k!=='confirmed')editor()}
function catalogueActivityMeta(q){let m=catalogueById(q.catalogId),c=catalogueCriterion(q.catalogId,q.ra,q.ce);return m&&c?{catalogId:m.id,officialCode:m.officialCode,cycle:m.cycle,version:ADG_REV+' · '+ADG_COMMIT.slice(0,12),raDescription:c.raDescription,description:c.description,literalCode:c.literalCode,sources:clone(c.sources),confirmed:true}:null}
function catalogueActivityErrors(q){if(!q.catalogId)return [];let m=catalogueById(q.catalogId),c=catalogueCriterion(q.catalogId,q.ra,q.ce);if(!m||!c||q.moduleCode!==m.moduleCode||q.moduleName!==m.moduleName)return ['Módulo, ciclo o CE no coinciden con el catálogo curricular.'];if(!q.curriculumConfirmed)return ['Valida el texto curricular y su fuente.'];if(!recommendedTypes(m,c).includes(q.type))return ['Tipo no recomendado para el CE seleccionado.'];return []}
function catalogueEditorErrors(q){if(q.catalogId){let err=catalogueActivityErrors(q);if(!err.length)q.curricularReference=catalogueActivityMeta(q);return err}return []}
function openCatalogue(id=''){let m=catalogueById(id);modal('Catálogo curricular de Administración y Gestión',`<p>${ADG.length} fichas por ciclo. Elige un módulo y valida su texto oficial precargado. No se altera el histórico de instrumentos.</p><label>Ciclo y módulo<select id="officialModule" onchange="openCatalogue(this.value)">${catalogueOptions(id)}</select></label>${m?`<p><b>${esc(m.moduleName)}</b> · ${esc(m.cycle)} · código oficial ${esc(m.officialCode||'sin código')}</p><div class="stageList" style="max-height:48vh">${m.outcomes.map(o=>`<div class="step"><b>${esc(o.code+' · '+o.description)}</b><p class="muted">${esc(o.sources.join('\n'))}</p>${o.criteria.map(c=>`<p><b>${esc(c.ce)}</b> ${esc(c.description)}</p>`).join('')}</div>`).join('')}</div><label class="pick"><input id="officialConfirm" type="checkbox"> He revisado la correspondencia con el currículo aplicable a mi grupo.</label><button class="primary" onclick="confirmCatalogue(${js(id)})">Validar catálogo y crear programación</button>`:''}<details><summary>Casos pendientes / sin RA propios</summary>${[...(ADG_RAW.emptyModules||[]),...(ADG_RAW.pendingManual||[])].map(x=>`<p><b>${esc(x.name)}</b> · ${esc(x.cycle)}<br>${esc(x.observation||'')}</p>`).join('')||'Sin incidencias registradas.'}</details>`)}
function confirmCatalogue(id){let m=catalogueById(id);if(!m||!$('officialConfirm')?.checked){notify('Debes validar el currículo.');return}let c=catalogueSnapshot(m);if(!curriculumValid(c,m.moduleCode)){notify('El catálogo contiene identificadores no válidos; requiere revisión técnica.');return}DB.curricula[m.moduleCode]=clone(c);persist();$('modal').close();planNew(m.moduleCode)}

function catalogueResourceErrors(q){let errors=catalogueActivityErrors(q);if(!q.catalogId||errors.length)return errors;let ref=catalogueActivityMeta(q),stored=q.curricularReference;if(!stored||stored.confirmed!==true||Object.keys(ref).some(k=>!same(ref[k],stored[k])))return ['Texto curricular o fuente no coinciden con la edición precargada. Abre y valida de nuevo la actividad.'];return []}
