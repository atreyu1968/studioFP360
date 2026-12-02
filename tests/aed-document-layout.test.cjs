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
