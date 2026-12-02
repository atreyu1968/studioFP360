const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..','src');
function setup(){
 const c=vm.createContext({Intl,TextEncoder,Uint8Array,Blob,esc:v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))});
 for(const f of ['accounting-documents.js','professional-documents.js','aed-document-layout.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
 return c;
}
for(const [kind,type] of [['invoice','document_form'],['payroll','payroll']])test('documento interactivo '+kind,()=>{
 const c=setup();c.kind=kind;c.type=type;
 const q=vm.runInContext("(()=>{const q={type,data:{fields:[{label:'Resultado',kind:'number',correct:123456.78,tolerance:.01},{label:'Total',kind:'number',correct:987654.32,tolerance:.01}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample(kind,'pdf'));return q})()",c);c.q=q;
 assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);
 const html=vm.runInContext("aedDocumentHTML(q,(f,i)=>'<input data-answer data-acct-index=\"'+i+'\">')",c);
 assert.equal((html.match(/data-answer/g)||[]).length,2);assert.ok(html.includes('SIMULACIÓN DIDÁCTICA'));assert.ok(!html.includes('123456.78'));assert.ok(!html.includes('987654.32'));
});
test('rechaza referencias duplicadas',()=>{const c=setup();assert.ok(vm.runInContext("(()=>{const q={type:'fields',data:{fields:[{},{}],documentLayout:{version:1,kind:'invoice',title:'Factura',blocks:[{title:'Datos',rows:[['A',{answer:0}],['B',{answer:0}]]}]}}};return aedDocumentErrors(q).length})()",c)>0)});
test('escapa texto de origen',()=>{const c=setup();const html=vm.runInContext("(()=>{const q={type:'fields',data:{fields:[{label:'Total'}]}};const d=proDocExample('invoice','pdf');d.issuer='<script>no ejecutar</script>';q.data.documentLayout=aedDocumentSpec(q,d);return aedDocumentHTML(q,()=>'<input>')})()",c);assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'))});
test('actividad contable tradicional conserva diseño',()=>{const c=setup();assert.equal(vm.runInContext("aedDocumentSpec({type:'journal',data:{}},proDocExample('invoice','pdf'))",c),null)});

test('factura: ubicación por partida y resumen fiscal',()=>{
 const c=setup();
 const q=vm.runInContext("(()=>{const q={type:'document_form',data:{fields:['Línea 1 | Unidades','Línea 1 | Importe','Base imponible','Cuota IGIC','Total factura','Observación adicional'].map(label=>({label,kind:'number',correct:100,tolerance:.01}))}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('invoice','pdf'));return q})()",c);c.q=q;
 assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);
 const b=q.data.documentLayout.blocks;const part=b.find(x=>x.title==='Partidas');assert.equal(part.rows[0][2].answer,0);assert.equal(part.rows[0][5].answer,1);
 assert.equal(b.find(x=>x.title==='Resumen comercial').rows[0][1].answer,2);
 assert.equal(b.find(x=>x.title==='Liquidación del impuesto').rows[0][1].answer,3);
 assert.equal(b.find(x=>x.title==='Total factura').rows[0][1].answer,4);
 assert.equal(b.find(x=>x.title==='Otros campos solicitados').rows[0][1].answer,5);
});
test('nómina: devengos, deducciones, bases y líquido',()=>{
 const c=setup();const q=vm.runInContext("(()=>{const q={type:'payroll',data:{fields:['Salario base','Total devengado','Retención IRPF','BCCC','Salario neto'].map(label=>({label,kind:'number',correct:123456.78,tolerance:.01}))}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('payroll','pdf'));return q})()",c);c.q=q;
 assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);
 const b=q.data.documentLayout.blocks;assert.equal(b.find(x=>x.title==='I. Devengos').rows[0][1].answer,0);
 assert.equal(b.find(x=>x.title==='II. Deducciones').rows[1][1].answer,2);
 assert.equal(b.find(x=>x.title==='III. Bases de cotización').rows[0][1].answer,3);
 assert.equal(b.find(x=>x.title==='IV. Líquido a percibir').rows[0][1].answer,4);
});
test('etiquetas ambiguas no pierden ni duplican campos',()=>{
 const c=setup();assert.equal(vm.runInContext("(()=>{const q={type:'fields',data:{fields:[{label:'Total'},{label:'Total factura'}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('invoice','pdf'));return aedDocumentErrors(q).length})()",c),0);
});

for(const [kind,type] of [['igic_return','tax_return'],['withholding_return','tax_return'],['corporation_tax','tax_return'],['inventory','stock_valuation'],['loan_schedule','finance'],['asset_schedule','finance'],['cash_budget','treasury'],['bank','reconciliation'],['suppliers','document_form'],['settlement','payroll']])test('extensión interactiva '+kind,()=>{
 const c=setup();c.kind=kind;c.type=type;
 const q=vm.runInContext("(()=>{const q={type,data:{fields:[{label:'Resultado adicional',kind:'number',correct:123456.78,tolerance:.01}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample(kind,'pdf'));return q})()",c);c.q=q;
 assert.ok(q.data.documentLayout);assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);
 const html=vm.runInContext("aedDocumentHTML(q,()=>'<input data-answer>')",c);assert.equal((html.match(/data-answer/g)||[]).length,1);assert.ok(!html.includes('123456.78'));
});
test('identificador estable prevalece sobre etiqueta',()=>{
 const c=setup();const q=vm.runInContext("(()=>{const q={type:'tax_return',data:{fields:[{label:'Importe solicitado',slot:'total.output'},{label:'Resultado',slot:'total.result'}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('igic_return','pdf'));return q})()",c);c.q=q;
 assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);assert.equal(q.data.documentLayout.blocks.find(b=>b.title==='Liquidación').rows[0][1].answer,0);
});
test('cuadro financiero conserva índices y orden',()=>{
 const c=setup();const q=vm.runInContext("(()=>{const q={type:'finance',data:{fields:[{label:'Interés segunda cuota',slot:'calc.2.interest'},{label:'Capital pendiente primera cuota',slot:'calc.1.closing'}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('loan_schedule','pdf'));return q})()",c);c.q=q;
 assert.equal(vm.runInContext('aedDocumentErrors(q).length',c),0);const rows=q.data.documentLayout.blocks.find(b=>b.title==='Cuadro de amortización').rows;assert.equal(rows[0][5].answer,1);assert.equal(rows[1][2].answer,0);
});
test('identificadores duplicados rechazados',()=>{const c=setup();assert.ok(vm.runInContext("(()=>{const q={type:'tax_return',data:{fields:[{label:'A',slot:'total.result'},{label:'B',slot:'total.result'}]}};q.data.documentLayout=aedDocumentSpec(q,proDocExample('igic_return','pdf'));return aedDocumentErrors(q).length})()",c)>0)});
