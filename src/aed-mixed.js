// AED mixed assessment: optional rubric section on an existing field activity.
// Pure helpers shared by author and learner; reference rubric decisions are teacher-only.
function aedMixed(q){return !!q?.data?.mixed}
function aedMixedAuto(q){const {mixed,...data}=q.data;return {...q,data}}
function aedMixedParts(q,a){return a&&typeof a==='object'&&!Array.isArray(a)?{automatic:a.automatic??null,reasoning:typeof a.reasoning==='string'?a.reasoning:''}:{automatic:null,reasoning:''}}
function aedMixedBlank(a){return a&&typeof a==='object'&&!Array.isArray(a)&&Object.hasOwn(a,'automatic')&&Object.hasOwn(a,'reasoning')?blank(a.automatic)&&!String(a.reasoning??'').trim():false}
function aedMixedManual(q,a){return aedMixed(q)?aedMixedParts(q,a).reasoning.trim():q.type==='open_response'?a:''}
function aedMixedRubric(q){return aedMixed(q)?q.data.mixed:q.data}
function aedMixedErrors(q){
 if(!Object.hasOwn(q.data||{},'mixed'))return [];
 const m=q.data.mixed;
 if(!m||typeof m!=='object'||Array.isArray(m))return ['Configuración mixta inválida'];
 const errors=[];
 if(!Array.isArray(q.data.fields)||!['fields','document_form','payroll','tax_return','treasury','finance','inventory','stock_valuation','reconciliation','ledger','trial_balance','budget','cash_flow','matrix','classification','spreadsheet','numeric_sequence','social_security','annual_accounts','cloze','crm','document_register','viability'].includes(q.type))errors.push('Corrección mixta: tipo de actividad no compatible');
 if(m.version!==1||typeof m.prompt!=='string'||!m.prompt.trim()||m.prompt.length>20000)errors.push('Corrección mixta: enunciado de razonamiento obligatorio');
 if(!Number.isFinite(m.autoWeight)||m.autoWeight<=0||m.autoWeight>=100)errors.push('Corrección mixta: peso automático mayor de 0 y menor de 100');
 if(!rubricValid(m))errors.push('Corrección mixta: rúbrica inválida');
 return errors
}
function aedMixedResult(q,a,manual){
 const parts=aedMixedParts(q,a),w=q.data.mixed.autoWeight/100;
 const automatic=assessFraction(aedMixedAuto(q),parts.automatic),earned=automatic*w;
 const needsReview=!!parts.reasoning.trim();
 if(needsReview&&manual==null)return {pending:true,automatic,earned,score:null};
 if(needsReview&&(!Number.isFinite(manual)||manual<0||manual>1))throw Error('Puntuación manual inválida');
 return {pending:false,automatic,earned,score:earned+(needsReview?manual*(1-w):0)}
}
if(typeof module!=='undefined'&&module.exports)module.exports={aedMixed,aedMixedAuto,aedMixedParts,aedMixedBlank,aedMixedManual,aedMixedRubric,aedMixedErrors,aedMixedResult};
