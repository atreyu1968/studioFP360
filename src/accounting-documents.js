// Document generator adapted from ContaFP360 Studio's existing PDFCanvas and document template.
const accountingDocumentEngine=(()=>{
const utils_js_1={money:v=>Math.round(Number(v??0)*100)/100,eur:v=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(v),fmtDate:v=>String(v||'').split('-').reverse().join('/')};
const te = new TextEncoder();
const toWinBytes = str => { const map = { 8364: 128, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8211: 150, 8212: 151, 8230: 133, 8226: 149 }; return Uint8Array.from([...String(str)].map(c => { const code = c.codePointAt(0); return map[code] ?? (code >= 0 && code <= 255 ? code : 63); })); };
const concat = parts => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let n = 0; for (const p of parts) {
    out.set(p, n);
    n += p.length;
} return out; };
const raw = s => te.encode(s);
const pdfEscape = s => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[\r\n]/g, ' ');
class PDFCanvas {
    constructor() { this.stream = []; this.pageW = 595; this.pageH = 842; }
    str(s) { return toWinBytes(s); }
    add(...parts) { for (const p of parts)
        this.stream.push(p); }
    text(x, y, value, size = 11, bold = false, color = [0.15, 0.22, 0.32]) { this.add(raw(`${color.join(' ')} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${x} ${y} Tm (`), this.str(pdfEscape(value)), raw(') Tj ET\n')); }
    rect(x, y, w, h, fill = [.95, .96, .98]) { this.add(raw(`${fill.join(' ')} rg ${x} ${y} ${w} ${h} re f\n`)); }
    line(x, y, w) { this.add(raw(`0.79 0.83 0.89 RG 0.6 w ${x} ${y} m ${x + w} ${y} l S\n`)); }
    rightText(xRight, y, str, size = 10, bold = false) { const width = [...String(str)].length * size * (bold ? .53 : .5); this.text(Math.max(35, xRight - width), y, str, size, bold); }
    bytes() { return concat(this.stream); }
}
function wrap(text, max = 83) { const words = String(text ?? '').split(/\s+/); let cur = '', lines = []; for (const word of words) {
    if ((cur + ' ' + word).trim().length > max && cur) {
        lines.push(cur);
        cur = word;
    }
    else
        cur = cur ? cur + ' ' + word : word;
} if (cur)
    lines.push(cur); return lines; }
function makePdf(canvas, title = 'Documento simulado') {
    const objs = [];
    const append = o => { objs.push(o); return objs.length; };
    const pages=Array.isArray(canvas)?canvas:[canvas];if(!pages.length)throw Error('PDF sin páginas');
    append('<< /Type /Catalog /Pages 2 0 R >>');
    append('<< /Type /Pages /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>');
    append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    append('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    pages.forEach((p,i)=>{append('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>');const body=p.bytes();append(concat([raw('<< /Length '+body.length+' >>\nstream\n'),body,raw('\nendstream')]))});
    const head = raw('%PDF-1.4\n%AULAFP360\n');
    let pos = head.length;
    const chunks = [head], offsets = [0];
    objs.forEach((obj, i) => { offsets.push(pos); const block = concat([raw(`${i + 1} 0 obj\n`), typeof obj === 'string' ? raw(obj) : obj, raw('\nendobj\n')]); chunks.push(block); pos += block.length; });
    const xref = pos;
    let s = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++)
        s += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    s += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    chunks.push(raw(s));
    return new Blob([concat(chunks)], { type: 'application/pdf' });
}
function partyName(s, id) { if (!id || id === 'EMP001' || id === s.empresa?.id)
    return s.empresa?.nombre || 'Empresa simulada'; return (s.terceros || []).find(t => t.id === id)?.nombre || `Tercero ${id}`; }
function createDocumentPDF(s, doc) {
    const op = doc.operacion || s.operaciones.find(o => o.id === doc.operacionId);
    if (!op)
        throw new Error('El documento no dispone de operación asociada.');
    const d = op.datos || {};
    const c = new PDFCanvas(), w = 595;
    c.rect(0, 770, 595, 72, [.08, .14, .23]);
    c.text(42, 807, 'AulaFP360 · CONTA', 20, true, [1, 1, 1]);
    c.text(43, 784, 'Documento de simulación contable · Formación Profesional', 9, false, [.81, .85, .92]);
    const names = { factura_recibida: 'FACTURA RECIBIDA', factura_emitida: 'FACTURA EMITIDA', factura_rectificativa_recibida: 'FACTURA RECTIFICATIVA RECIBIDA', factura_rectificativa_emitida: 'FACTURA RECTIFICATIVA EMITIDA', justificante_transferencia: 'JUSTIFICANTE BANCARIO' };
    c.text(42, 736, names[doc.tipo] || 'DOCUMENTO CONTABLE', 14, true);
    c.rightText(554, 737, doc.numero || doc.id, 11, true);
    c.line(42, 721, 511);
    c.text(42, 695, 'EMISOR', 9, true);
    c.text(314, 695, 'RECEPTOR', 9, true);
    wrap(partyName(s, doc.emisorId), 35).slice(0, 2).forEach((x, i) => c.text(42, 678 - i * 15, x, 11, i === 0));
    wrap(partyName(s, doc.receptorId), 35).slice(0, 2).forEach((x, i) => c.text(314, 678 - i * 15, x, 11, i === 0));
    c.text(42, 632, `Fecha de emisión: ${(0, utils_js_1.fmtDate)(op.fecha)}`, 10);
    c.text(314, 632, `Referencia: ${op.id}`, 10);
    c.line(42, 615, 511);
    if (doc.tipo === 'justificante_transferencia') {
        const isPay = op.tipo === 'pago' || op.tipo === 'compra', amount = (0, utils_js_1.money)(d.importeMovimiento ?? d.totalDocumento ?? 0), ref = d.referenciaFacturaId || op.id;
        c.text(42, 586, 'Movimiento', 11, true);
        c.text(42, 557, isPay ? 'Transferencia emitida / cargo en cuenta' : 'Transferencia recibida / abono en cuenta', 11);
        c.text(42, 528, 'Concepto', 9, true);
        c.text(42, 511, `Operación vinculada a ${ref}`, 11);
        c.text(42, 475, 'Importe', 10, true);
        c.rightText(545, 469, (0, utils_js_1.eur)(amount), 19, true);
        c.text(42, 423, 'Medio: Transferencia bancaria simulada', 10);
    }
    else {
        c.rect(42, 560, 511, 40, [.94, .96, .985]);
        c.text(55, 574, 'DESCRIPCIÓN', 9, true);
        c.rightText(527, 574, 'BASE IMPONIBLE', 9, true);
        let desc = op.descripcionDocente || 'Operación comercial';
        let base = (0, utils_js_1.money)(d.baseImponible ?? d.baseRectificada), pct = Number(d.igicPorcentaje || 0), tax = (0, utils_js_1.money)(d.cuotaIGIC ?? d.igicRectificado), total = (0, utils_js_1.money)(d.totalDocumento ?? d.importeRectificacion), init = (0, utils_js_1.money)(d.baseInicial ?? base), dto = Number(d.descuentoEnFacturaPorcentaje || 0);
        wrap(desc, 52).slice(0, 3).forEach((x, i) => c.text(55, 530 - i * 18, x, 10));
        c.rightText(527, 530, (0, utils_js_1.eur)(base), 10);
        c.line(42, 455, 511);
        if (dto) {
            c.text(314, 429, `Importe bruto: ${(0, utils_js_1.eur)(init)}`, 10);
            c.text(314, 410, `Descuento: ${dto} %`, 10);
        }
        c.text(314, 381, 'Base imponible', 11);
        c.rightText(544, 381, (0, utils_js_1.eur)(base), 11);
        c.text(314, 356, d.tratamientoFiscal==='exenta_limitada'?'EXENTA LIMITADA':d.tratamientoFiscal==='exenta_plena'?'EXENTA PLENA':d.tratamientoFiscal==='no_sujeta'?'NO SUJETA':`${s.fiscalidad?.impuesto === 'IVA' ? 'IVA' : 'IGIC'} ${pct}%`, 11);
        c.rightText(544, 356, (0, utils_js_1.eur)(tax), 11);
        c.line(314, 342, 239);
        c.text(314, 313, 'TOTAL', 13, true);
        c.rightText(544, 313, (0, utils_js_1.eur)(total), 15, true);
        if (doc.tipo.includes('rectificativa')) {
            c.text(42, 284, `Rectifica la operación ${d.referenciaFacturaId || 'indicada'}`, 10, true);
            c.text(42, 266, 'Importes representados como reducción de la operación original.', 9);
        }
        c.text(42, 230, `Condición de pago: ${d.condicionPago === 'credito' ? 'A crédito' : d.condicionPago === 'contado_transferencia' ? 'Transferencia al contado' : 'Según documentación asociada'}`, 10);
        if(d.fundamentoFiscal) c.text(42,210,`Régimen fiscal simulado: ${String(d.fundamentoFiscal).slice(0,74)}`,8);
    }
    c.line(42, 151, 511);
    c.text(42, 129, 'DATOS DIDÁCTICOS — NO ES UN DOCUMENTO COMERCIAL O FISCAL REAL', 9, true, [.54, .19, .21]);
    c.text(42, 108, 'Nombres, identificadores y movimientos completamente ficticios.', 9);
    c.text(42, 85, 'SIMULACIÓN EDUCATIVA · SIN VALIDEZ FISCAL', 12, true, [.54, .19, .21]);
    c.text(42, 51, `AulaFP360 · CONTA · ${s.id} · ${op.id} · ${doc.id}`, 8, false, [.38, .43, .49]);
    return makePdf(c, doc.numero);
}

return {createDocumentPDF,PDFCanvas,makePdf,wrap};
})();
const DOC_KINDS={factura_recibida:'Factura recibida',factura_emitida:'Factura emitida',factura_rectificativa_recibida:'Factura rectificativa recibida',factura_rectificativa_emitida:'Factura rectificativa emitida',justificante_transferencia:'Justificante de transferencia',pedido:'Pedido',albaran:'Albarán',recibo:'Recibo',cheque:'Cheque',pagare:'Pagaré',extracto_bancario:'Extracto bancario (movimiento individual)'};
function docGenText(v,label,max=90){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error(label+' obligatorio (máximo '+max+' caracteres).');return v.trim()}
function docGenNum(v,label,max=100000000){if(v===''||v==null||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>max)throw Error(label+' no válido.');return Number(v)}
function docGenDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Fecha no válida.');return v}
function docGenCreate(v){
 const tipo=v.tipo;if(!Object.hasOwn(DOC_KINDS,tipo))throw Error('Tipo documental no admitido.');
 const fecha=docGenDate(v.fecha),numero=docGenText(v.numero,'Número',40),emisor=docGenText(v.emisor,'Emisor',65),receptor=docGenText(v.receptor,'Receptor',65),concepto=docGenText(v.concepto,'Concepto',140),referencia=String(v.referencia||'').trim().slice(0,60);
 const base=docGenNum(v.base,'Importe/base'),dto=docGenNum(v.dto??0,'Descuento',100),tax=docGenNum(v.tax??7,'Tipo IGIC',100),cents=x=>Math.round(x*100)/100,net=cents(base-cents(base*dto/100)),cuota=cents(net*tax/100),total=cents(net+cuota);
 const fiscal=tipo.startsWith('factura'),rect=tipo.includes('rectificativa');
 if(rect&&!referencia)throw Error('Indica la factura rectificada.');
 if(!['credito','contado_transferencia'].includes(v.condicion))throw Error('Condición de pago no válida.');
 const op={id:numero,fecha,tipo:tipo==='justificante_transferencia'?(v.sentido==='cobro'?'cobro':'pago'):tipo.includes('emitida')?'venta':'compra',descripcionDocente:concepto,datos:{baseInicial:cents(base),baseImponible:net,baseRectificada:net,descuentoEnFacturaPorcentaje:dto,igicPorcentaje:tax,cuotaIGIC:cuota,igicRectificado:cuota,totalDocumento:total,importeRectificacion:total,importeMovimiento:cents(base),referenciaFacturaId:referencia,condicionPago:v.condicion}};
 const doc={id:numero,tipo,numero,operacionId:numero,emisorId:'EMP001',receptorId:'T001'};
 const s={id:'SIM-STUDIO',empresa:{id:'EMP001',nombre:emisor},terceros:[{id:'T001',nombre:receptor}],fiscalidad:{impuesto:'IGIC'},operaciones:[op]};
 return {s,doc,net,cuota,total,base:cents(base),fiscal,concepto,fecha,numero,emisor,receptor,referencia};
}
function docGenExtra(d){
 const {PDFCanvas,makePdf,wrap}=accountingDocumentEngine,c=new PDFCanvas(),title=DOC_KINDS[d.doc.tipo];
 c.rect(0,770,595,72,[.08,.14,.23]);c.text(42,807,'AulaFP360 · CONTA',20,true,[1,1,1]);c.text(43,784,'Documento de simulación contable · Formación Profesional',9,false,[.81,.85,.92]);
 c.text(42,736,title.toUpperCase(),14,true);c.rightText(554,711,d.numero,11,true);c.line(42,698,511);
 c.text(42,676,'EMISOR / ORDENANTE',9,true);c.text(314,676,'RECEPTOR / BENEFICIARIO',9,true);
 wrap(d.emisor,35).forEach((x,i)=>c.text(42,656-i*15,x,11,i===0));wrap(d.receptor,35).forEach((x,i)=>c.text(314,656-i*15,x,11,i===0));
 c.text(42,600,'Fecha: '+d.fecha,10);c.line(42,582,511);c.text(42,553,'Concepto',11,true);wrap(d.concepto,72).forEach((x,i)=>c.text(42,530-i*16,x,11));
 c.text(42,452,'Referencia: '+(d.referencia||'No consta'),10);
 if(!['pedido','albaran'].includes(d.doc.tipo)){c.text(42,410,'Importe',12,true);c.rightText(550,408,new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(d.base),18,true)}
 else if(d.doc.tipo==='pedido'){c.text(42,410,'Importe estimado, sin impuestos',10);c.rightText(550,410,new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(d.base),12,true)}
 else c.text(42,410,'Entrega de mercancía · sin efecto contable automático',10);
 c.line(42,151,511);c.text(42,129,'DATOS DIDÁCTICOS — NO ES UN DOCUMENTO COMERCIAL O FISCAL REAL',9,true,[.54,.19,.21]);c.text(42,85,'SIMULACIÓN EDUCATIVA · SIN VALIDEZ FISCAL',12,true,[.54,.19,.21]);return makePdf(c,d.numero);
}
async function docGenBlob(d){return d.fiscal||d.doc.tipo==='justificante_transferencia'?accountingDocumentEngine.createDocumentPDF(d.s,d.doc):docGenExtra(d)}
async function docGenArchive(blob,name){const bytes=new Uint8Array(await blob.arrayBuffer());if(!bytes.length||bytes.length>10000000)throw Error('PDF fuera de límite.');let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.slice(i,i+8192));const base64=btoa(bin),old=DB.documents.find(x=>x.mime==='application/pdf'&&x.base64===base64);if(old)return old;const doc={id:uid('doc'),name:safeName(name)+'.pdf',mime:'application/pdf',base64};if(!docValid(doc))throw Error('Documento no válido.');DB.documents.push(doc);return doc}
function docGenModal(){modal('Generador de documentos contables','<p>Modelo de ContaFP360. Usa únicamente empresas ficticias. Los tipos impositivos son datos del supuesto, no una determinación de obligaciones tributarias.</p><div class="grid"><label>Documento<select id="dgType">'+Object.entries(DOC_KINDS).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>Número<input id="dgNumber" value="SIM-001" maxlength="40"></label><label>Fecha<input id="dgDate" type="date" value="'+new Date().toISOString().slice(0,10)+'"></label><label>Emisor / ordenante<input id="dgFrom" value="Comercial Atlántico, S. L. (ficticia)" maxlength="65"></label><label>Receptor / beneficiario<input id="dgTo" value="Gestión Teide, S. L. (ficticia)" maxlength="65"></label><label>Importe/base (€)<input id="dgBase" type="number" step="0.01" min="0" value="1500"></label><label>Descuento factura (%)<input id="dgDiscount" type="number" step="0.01" min="0" max="100" value="0"></label><label>IGIC (%)<input id="dgTax" type="number" step="0.01" min="0" max="100" value="7"></label><label>Condición de pago<select id="dgPayment"><option value="credito">A crédito</option><option value="contado_transferencia">Contado por transferencia</option></select></label><label>Sentido transferencia<select id="dgDirection"><option value="pago">Pago</option><option value="cobro">Cobro</option></select></label></div><label>Concepto<textarea id="dgConcept" maxlength="140">Compra de mercaderías</textarea></label><label>Referencia de documento vinculado<input id="dgReference" maxlength="60"></label><label>Vincular al ejercicio existente (opcional)<select id="dgActivity"><option value="">Solo guardar en biblioteca</option>'+DB.items.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.title+' · '+q.ra+' / '+q.ce)+'</option>').join('')+'</select></label><p class="muted">En documentos no fiscales, el importe es directo; no se añade IGIC. Las plantillas auxiliares son simplificadas.</p><button class="primary" onclick="docGenSave()">Generar PDF</button>')}
async function docGenSave(){try{const d=docGenCreate({tipo:$('dgType').value,numero:$('dgNumber').value,fecha:$('dgDate').value,emisor:$('dgFrom').value,receptor:$('dgTo').value,base:$('dgBase').value,dto:$('dgDiscount').value,tax:$('dgTax').value,condicion:$('dgPayment').value,sentido:$('dgDirection').value,concepto:$('dgConcept').value,referencia:$('dgReference').value}),id=$('dgActivity').value,blob=await docGenBlob(d),doc=await docGenArchive(blob,DOC_KINDS[d.doc.tipo]+'-'+d.numero);const q=item(id);if(q)q.documents=[...new Set([...q.documents,doc.id])];persist();$('modal').close();render();downloadDoc(doc.id);notify('Documento generado y guardado'+(q?' · vinculado a la actividad':''));}catch(e){notify(e.message)}}
// Import the document model without importing its grading data, keys or teacher workspace.
async function docGenImportConta(file){try{
 if(!file||file.size>10000000)throw Error('Selecciona un JSON docente ContaFP360 de hasta 10 MB.');const source=JSON.parse(await file.text());
 if(source.$schemaId!=='contafp360.supuesto.v1'||!Array.isArray(source.operaciones)||source.operaciones.length>300||!source.empresa)throw Error('No es un supuesto docente ContaFP360 compatible.');
 if(!confirm('Se crearán PDFs a partir del supuesto. Confirma que las empresas y los conceptos no contienen datos reales ni respuestas docentes que deban permanecer ocultas. ¿Continuar?'))return;
 const pending=[],skipped=[];for(const op of source.operaciones){for(const x of op.documentos||[]){if(pending.length>=300)throw Error('Máximo de 300 documentos por importación.');if(!['factura_recibida','factura_emitida','factura_rectificativa_recibida','factura_rectificativa_emitida','justificante_transferencia'].includes(x.tipo)){skipped.push(x.tipo);continue}
 const d=op.datos||{},party=id=>id===source.empresa.id||id==='EMP001'?source.empresa.nombre:source.terceros?.find(t=>t.id===id)?.nombre;
 const clean={id:docGenText(String(source.id||'SIM'),'Supuesto',80),empresa:{id:'EMP001',nombre:docGenText(party(x.emisorId),'Emisor',65)},terceros:[{id:'T001',nombre:docGenText(party(x.receptorId),'Receptor',65)}],fiscalidad:{impuesto:source.fiscalidad?.impuesto==='IVA'?'IVA':'IGIC'},operaciones:[{id:docGenText(String(op.id),'Operación',60),fecha:docGenDate(op.fecha),tipo:op.tipo,descripcionDocente:docGenText(op.descripcionDocente||'Operación comercial','Concepto',140),datos:Object.fromEntries(['baseImponible','baseRectificada','baseInicial','descuentoEnFacturaPorcentaje','igicPorcentaje','cuotaIGIC','igicRectificado','totalDocumento','importeRectificacion','importeMovimiento','condicionPago','referenciaFacturaId','tratamientoFiscal','fundamentoFiscal'].filter(k=>Object.hasOwn(d,k)).map(k=>[k,d[k]]))}]};
 const doc={id:String(x.id),numero:docGenText(String(x.numero||x.id),'Número',40),tipo:x.tipo,operacionId:clean.operaciones[0].id,emisorId:'EMP001',receptorId:'T001'};
 pending.push({blob:accountingDocumentEngine.createDocumentPDF(clean,doc),name:DOC_KINDS[x.tipo]+'-'+doc.numero});
 }}
 if(!pending.length)throw Error('No hay documentos compatibles en el supuesto.');
 for(const d of pending)await docGenArchive(d.blob,d.name);persist();render();notify(pending.length+' documentos procesados. Vincúlalos a las actividades desde el editor.'+(skipped.length?' · Omitidos: '+skipped.length:''));
 }catch(e){notify(e.message)}}
