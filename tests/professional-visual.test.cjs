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

async function payment(kind,overrides={}){
 context.kind=kind;context.overrides=overrides;
 const blob=vm.runInContext("(()=>{const d=proDocExample(kind,'pdf');Object.assign(d.fields,overrides);return professionalVisualPDF(proDocNormalize(d))})()",context);
 return Buffer.from(await blob.arrayBuffer()).toString('latin1')
}
for(const kind of ['cheque','promissory','bill_of_exchange','transfer','receipt'])test('documento de pago '+kind,async()=>{
 const p=await payment(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/NO NEGOCIABLE/);assert.match(p,/IMPORTE DE LA OPERACI/);assert.match(p,/100,00/);assert.match(p,/%%EOF/);
});
test('remesa de recibos',async()=>{const p=await render('remittance');assert.match(p,/REMESA DE RECIBOS/);assert.match(p,/Pagador ficticio/);assert.match(p,/Vencimiento/);});
test('rechazo de vencimiento previo',async()=>{await assert.rejects(payment('promissory',{vencimiento:'2026-03-09'}),/vencimiento/);});
test('rechazo de importe cero',async()=>{await assert.rejects(payment('cheque',{importe:0}),/positivo/);});
test('rechazo de referencias repetidas en remesa',()=>{assert.throws(()=>vm.runInContext("(()=>{const d=proDocExample('remittance','pdf');d.rows.push(d.rows[0].slice());return proDocNormalize(d)})()",context),/referencias únicas/);});
test('concepto extenso sin pérdida de contenido',async()=>{const p=await payment('receipt',{concepto:'detalle '.repeat(180)+'FIN-DE-CONCEPTO'});assert.match(p,/FIN-DE-CONCEPTO/);});

for(const kind of ['payroll','contract','settlement'])test('documento laboral '+kind,async()=>{
 const p=await payment(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/NO OFICIAL/);assert.match(p,/SIN VALIDEZ LABORAL/);assert.match(p,/%%EOF/);
});
test('nómina mantiene resultados pendientes',async()=>{const p=await payment('payroll');assert.match(p,/Total devengado/);assert.match(p,/Total deducciones/);assert.match(p,/a calcular/);});
test('finiquito rechaza fechas incoherentes',async()=>{await assert.rejects(payment('settlement',{fin:'2026-03-09'}),/finalización/);});
test('relación de cotización',async()=>{const p=await render('contribution');assert.match(p,/DATOS DE COTIZACI/);assert.match(p,/Base profesional/);});
test('rechazo de días de cotización inválidos',()=>{assert.throws(()=>vm.runInContext("(()=>{const d=proDocExample('contribution','pdf');d.rows[0][1]=32;return proDocNormalize(d)})()",context),/Días de cotización/);});

for(const kind of ['igic_return','withholding_return','corporation_tax','corrective_invoice','advance_invoice'])test('documento fiscal '+kind,async()=>{
 const p=await payment(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/NO ES UN MODELO OFICIAL/);assert.match(p,/SIN VALIDEZ FISCAL/);assert.match(p,/A CALCULAR/);assert.match(p,/%%EOF/);
});
test('IGIC: clase no admitida',()=>{assert.throws(()=>vm.runInContext("(()=>{const d=proDocExample('igic_return','pdf');d.rows[0][1]='desconocido';return proDocNormalize(d)})()",context),/Clase IGIC/);});
test('IGIC: paginación de operaciones',async()=>{const p=await render('igic_return',60);assert.ok(Number(p.match(/\/Count (\d+)/)[1])>1);assert.match(p,/OPERACI.N 60/);assert.match(p,/Total cuotas repercutidas/);});
test('rectificativa: fecha original posterior',async()=>{await assert.rejects(payment('corrective_invoice',{fechaOriginal:'2026-03-11'}),/rectificación/);});
test('anticipo: base positiva',async()=>{await assert.rejects(payment('advance_invoice',{base:0}),/positiva/);});

for(const kind of ['loan_schedule','asset_schedule'])test('cuadro '+kind,async()=>{const p=await payment(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/A COMPLETAR/);assert.match(p,/%%EOF/);});
for(const kind of ['inventory','suppliers','carriage','cash_budget'])test('operaciones '+kind,async()=>{const p=await render(kind);assert.match(p,/^%PDF-1\.4/);assert.match(p,/DATOS DE PARTIDA/);assert.match(p,/NO OFICIAL/);});
test('préstamo: frecuencia inválida',async()=>{await assert.rejects(payment('loan_schedule',{frecuencia:5}),/frecuencia/);});
test('inmovilizado: residual superior al coste',async()=>{await assert.rejects(payment('asset_schedule',{residual:101}),/residual/);});
test('préstamo extenso: varias páginas',async()=>{const p=await payment('loan_schedule',{periodos:600});assert.ok(Number(p.match(/\/Count (\d+)/)[1])>1);assert.match(p,/\(600\)/);});
test('carta de porte: entrega previa',async()=>{await assert.rejects(payment('carriage',{entrega:'2026-03-09'}),/fechas/);});
