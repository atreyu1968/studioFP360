const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..','src');
const context=vm.createContext({TextEncoder,Uint8Array,Blob,Intl});
for(const f of ['accounting-documents.js','professional-documents.js','professional-visual.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
async function render(kind,rows=1){context.kind=kind;context.rows=rows;const blob=vm.runInContext("(()=>{const d=proDocExample(kind,'pdf');d.rows=Array.from({length:rows},()=>d.rows[0].slice());return professionalVisualPDF(proDocNormalize(d))})()",context);return Buffer.from(await blob.arrayBuffer()).toString('latin1')}
for(const kind of ['invoice','quote','order','delivery','bank'])test('PDF '+kind,async()=>{const p=await render(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/\/Count 1\b/);assert.match(p,/DOCUMENTO DID/);assert.match(p,/%%EOF/);assert.match(p,/\/Contents 6 0 R/);assert.match(p,/\/F1 3 0 R/);});
test('extracto de 60 movimientos, multipágina',async()=>{const p=await render('bank',60);const n=Number(p.match(/\/Count (\d+)/)[1]);assert.ok(n>1);assert.equal((p.match(/\/Type \/Page /g)||[]).length,n);assert.equal((p.match(/EXTRACTO DE CUENTA/g)||[]).length,n);const start=Number(p.match(/startxref\n(\d+)/)[1]);assert.equal(p.slice(start,start+4),'xref');});
test('compatibilidad PDF de una página',async()=>{const b=vm.runInContext("accountingDocumentEngine.makePdf(new accountingDocumentEngine.PDFCanvas())",context);const p=Buffer.from(await b.arrayBuffer()).toString('latin1');assert.match(p,/\/Count 1\b/);assert.match(p,/\/Kids \[5 0 R\]/);});
