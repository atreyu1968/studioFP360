// Structured, fictitious source documents. No student answers or teacher solution objects enter the renderer.
const PRO_DOCS={
 loan_schedule:{label:'Cuadro de amortización financiera · datos de partida',area:'Financiación',formats:['pdf','xlsx'],fields:[['principal','Capital inicial (€)','money'],['tipo','Tipo de interés anual del supuesto (%)','percent'],['periodos','Número de cuotas','qty'],['frecuencia','Pagos por año','qty'],['metodo','Sistema de amortización','text'],['primera','Fecha de primera cuota','date']],rows:[]},
 asset_schedule:{label:'Cuadro de amortización del inmovilizado',area:'Contabilidad',formats:['pdf','xlsx'],fields:[['bien','Descripción del bien','text'],['adquisicion','Fecha de adquisición','date'],['uso','Fecha de puesta en funcionamiento','date'],['coste','Coste de adquisición (€)','money'],['residual','Valor residual (€)','money'],['vida','Vida útil en años','qty'],['metodo','Método indicado en el supuesto','text']],rows:[]},
 carriage:{label:'Carta de porte didáctica',area:'Logística',formats:['pdf','xlsx'],fields:[['transportista','Transportista ficticio','text'],['origen','Lugar de carga','text'],['destino','Lugar de descarga','text'],['carga','Fecha de carga','date'],['entrega','Fecha prevista de entrega','date'],['condiciones','Condiciones de transporte','text']],rows:[['Referencia','text'],['Mercancía','text'],['Bultos','qty'],['Peso bruto (kg)','qty']]},
 cash_budget:{label:'Presupuesto de tesorería · previsiones',area:'Tesorería',formats:['pdf','xlsx'],fields:[['periodo','Periodo del presupuesto','text'],['saldo','Saldo inicial (€)','signedMoney']],rows:[['Periodo / mes','text'],['Concepto','text'],['Cobros previstos (€)','money'],['Pagos previstos (€)','money']]},
 igic_return:{label:'Liquidación didáctica de IGIC',area:'Fiscalidad canaria',formats:['pdf','xlsx'],fields:[['periodo','Periodo de liquidación','text'],['compensacion','Saldo anterior disponible (€)','money'],['ajustes','Otros ajustes facilitados (€)','signedMoney']],rows:[['Operación / concepto','text'],['Clase (repercutido o soportado deducible)','text'],['Base (€)','money'],['Tipo facilitado (%)','percent']]},
 withholding_return:{label:'Liquidación didáctica de retenciones',area:'Fiscalidad',formats:['pdf','xlsx'],fields:[['periodo','Periodo de liquidación','text'],['clase','Clase de retención del supuesto','text']],rows:[['Perceptor / referencia ficticia','text'],['Base (€)','money'],['Tipo facilitado (%)','percent']]},
 corporation_tax:{label:'Liquidación didáctica del Impuesto sobre Sociedades',area:'Fiscalidad',formats:['pdf','xlsx'],fields:[['ejercicio','Ejercicio fiscal','text'],['resultado','Resultado contable facilitado (€)','signedMoney'],['aumentos','Ajustes positivos facilitados (€)','money'],['disminuciones','Ajustes negativos facilitados (€)','money'],['compensacion','Compensación aplicable facilitada (€)','money'],['tipo','Tipo de gravamen del supuesto (%)','percent'],['deducciones','Deducciones aplicables facilitadas (€)','money'],['pagos','Pagos a cuenta facilitados (€)','money']],rows:[]},
 corrective_invoice:{label:'Factura rectificativa · datos de partida',area:'Fiscalidad canaria',formats:['pdf','xlsx'],fields:[['original','Referencia de factura original','text'],['fechaOriginal','Fecha de factura original','date'],['motivo','Motivo de rectificación','text'],['sentido','Sentido de rectificación: aumento o disminución','text'],['igic','Tipo IGIC facilitado (%)','percent']],rows:[['Concepto rectificado','text'],['Unidades','qty'],['Precio unitario (€)','money'],['Descuento (%)','percent']]},
 advance_invoice:{label:'Factura de anticipo · datos de partida',area:'Fiscalidad canaria',formats:['pdf','xlsx'],fields:[['pedido','Referencia de operación futura','text'],['concepto','Concepto del anticipo','text'],['base','Base del anticipo facilitada (€)','money'],['igic','Tipo IGIC facilitado (%)','percent'],['pago','Condiciones de pago','text']],rows:[]},
 settlement:{label:'Liquidación de haberes y finiquito · datos de partida',area:'Recursos humanos',formats:['pdf','xlsx'],fields:[['inicio','Fecha de inicio','date'],['fin','Fecha de finalización','date'],['motivo','Motivo indicado en el supuesto','text'],['periodo','Periodo pendiente de liquidación','text'],['salario','Salarios pendientes (€)','money'],['vacaciones','Vacaciones pendientes (€)','money'],['extras','Pagas extraordinarias pendientes (€)','money'],['otros','Otros devengos facilitados (€)','money'],['deducciones','Deducciones facilitadas (€)','money']],rows:[]},
 contribution:{label:'Relación didáctica de datos de cotización',area:'Recursos humanos',formats:['pdf','xlsx'],fields:[['periodo','Periodo de liquidación','text'],['referencia','Referencia de empresa simulada','text']],rows:[['Trabajador ficticio','text'],['Días','qty'],['Base común facilitada (€)','money'],['Base profesional facilitada (€)','money']]},
 cheque:{label:'Cheque simulado',area:'Tesorería',formats:['pdf'],fields:[['lugar','Lugar de emisión','text'],['importe','Importe (€)','money'],['concepto','Concepto / referencia','text']],rows:[]},
 promissory:{label:'Pagaré simulado',area:'Tesorería',formats:['pdf'],fields:[['lugar','Lugar de emisión','text'],['vencimiento','Vencimiento','date'],['importe','Importe (€)','money'],['concepto','Concepto / referencia','text']],rows:[]},
 bill_of_exchange:{label:'Letra de cambio simulada',area:'Tesorería',formats:['pdf'],fields:[['tomador','Tomador ficticio','text'],['lugar','Lugar de emisión','text'],['vencimiento','Vencimiento','date'],['importe','Importe (€)','money'],['concepto','Concepto / referencia','text']],rows:[]},
 transfer:{label:'Justificante de transferencia',area:'Tesorería',formats:['pdf'],fields:[['fechaValor','Fecha de valor','date'],['importe','Importe (€)','money'],['concepto','Concepto / referencia','text']],rows:[]},
 receipt:{label:'Recibo de pago',area:'Tesorería',formats:['pdf'],fields:[['lugar','Lugar de emisión','text'],['importe','Importe (€)','money'],['concepto','Concepto / referencia','text']],rows:[]},
 remittance:{label:'Remesa de recibos simulada',area:'Tesorería',formats:['pdf','xlsx'],fields:[['concepto','Concepto de la remesa','text']],rows:[['Referencia','text'],['Pagador ficticio','text'],['Vencimiento','date'],['Importe (€)','money']]},
 contract:{label:'Contrato de trabajo · ficha de condiciones',area:'Recursos humanos',formats:['pdf','docx'],fields:[['puesto','Puesto','text'],['inicio','Fecha de inicio','date'],['modalidad','Modalidad indicada en el supuesto','text'],['jornada','Jornada y horario','text'],['salario','Retribución bruta mensual (€)','money'],['duracion','Duración / condiciones','text']],rows:[]},
 payroll:{label:'Nómina · datos de devengo y deducción',area:'Recursos humanos',formats:['pdf','xlsx'],fields:[['periodo','Periodo de liquidación','text'],['puesto','Puesto / categoría ficticia','text'],['base','Salario base (€)','money'],['complementos','Complementos (€)','money'],['ss','Cuota trabajador facilitada (€)','money'],['irpf','Retención facilitada (€)','money']],rows:[]},
 suppliers:{label:'Comparativa de ofertas de proveedores',area:'Logística',formats:['pdf','xlsx'],fields:[['producto','Producto o servicio solicitado','text'],['cantidad','Unidades requeridas','qty'],['criterios','Condiciones de selección (sin resolver)','text']],rows:[['Proveedor ficticio','text'],['Precio unitario (€)','money'],['Descuento (%)','percent'],['Transporte (€)','money'],['Entrega (días)','qty'],['Condiciones de pago','text']]},
 inventory:{label:'Ficha de movimientos de almacén',area:'Logística',formats:['pdf','xlsx'],fields:[['producto','Producto / referencia','text'],['inicial','Existencias iniciales (unidades)','qty'],['coste','Coste inicial unitario (€)','money'],['metodo','Método indicado en el supuesto','text']],rows:[['Fecha','date'],['Movimiento','movement'],['Unidades','qty'],['Precio unitario de entrada (€), 0 en salida','money']]},
 complaint:{label:'Reclamación de cliente',area:'Atención al cliente',formats:['pdf','docx'],fields:[['referencia','Referencia del pedido o servicio','text'],['hechos','Hechos comunicados','text'],['solicitud','Petición del cliente','text'],['canal','Canal de recepción','text']],rows:[]},
 register:{label:'Registro de entrada y salida documental',area:'Gestión administrativa',formats:['pdf','xlsx'],fields:[['departamento','Departamento','text'],['periodo','Periodo','text']],rows:[['Fecha','date'],['Entrada / salida','direction'],['Referencia','text'],['Remitente o destinatario ficticio','text'],['Asunto','text']]},
 bank:{label:'Extracto bancario · movimientos',area:'Tesorería',formats:['pdf','xlsx'],fields:[['periodo','Periodo','text'],['saldo','Saldo inicial (€)','signedMoney']],rows:[['Fecha','date'],['Concepto','text'],['Cargo (€)','money'],['Abono (€)','money']]},
 quote:{label:'Presupuesto comercial · partidas',area:'Gestión comercial',formats:['pdf','xlsx','docx'],fields:[['validez','Validez / condiciones','text'],['igic','Tipo IGIC facilitado (%)','percent']],rows:[['Concepto','text'],['Unidades','qty'],['Precio unitario (€)','money'],['Descuento (%)','percent']]},
 order:{label:'Pedido de mercancías',area:'Gestión comercial',formats:['pdf','xlsx'],fields:[['entrega','Fecha prevista de entrega','date'],['pago','Condiciones de pago','text']],rows:[['Referencia','text'],['Descripción','text'],['Unidades','qty'],['Precio unitario (€)','money']]},
 delivery:{label:'Albarán · recepción de mercancías',area:'Logística',formats:['pdf','xlsx'],fields:[['pedido','Referencia del pedido','text'],['incidencias','Observaciones de recepción','text']],rows:[['Referencia','text'],['Descripción','text'],['Unidades pedidas','qty'],['Unidades recibidas','qty']]},
 invoice:{label:'Factura comercial · datos de partidas',area:'Gestión comercial',formats:['pdf','xlsx'],fields:[['pago','Condiciones de pago','text'],['igic','IGIC facilitado (%)','percent']],rows:[['Concepto','text'],['Unidades','qty'],['Precio unitario (€)','money'],['Descuento (%)','percent']]},
 application:{label:'Solicitud administrativa simulada',area:'Gestión administrativa',formats:['pdf','docx'],fields:[['organismo','Organismo ficticio','text'],['asunto','Asunto','text'],['exposicion','Expone','text'],['solicitud','Solicita','text'],['anexos','Relación de anexos','text']],rows:[]},
 spreadsheet:{label:'Hoja de cálculo · datos de trabajo',area:'Ofimática',formats:['xlsx','pdf'],fields:[['tema','Objeto de la hoja','text'],['unidad','Unidad de medida / contexto','text']],rows:[['Concepto','text'],['Cantidad','qty'],['Valor unitario','money'],['Observación','text']]},
 letter:{label:'Comunicación profesional',area:'Gestión administrativa',formats:['pdf','docx'],fields:[['asunto','Asunto','text'],['mensaje','Contenido','text'],['despedida','Cierre','text']],rows:[]}
};
const PRO_FORMAT_MIME={pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
function proDocValue(v,type,label){
 if(type==='text'){if(typeof v!=='string'||!v.trim()||v.trim().length>1500||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error(label+': texto obligatorio (máximo 1500 caracteres).');return v.trim()}
 if(type==='date')return docGenDate(v);
 if(type==='movement'){if(!['Entrada','Salida'].includes(v))throw Error(label+': Entrada o Salida.');return v}
 if(type==='direction'){if(!['Entrada','Salida'].includes(v))throw Error(label+': Entrada o Salida.');return v}
 if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>100000000||type!=='signedMoney'&&v<0||type==='percent'&&v>100||type==='qty'&&!Number.isSafeInteger(v)||type!=='qty'&&Math.abs(v*100-Math.round(v*100))>1e-5)throw Error(label+': número fuera de rango o precisión no válida.');
 return v
}
function proDocNormalize(x,kind=null,format=null){
 if(!x||typeof x!=='object'||Array.isArray(x)||!Object.hasOwn(PRO_DOCS,x.kind))throw Error('Modelo documental no admitido.');
 const t=PRO_DOCS[x.kind];if(kind&&x.kind!==kind||format&&x.format!==format||!t.formats.includes(x.format))throw Error('Modelo o formato distinto del solicitado.');
 const allowed=['kind','format','number','date','issuer','recipient','fields','rows'];if(Object.keys(x).some(k=>!allowed.includes(k)))throw Error('Campos documentales no admitidos.');
 if(!x.fields||typeof x.fields!=='object'||Array.isArray(x.fields)||Object.keys(x.fields).some(k=>!t.fields.some(f=>f[0]===k)))throw Error('Campos del modelo no válidos.');
 const fields={};for(const [k,l,type] of t.fields)fields[k]=proDocValue(x.fields[k],type,l);
 if(!Array.isArray(x.rows)||x.rows.length>(t.rows.length?60:0)||t.rows.length&&!x.rows.length)throw Error('Número de líneas del documento no válido (1–60 cuando proceda).');
 const rows=x.rows.map((r,i)=>{if(!Array.isArray(r)||r.length!==t.rows.length)throw Error('Columnas incorrectas en línea '+(i+1));return r.map((v,j)=>proDocValue(v,t.rows[j][1],t.rows[j][0]))});
 if(x.kind==='loan_schedule'&&(fields.principal<=0||fields.periodos<1||fields.periodos>600||![1,2,4,6,12].includes(fields.frecuencia)))throw Error('Capital, cuotas o frecuencia de pago fuera de rango.');
 if(x.kind==='asset_schedule'&&(fields.coste<=0||fields.residual>fields.coste||fields.vida<1||fields.vida>100||fields.uso<fields.adquisicion))throw Error('Revisa coste, residual, vida útil y fechas del inmovilizado.');
 if(x.kind==='carriage'&&(fields.entrega<fields.carga||rows.some(r=>r[2]<1||r[3]<1)))throw Error('Revisa fechas, bultos y peso de la carta de porte.');
 if(x.kind==='cash_budget'&&rows.some(r=>(r[2]>0)===(r[3]>0)))throw Error('Cada previsión debe representar un cobro o un pago.');
 if(x.kind==='igic_return'&&rows.some(r=>!['repercutido','soportado deducible'].includes(r[1].trim().toLowerCase())))throw Error('Clase IGIC: repercutido o soportado deducible.');
 if(x.kind==='corrective_invoice'&&(fields.fechaOriginal>x.date||fields.original===x.number||!['aumento','disminución'].includes(fields.sentido.trim().toLowerCase())))throw Error('Revisa la referencia, fecha original y sentido de rectificación.');
 if(x.kind==='advance_invoice'&&fields.base<=0)throw Error('La base del anticipo debe ser positiva.');
 if(x.kind==='settlement'&&fields.fin<fields.inicio)throw Error('La finalización no puede preceder al inicio.');
 if(x.kind==='contribution'&&rows.some(r=>r[1]<1||r[1]>31))throw Error('Días de cotización fuera del intervalo didáctico 1–31.');
 if(['promissory','bill_of_exchange'].includes(x.kind)&&fields.vencimiento<x.date)throw Error('El vencimiento no puede preceder a la emisión.');
 if(['cheque','promissory','bill_of_exchange','transfer','receipt'].includes(x.kind)&&fields.importe<=0)throw Error('El importe debe ser positivo.');
 if(x.kind==='remittance'&&(rows.some(r=>r[2]<x.date||r[3]<=0)||new Set(rows.map(r=>r[0])).size!==rows.length))throw Error('Revisa vencimientos, importes y referencias únicas de la remesa.');
 if(x.kind==='bank'&&rows.some(r=>(r[2]>0)===(r[3]>0)))throw Error('Cada movimiento debe tener cargo o abono, no ambos.');
 if(x.kind==='inventory'&&rows.some(r=>r[2]<=0||r[1]==='Salida'&&r[3]!==0))throw Error('Movimiento de almacén no válido.');
 if(x.kind==='inventory'){let balance=fields.inicial;for(const r of rows){balance+=r[1]==='Entrada'?r[2]:-r[2];if(balance<0)throw Error('El movimiento deja existencias negativas.');}}
 if(['bank','inventory','register'].includes(x.kind)&&rows.some((r,i)=>i&&r[0]<rows[i-1][0]))throw Error('Ordena cronológicamente las líneas.');
 return{kind:x.kind,format:x.format,number:docGenText(x.number,'Referencia',40),date:docGenDate(x.date),issuer:docGenText(x.issuer,'Emisor ficticio',90),recipient:docGenText(x.recipient,'Destinatario ficticio',90),fields,rows}
}
function proDocExample(kind,format){
 const t=PRO_DOCS[kind],value=type=>type==='date'?'2026-03-10':type==='text'?'Dato ficticio de ejemplo':type==='movement'||type==='direction'?'Entrada':type==='percent'?7:type==='qty'?10:100;
 const x={kind,format,number:'SIM-001',date:'2026-03-10',issuer:'Empresa Atlántica (ficticia)',recipient:'Destinatario de simulación',fields:Object.fromEntries(t.fields.map(([k,l,y])=>[k,value(y)])),rows:t.rows.length?[t.rows.map(([l,y])=>value(y))]:[]};if(kind==='bank')x.rows[0][3]=0;if(kind==='loan_schedule'){x.fields.frecuencia=12;x.fields.metodo='Francés'}if(kind==='asset_schedule'){x.fields.residual=0;x.fields.metodo='Lineal'}if(kind==='cash_budget')x.rows[0][3]=0;if(kind==='inventory')x.fields.metodo='PMP';if(kind==='igic_return')x.rows[0][1]='repercutido';if(kind==='corrective_invoice'){x.fields.original='SIM-ORIGINAL-001';x.fields.sentido='disminución'}return x
}
const PRO_NOTICE='DOCUMENTO DE SIMULACIÓN DIDÁCTICA · Sin validez oficial, fiscal, laboral o contractual. Datos ficticios. Importes y condiciones facilitados para el ejercicio.';
function proDocDisplay(v,type){return ['money','signedMoney'].includes(type)?new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(v):type==='percent'?String(v).replace('.',',')+' %':String(v)}
function proDocBlocks(x){
 const t=PRO_DOCS[x.kind];return [['Identificación',x.number+' · '+x.date+'\nEmisor: '+x.issuer+'\nDestinatario: '+x.recipient],['Datos del supuesto',t.fields.map(([k,l,y])=>l+': '+proDocDisplay(x.fields[k],y)).join('\n')],...x.rows.map((r,i)=>['Línea '+(i+1),t.rows.map(([l,y],j)=>l+': '+proDocDisplay(r[j],y)).join('\n')]),['Advertencia',PRO_NOTICE]]
}
function proDocXML(v){return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))}
const PRO_XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function proDocWorkbook(x){
 const t=PRO_DOCS[x.kind],rows=[[t.label],[PRO_NOTICE],['Referencia',x.number],['Fecha',x.date],['Emisor',x.issuer],['Destinatario',x.recipient],...t.fields.map(([k,l])=>[l,x.fields[k]]),[],...(t.rows.length?[t.rows.map(f=>f[0]),...x.rows]:[])];
 const cells=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{const a=String.fromCharCode(65+j)+(i+1);return typeof v==='number'?'<c r="'+a+'"><v>'+v+'</v></c>':'<c r="'+a+'" t="inlineStr"><is><t xml:space="preserve">'+proDocXML(v)+'</t></is></c>'}).join('')+'</row>').join('');
 return {
 '[Content_Types].xml':PRO_XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':PRO_XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':PRO_XML+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Datos" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':PRO_XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':PRO_XML+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="38" customWidth="1"/><col min="2" max="6" width="28" customWidth="1"/></cols><sheetData>'+cells+'</sheetData></worksheet>'
 }
}
function proDocWord(x){
 const para=(v,bold=false)=>'<w:p><w:r>'+(bold?'<w:rPr><w:b/></w:rPr>':'')+'<w:t xml:space="preserve">'+proDocXML(v)+'</w:t></w:r></w:p>';
 const content=para(PRO_DOCS[x.kind].label,true)+proDocBlocks(x).map(([h,v])=>para(h,true)+v.split('\n').map(l=>para(l)).join('')).join('');
 return {'[Content_Types].xml':PRO_XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':PRO_XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':PRO_XML+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+content+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'}
}
async function proDocRender(raw){
 const x=proDocNormalize(raw),title=PRO_DOCS[x.kind].label;
 const blob=x.format==='pdf'?(professionalVisualPDF(x)||new Blob([auditPDF(title,proDocBlocks(x))],{type:PRO_FORMAT_MIME.pdf})):new Blob([zip(x.format==='xlsx'?proDocWorkbook(x):proDocWord(x))],{type:PRO_FORMAT_MIME[x.format]});
 const bytes=new Uint8Array(await blob.arrayBuffer());if(!bytes.length||bytes.length>10000000)throw Error('Documento fuera de límite.');
 let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.slice(i,i+8192));const doc={id:uid('doc'),name:safeName(x.number+'-'+title)+'.'+x.format,mime:PRO_FORMAT_MIME[x.format],base64:btoa(bin)};if(!docValid(doc))throw Error('Documento no válido.');return doc
}
function proDocFormatOptions(kind,selected=''){return PRO_DOCS[kind].formats.map(f=>'<option value="'+f+'" '+(f===selected?'selected':'')+'>'+f.toUpperCase()+'</option>').join('')}
function proDocKindOptions(kind='',allowEmpty=false){return (allowEmpty?'<option value="">Sin documento nuevo</option>':'')+Object.entries(PRO_DOCS).map(([k,t])=>'<option value="'+k+'" '+(kind===k?'selected':'')+'>'+esc(t.area+' · '+t.label)+'</option>').join('')}

function proDocRow(kind,row=[]){const t=PRO_DOCS[kind];return '<tr data-pro-row>'+t.rows.map(([label,type],i)=>{const v=row[i]??'';return '<td>'+(type==='text'?'<textarea data-pro-cell rows="2" maxlength="1500" aria-label="'+esc(label)+'">'+esc(v)+'</textarea>':type==='movement'||type==='direction'?'<select data-pro-cell aria-label="'+esc(label)+'">'+['Entrada','Salida'].map(a=>'<option '+(a===v?'selected':'')+'>'+a+'</option>').join('')+'</select>':'<input data-pro-cell aria-label="'+esc(label)+'" type="'+(type==='date'?'date':'number')+'" '+(type==='date'?'':'step="'+(type==='qty'?1:.01)+'"')+' value="'+esc(v)+'">')+'</td>'}).join('')+'<td><button type="button" onclick="this.closest(\'tr\').remove()">Quitar</button></td></tr>'}
function proDocAddRow(kind){const body=$('pro-rows');if(body&&body.children.length<60)body.insertAdjacentHTML('beforeend',proDocRow(kind));else notify('Máximo de 60 líneas.')}
function proDocForm(x){
 const t=PRO_DOCS[x.kind],input=(id,label,v,type)=>'<label>'+esc(label)+(type==='text'?'<textarea id="'+id+'" maxlength="1500" rows="2">'+esc(v)+'</textarea>':type==='movement'||type==='direction'?'<select id="'+id+'">'+['Entrada','Salida'].map(a=>'<option '+(a===v?'selected':'')+'>'+a+'</option>').join('')+'</select>':'<input id="'+id+'" type="'+(type==='date'?'date':'number')+'" '+(type==='date'?'':'step="'+(type==='qty'?1:.01)+'"')+' value="'+esc(v)+'">')+'</label>';
 return '<div class="grid">'+[['number','Referencia'],['issuer','Emisor ficticio'],['recipient','Destinatario ficticio']].map(([k,l])=>'<label>'+l+'<input id="pro-'+k+'" value="'+esc(x[k])+'"></label>').join('')+input('pro-date','Fecha',x.date,'date')+t.fields.map(([k,l,y])=>input('pro-field-'+k,l,x.fields[k],y)).join('')+'</div>'+(t.rows.length?'<h3>Líneas de datos</h3><div class="tablewrap"><table><thead><tr>'+t.rows.map(([l])=>'<th>'+esc(l)+'</th>').join('')+'<th></th></tr></thead><tbody id="pro-rows">'+x.rows.map(r=>proDocRow(x.kind,r)).join('')+'</tbody></table></div><button onclick="proDocAddRow('+js(x.kind)+')">+ Añadir línea</button>':'')
}
function proDocRead(kind,format){const t=PRO_DOCS[kind],parse=(v,y)=>['qty','money','signedMoney','percent'].includes(y)?v.trim()===''?NaN:Number(v.trim()):v.trim(),fields=Object.fromEntries(t.fields.map(([k,l,y])=>[k,parse($('pro-field-'+k).value,y)])),rows=t.rows.length?[...$('pro-rows').querySelectorAll('[data-pro-row]')].map(tr=>[...tr.querySelectorAll('[data-pro-cell]')].map((el,i)=>parse(el.value,t.rows[i][1]))):[];return proDocNormalize({kind,format,number:$('pro-number').value,date:$('pro-date').value,issuer:$('pro-issuer').value,recipient:$('pro-recipient').value,fields,rows})}
let proDocBusy=false;
function proDocModal(kind='contract',format='pdf'){const t=PRO_DOCS[kind];if(!t)return;if(!t.formats.includes(format))format=t.formats[0];modal('Generador documental profesional','<p>Documentos de trabajo ficticios. No introduzcas datos personales, respuestas del alumno ni soluciones docentes. Los modelos no son formularios oficiales. La factura y la nómina de datos no calculan los resultados solicitados.</p><div class="grid"><label>Modelo<select id="pro-kind" onchange="proDocModal(this.value)">'+proDocKindOptions(kind)+'</select></label><label>Formato<select id="pro-format">'+proDocFormatOptions(kind,format)+'</select></label></div>'+proDocForm(proDocExample(kind,format))+'<label>Vincular al ejercicio (opcional)<select id="pro-activity"><option value="">Solo biblioteca</option>'+DB.items.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.title+' · '+q.ra+' / '+q.ce)+'</option>').join('')+'</select></label><label class="pick"><input id="pro-confirm" type="checkbox"> He revisado que el documento contiene únicamente datos de trabajo y no revela la solución.</label><button class="primary" onclick="proDocSave()">Generar, guardar y descargar</button>')}
async function proDocSave(){if(proDocBusy)return;try{if(!$('pro-confirm').checked)throw Error('Confirma la revisión del contenido.');const model=proDocRead($('pro-kind').value,$('pro-format').value),id=$('pro-activity').value;proDocBusy=true;const doc=await proDocRender(model),q=id?item(id):null;if(id&&!q)throw Error('Actividad retirada.');DB.documents.push(doc);if(q){q.documents=[...new Set([...q.documents,doc.id])];q.editorial={...editorialDefaults(),...q.editorial,revisionAccepted:false,originality:false,licenseAccepted:false,thirdParty:[...new Set([...(q.editorial?.thirdParty||[]),'Documento de simulación generado localmente; revisar derechos.'])]}}persist();$('modal').close();render();downloadDoc(doc.id);notify('Documento generado y guardado'+(q?' · vinculado a la actividad':''));}catch(e){notify(e.message)}finally{proDocBusy=false}}
function proDocDraftSpec(r,raw){if(!r.proKind){if(raw?.professionalDocument!=null)throw Error('La fila no solicita documento nuevo.');return null}if(!raw?.professionalDocument)throw Error('Falta el documento profesional solicitado.');return proDocNormalize(raw.professionalDocument,r.proKind,r.proFormat)}
function proDocDraftPrompt(r){return r.proKind?{required:true,template:proDocExample(r.proKind,r.proFormat),fields:PRO_DOCS[r.proKind].fields,columns:PRO_DOCS[r.proKind].rows,instructions:'Incluye professionalDocument como propiedad de cada actividad. Sustituye todos los ejemplos; usa solo datos ficticios necesarios para resolverla, sin soluciones ni rúbricas. No inventes normativa ni documentos oficiales. El documento y el enunciado deben coincidir. Los valores numéricos son números JSON, las fechas YYYY-MM-DD. No incluyas campos adicionales.'}:null}
function proDocDraftCheck(r,x){if(r.proKind){if(!x.proDocument)throw Error('Documento pendiente.');proDocNormalize(x.proDocument,r.proKind,r.proFormat);if(!x.proReviewed)throw Error('Revisa el documento antes de aprobar la actividad.')}else if(x.proDocument)throw Error('Documento no previsto.')}
function proDocDraftModal(id,i){try{if(genBusy)return;const d=genDraft(),r=d.rows.find(x=>x.id===id),x=r.items[i];if(!x.proDocument)throw Error('No hay documento nuevo.');const m=proDocNormalize(x.proDocument,r.proKind,r.proFormat);modal('Revisar documento · '+x.q.title,'<p>'+esc(x.q.prompt)+'</p><p>Comprueba la coherencia con el enunciado y la solución. Si cambias datos, revisa y modifica también la actividad antes de aprobarla.</p>'+proDocForm(m)+'<button onclick="proDocDraftDownload('+js(id)+','+i+')">Descargar vista previa</button><label class="pick"><input id="pro-confirm" type="checkbox"> He revisado los datos; no contiene respuestas ni soluciones que deban permanecer ocultas.</label><button class="primary" onclick="proDocDraftSave('+js(id)+','+i+')">Guardar y confirmar revisión documental</button><button onclick="genReview('+js(id)+')">Volver</button>')}catch(e){notify(e.message)}}
async function proDocDraftDownload(id,i){try{const r=genDraft().rows.find(x=>x.id===id),m=proDocRead(r.proKind,r.proFormat),doc=await proDocRender(m);dl(doc.name,Uint8Array.from(atob(doc.base64),c=>c.charCodeAt(0)),doc.mime)}catch(e){notify(e.message)}}
function proDocDraftSave(id,i){try{if(genBusy||!$('pro-confirm').checked)throw Error('Confirma la revisión documental.');const d=clone(genDraft()),r=d.rows.find(x=>x.id===id),x=r.items[i],m=proDocRead(r.proKind,r.proFormat);if(!same(m,x.proDocument)){x.history.push({at:new Date().toISOString(),reason:'Modificación de documento de trabajo',revision:x.revision,previous:clone(x.q),previousDocument:clone(x.proDocument),method:'manual-documento'});x.revision++;x.approved=false}x.proDocument=m;x.proReviewed=true;DB.generalDraft=d;persist();genReview(id,genPage)}catch(e){notify(e.message)}}

// Deterministic commercial dossier, with teacher-only reference totals.
function proCommercialDossier(raw){
 const ref=docGenText(raw.reference,'Expediente',24),seller=docGenText(raw.seller,'Proveedor',90),buyer=docGenText(raw.buyer,'Cliente',90);
 const date=docGenDate(raw.date),delivery=docGenDate(raw.delivery),payment=docGenDate(raw.payment);
 if(delivery<date||payment<delivery)throw Error('Fechas del expediente incoherentes.');
 const rate=proDocValue(raw.igic,'percent','IGIC');
 if(!Array.isArray(raw.items)||!raw.items.length||raw.items.length>60)throw Error('Se requieren de 1 a 60 partidas.');
 const items=raw.items.map((r,i)=>{
  const name=docGenText(r.name,'Artículo',140),quantity=proDocValue(r.quantity,'qty','Unidades'),price=proDocValue(r.price,'money','Precio'),discount=proDocValue(r.discount,'percent','Descuento');
  if(quantity<1||price<=0)throw Error('Cantidad y precio deben ser positivos.');
  const gross=Math.round(quantity*price*100),net=gross-Math.round(gross*discount/100);
  if(!Number.isSafeInteger(gross)||gross>10000000000)throw Error('Importe excesivo.');
  return {code:'ART-'+String(i+1).padStart(3,'0'),name,quantity,price,discount,gross,net}
 });
 const base=items.reduce((a,r)=>a+r.net,0),tax=Math.round(base*rate/100),total=base+tax;
 if(total<=0||total>10000000000)throw Error('Total del expediente fuera de rango.');
 const make=(kind,suffix,when,fields,rows,issuer=seller,recipient=buyer)=>proDocNormalize({kind,format:'pdf',number:ref+'-'+suffix,date:when,issuer,recipient,fields,rows});
 const lines=items.map(r=>[r.name,r.quantity,r.price,r.discount]);
 const documents=[
  make('quote','PRE',date,{validez:'Según fechas del supuesto',igic:rate},lines),
  make('order','PED',date,{entrega:delivery,pago:'Transferencia el '+payment},items.map(r=>[r.code,r.name,r.quantity,r.price]),buyer,seller),
  make('delivery','ALB',delivery,{pedido:ref+'-PED',incidencias:'Sin incidencias'},items.map(r=>[r.code,r.name,r.quantity,r.quantity])),
  make('invoice','FAC',delivery,{pago:'Transferencia el '+payment,igic:rate},lines),
  make('transfer','TRA',payment,{fechaValor:payment,importe:total/100,concepto:'Pago '+ref+'-FAC'},[],buyer,seller),
  make('bank','EXT',payment,{periodo:payment.slice(0,7),saldo:total/100},[[payment,'Transferencia '+ref+'-FAC',total/100,0]],'Entidad bancaria ficticia',buyer)
 ];
 return {version:1,reference:ref,documents,teacherTotals:{gross:items.reduce((a,r)=>a+r.gross,0)/100,base:base/100,tax:tax/100,total:total/100}}
}

let proDossierBusy=false;
function proDossierRow(r={name:'',quantity:1,price:0,discount:0}){
 return '<tr data-dossier-row>'+[['name','text','Artículo'],['quantity','number','Unidades'],['price','number','Precio'],['discount','number','Descuento']].map(([k,t,l])=>'<td><input data-dossier="'+k+'" aria-label="'+l+'" type="'+t+'" '+(t==='number'?'min="0" step="'+(k==='quantity'?'1':'0.01')+'"':'maxlength="140"')+' value="'+esc(r[k])+'"></td>').join('')+'<td><button onclick="this.closest(\'tr\').remove()">Quitar</button></td></tr>'
}
function proDossierAdd(){const b=$('dossier-rows');if(b.children.length>=60)return notify('Máximo de 60 partidas.');b.insertAdjacentHTML('beforeend',proDossierRow())}
function proDossierModal(fromEditor=false){
 if(proDossierBusy)return;
 const today=new Date().toISOString().slice(0,10),ref='EXP-'+Date.now().toString(36).toUpperCase();
 const field=(k,l,v,t='text')=>'<label>'+l+'<input id="dossier-'+k+'" type="'+t+'" value="'+esc(v)+'" '+(t==='number'?'min="0" max="100" step="0.01"':'')+'></label>';
 modal('Generar expediente comercial','<p>Introduce una sola operación. Studio deriva presupuesto, pedido, albarán, factura, transferencia y extracto. Usa datos ficticios. El pago y el extracto contienen el total calculado: no los entregues si ese importe es una respuesta evaluable.</p><div class="grid">'+field('reference','Referencia',ref)+field('seller','Proveedor ficticio','Suministros de simulación')+field('buyer','Cliente ficticio','Cliente de simulación')+field('date','Fecha de pedido',today,'date')+field('delivery','Fecha de entrega y factura',today,'date')+field('payment','Fecha de pago',today,'date')+field('igic','Tipo IGIC del supuesto (%)',7,'number')+'</div><div class="tablewrap"><table><thead><tr><th>Artículo</th><th>Unidades</th><th>Precio (€)</th><th>Dto. (%)</th><th></th></tr></thead><tbody id="dossier-rows">'+proDossierRow({name:'Material de oficina',quantity:10,price:25,discount:0})+'</tbody></table></div><button onclick="proDossierAdd()">+ Partida</button><h3>Documentos que se incorporarán</h3>'+[['quote','Presupuesto'],['order','Pedido'],['delivery','Albarán'],['invoice','Factura'],['transfer','Transferencia (revela total)'],['bank','Extracto (revela total)']].map(([k,l])=>'<label class="pick"><input type="checkbox" data-dossier-kind="'+k+'" '+(['transfer','bank'].includes(k)?'':'checked')+'>'+l+'</label>').join('')+''+(fromEditor?'':'<details><summary>Generar también actividades contables</summary><div id="dossier-accounting">'+proDossierCurriculumHTML()+'</div></details>')+'<div id="dossier-preview"></div><button onclick="proDossierPreview()">Calcular vista previa docente</button><label class="pick"><input id="dossier-confirm" type="checkbox">He revisado los datos y los documentos seleccionados; no contienen respuestas que deban permanecer ocultas.</label><div class="row"><button class="primary" onclick="proDossierSave('+Boolean(fromEditor)+')">Generar documentos seleccionados</button><button onclick="'+(fromEditor?'editor()':"$('modal').close()")+'">Cancelar</button></div>')
}
function proDossierRead(){
 const val=k=>$('dossier-'+k).value,number=v=>v.trim()===''?NaN:Number(v);
 return proCommercialDossier({reference:val('reference'),seller:val('seller'),buyer:val('buyer'),date:val('date'),delivery:val('delivery'),payment:val('payment'),igic:number(val('igic')),items:[...$('dossier-rows').querySelectorAll('[data-dossier-row]')].map(tr=>{const v=k=>tr.querySelector('[data-dossier="'+k+'"]').value;return {name:v('name'),quantity:number(v('quantity')),price:number(v('price')),discount:number(v('discount'))}})})
}
function proDossierPreview(){try{const d=proDossierRead(),t=d.teacherTotals;$('dossier-preview').innerHTML='<div class="notice"><b>Vista exclusiva del docente</b><p>Bruto: '+esc(proDocDisplay(t.gross,'money'))+' · Base: '+esc(proDocDisplay(t.base,'money'))+' · IGIC: '+esc(proDocDisplay(t.tax,'money'))+' · Total: '+esc(proDocDisplay(t.total,'money'))+'</p></div>'}catch(e){notify(e.message)}}
async function proDossierSave(fromEditor=false){
 if(proDossierBusy||proDocBusy)return;
 try{
  if(!$('dossier-confirm').checked)throw Error('Confirma la revisión documental.');
  const d=proDossierRead(),selected=new Set([...document.querySelectorAll('[data-dossier-kind]:checked')].map(el=>el.dataset.dossierKind)),models=d.documents.filter(x=>selected.has(x.kind));
  if(!models.length&&!(!fromEditor&&$('dossier-create-activities')?.checked))throw Error('Selecciona al menos un documento.');
  const original=fromEditor?edit:null;proDossierBusy=true;
  if(!fromEditor&&$('dossier-create-activities')?.checked){await proDossierCommitActivities(d);return;}
  const docs=[];for(const m of models)docs.push(await proDocRender(m));
  if(fromEditor&&edit!==original)throw Error('La actividad cambió durante la generación.');
  if(new Set(docs.map(x=>x.id)).size!==docs.length||docs.some(x=>DB.documents.some(y=>y.id===x.id)))throw Error('Identificadores documentales duplicados.');
  DB.documents.push(...docs);
  if(original){original.documents=[...new Set([...original.documents,...docs.map(x=>x.id)])];original.editorial={...editorialDefaults(),...original.editorial,revisionAccepted:false,originality:false,licenseAccepted:false,thirdParty:[...new Set([...(original.editorial?.thirdParty||[]),'Expediente comercial de simulación generado localmente.'])]}}
  persist();if(fromEditor)editor();else{$('modal').close();render()}notify(docs.length+' documentos generados'+(fromEditor?' y vinculados al borrador de actividad':' e incorporados a la biblioteca')+'.');
 }catch(e){notify(e.message)}finally{proDossierBusy=false}
}

// Purchase and settlement sequence; movement-only balance, no opening balances.
function proDossierAccounting(d){
 const t=d.teacherTotals, cents=v=>Math.round(v*100),base=cents(t.base),tax=cents(t.tax),total=cents(t.total);
 if(![base,tax,total].every(Number.isSafeInteger)||base<=0||tax<0||base+tax!==total)throw Error('Totales contables incoherentes.');
 const invoice=d.documents.find(x=>x.kind==='invoice'),payment=d.documents.find(x=>x.kind==='transfer');
 if(!invoice||!payment||cents(payment.fields.importe)!==total)throw Error('Documentos contables incoherentes.');
 const purchase=[['600',base,0],['4727',tax,0],['400',0,total]].filter(r=>r[1]||r[2]);
 const settlement=[['400',total,0],['572',0,total]];
 const steps=[{title:'Compra de mercaderías a crédito',date:invoice.date,documentKinds:['invoice'],lines:purchase},{title:'Pago al proveedor por transferencia',date:payment.date,documentKinds:['transfer','bank'],lines:settlement}];
 const balances=new Map();
 for(const step of steps){if(step.lines.reduce((a,r)=>a+r[1]-r[2],0)!==0)throw Error('Asiento descuadrado.');for(const [code,debit,credit] of step.lines){const b=balances.get(code)||{debit:0,credit:0};b.debit+=debit;b.credit+=credit;balances.set(code,b)}}
 const ledger=[...balances].sort(([a],[b])=>a.localeCompare(b)).map(([account,b])=>({account,debit:b.debit,credit:b.credit,debitBalance:Math.max(0,b.debit-b.credit),creditBalance:Math.max(0,b.credit-b.debit)}));
 const totals=ledger.reduce((a,b)=>({debit:a.debit+b.debit,credit:a.credit+b.credit,debitBalance:a.debitBalance+b.debitBalance,creditBalance:a.creditBalance+b.creditBalance}),{debit:0,credit:0,debitBalance:0,creditBalance:0});
 return {steps,ledger,totals,scope:'Movimientos de la operación; no incluye saldos iniciales ni representa un balance completo de empresa.'}
}

// Convert the validated commercial operation into existing Studio activity types.
function proDossierSteps(d,selected=['purchase','payment','ledger','trial_balance']){
 const m=proDossierAccounting(d),allowed=['purchase','payment','ledger','trial_balance'];
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(k=>!allowed.includes(k)))throw Error('Selecciona actividades contables válidas.');
 const field=(label,n)=>({label,kind:'number',correct:n/100,tolerance:.01});
 const names={'400':'Proveedores','4727':'IGIC soportado','572':'Bancos','600':'Compras de mercaderías'};
 const ledger=m.ledger.flatMap(a=>[['Debe',a.debit],['Haber',a.credit],['Saldo deudor',a.debitBalance],['Saldo acreedor',a.creditBalance]].map(([l,n])=>field(a.account+' · '+names[a.account]+' | '+l,n)));
 const trial=[...m.ledger.map(a=>({...a,label:a.account+' · '+names[a.account]})),{...m.totals,label:'TOTAL'}].flatMap(a=>[['Sumas Debe',a.debit],['Sumas Haber',a.credit],['Saldo deudor',a.debitBalance],['Saldo acreedor',a.creditBalance]].map(([l,n])=>field(a.label+' | '+l,n)));
 const steps=[
 {key:'purchase',type:'journal',...m.steps[0],prompt:'Registra la compra de mercaderías a crédito según la factura '+d.reference+'-FAC. El IGIC facilitado es íntegramente deducible en este supuesto.',feedback:'Registra la base neta en compras y, cuando proceda, el IGIC soportado; reconoce la deuda con el proveedor.'},
 {key:'payment',type:'journal',...m.steps[1],prompt:'Registra el pago al proveedor de la factura '+d.reference+'-FAC según el justificante de transferencia.',feedback:'Cancela la deuda con proveedores mediante un abono a bancos.'},
 {key:'ledger',type:'ledger',title:'Libro mayor de la operación',prompt:'Completa las sumas y saldos de las cuentas de la compra y su pago. No incluyas saldos iniciales.',feedback:'Acumula los cargos y abonos de las dos operaciones y calcula su diferencia.',fields:ledger,documentKinds:['invoice','transfer']},
 {key:'trial_balance',type:'trial_balance',title:'Balance de comprobación de movimientos',prompt:'Elabora el balance parcial de sumas y saldos de la compra y el pago, sin saldos iniciales.',feedback:'Comprueba que las sumas del Debe y Haber coincidan, y que también cuadren las columnas de saldos.',fields:trial,documentKinds:['invoice','transfer']}
 ];
 return steps.filter(s=>selected.includes(s.key))
}
function proDossierActivities(d,p,u,author,criteria,id,selected,difficulty='media'){
 if(!author?.trim()||!['baja','media','alta'].includes(difficulty))throw Error('Autoría o dificultad no válida.');
 const steps=proDossierSteps(d,selected),model={company:d.documents.find(x=>x.kind==='invoice').recipient,month:d.documents.find(x=>x.kind==='invoice').date.slice(0,7),tax:d.documents.find(x=>x.kind==='invoice').fields.igic,steps};
 for(const step of steps)if(!cycleCompatible(p,u,step.type).includes(criteria[step.title]||criteria[step.type]))throw Error('Selecciona un CE compatible para '+step.title);
 const activities=cycleItems(model,p,u,author,criteria,id);
 activities.forEach(q=>{q.caseTitle='Expediente comercial · '+d.reference;q.caseIntro='Empresa compradora ficticia: '+model.company+'. Compra de mercaderías a crédito y pago por transferencia. IGIC íntegramente deducible en el supuesto. Solo movimientos del expediente, sin saldos iniciales.';q.difficulty=difficulty;q.hints=[]});
 return {activities,steps}
}

function proDossierCurriculumHTML(planId='',unitId=''){
 const plans=DB.plans.filter(p=>planValid(p)&&p.curriculum.catalogId&&['0441','0654','0650'].includes(p.moduleCode)),p=plans.find(x=>x.id===planId)||plans[0],u=p?.units.find(x=>x.id===unitId)||p?.units[0];
 if(!p||!u)return '<p>Se requiere una programación contable validada y una unidad con criterios.</p>';
 const opt=(v,l,selected)=>'<option value="'+esc(v)+'" '+(selected?'selected':'')+'>'+esc(l)+'</option>';
 return '<label class="pick"><input type="checkbox" id="dossier-create-activities"> Crear expediente de actividades además de documentos</label><label>Programación<select id="dossier-plan" onchange="proDossierRefresh(this.value)">'+plans.map(x=>opt(x.id,x.moduleName+' · '+x.group,x.id===p.id)).join('')+'</select></label><label>Unidad<select id="dossier-unit" onchange="proDossierRefresh('+js(p.id)+',this.value)">'+p.units.map(x=>opt(x.id,x.title,x.id===u.id)).join('')+'</select></label><label>Autoría<input id="dossier-author" value="'+esc(SETTINGS.teacherName||'')+'"></label><label>Dificultad<select id="dossier-difficulty">'+['baja','media','alta'].map(x=>opt(x,x,x==='media')).join('')+'</select></label>'+[['purchase','journal','Compra'],['payment','journal','Pago'],['ledger','ledger','Libro mayor'],['trial_balance','trial_balance','Balance de comprobación']].map(([key,type,title])=>{const compatible=cycleCompatible(p,u,type);return '<div class="step"><label class="pick"><input type="checkbox" data-dossier-step="'+key+'" '+(compatible.length?'checked':'disabled')+'>'+title+'</label><label>RA / CE<select id="dossier-ce-'+key+'"><option value="">Seleccionar…</option>'+compatible.map(k=>opt(k,k,false)).join('')+'</select></label></div>'}).join('')+'<p class="muted">En este modo se adjuntan únicamente los justificantes necesarios a cada actividad. La selección de documentos de arriba se utiliza solo en el modo documental.</p><h3>Generación por lotes</h3><div class="grid"><label>Entrenamiento (expedientes)<input id="dossier-training" type="number" min="0" max="25" step="1" value="1"></label><label>Práctica guiada (expedientes)<input id="dossier-guided" type="number" min="0" max="25" step="1" value="0"></label><label>Portafolio evaluable (expedientes)<input id="dossier-assessment" type="number" min="0" max="25" step="1" value="0"></label><label>Prueba objetiva (expedientes)<input id="dossier-exam" type="number" min="0" max="25" step="1" value="0"></label></div><p class="muted">Cada expediente contiene las actividades marcadas. Máximo 25 expedientes por lote. Las variantes modifican cantidades y precios; se rechazan soluciones repetidas. La generación por fases no crea todavía instrumentos.</p>'
}
function proDossierRefresh(planId,unitId=''){const el=$('dossier-accounting');el.innerHTML=proDossierCurriculumHTML(planId,unitId);if($('dossier-create-activities'))$('dossier-create-activities').checked=true}
async function proDossierCommitActivities(d){
 const p=planFor($('dossier-plan').value),u=p?.units.find(x=>x.id===$('dossier-unit').value);
 if(!p||!u||!planValid(p)||!p.curriculum.catalogId)throw Error('Programación o unidad inválida.');
 const revision=p.revision,author=$('dossier-author').value.trim(),difficulty=$('dossier-difficulty').value;
 const selected=[...document.querySelectorAll('[data-dossier-step]:checked')].map(e=>e.dataset.dossierStep),steps=proDossierSteps(d,selected),criteria={};
 for(const step of steps){const ce=$('dossier-ce-'+step.key).value;if(!cycleCompatible(p,u,step.type).includes(ce))throw Error('Selecciona RA/CE para '+step.title);criteria[step.title]=ce;criteria[step.type]=ce}

 const phases=['training','guided','assessment','exam'],counts=Object.fromEntries(phases.map(k=>[k,$('dossier-'+k).value.trim()===''?NaN:Number($('dossier-'+k).value)]));
 const batch=proDossierBatch(d,counts,selected,difficulty,new Set(DB.items.filter(q=>q.moduleCode===p.moduleCode&&['journal','ledger','trial_balance'].includes(q.type)).map(proDossierFingerprint)));
 const all=[],documents=[],seen=new Set(DB.items.map(q=>q.id)),docSeen=new Set(DB.documents.map(x=>x.id)),titles=new Set(DB.items.map(q=>q.caseTitle).filter(Boolean));
 for(const b of batch){
  const id=uid('exp'),result=proDossierActivities(b.dossier,p,u,author,criteria,id,selected,difficulty);
  if(titles.has(result.activities[0].caseTitle))throw Error('La referencia de expediente ya existe.');
  titles.add(result.activities[0].caseTitle);
  const kinds=new Set(result.steps.flatMap(x=>x.documentKinds)),models=b.dossier.documents.filter(x=>kinds.has(x.kind)),byKind=new Map();
  for(const m of models){const doc=await proDocRender(m);if(docSeen.has(doc.id))throw Error('Identificador documental duplicado.');docSeen.add(doc.id);documents.push(doc);byKind.set(m.kind,doc.id)}
  for(let i=0;i<result.activities.length;i++){
   const q=result.activities[i];q.documents=result.steps[i].documentKinds.map(k=>byKind.get(k)).filter(Boolean);q.generationPhase=b.phase;q.dossierPlanId=p.id;q.dossierUnitId=u.id;
   if(['training','guided'].includes(b.phase))q.hints=['Identifica las cuentas y distingue cargos y abonos.'];
   const errors=[...validate(q),...catalogueResourceErrors(q)];if(errors.length)throw Error(q.title+': '+errors.join('; '));
   if(seen.has(q.id))throw Error('Identificador de actividad duplicado.');seen.add(q.id);all.push(q)
  }
  if(caseErrors({id,items:result.activities}).length)throw Error('Expediente no válido.');
 }
 if(planFor(p.id)?.revision!==revision)throw Error('La programación cambió durante la generación.');
 const trained=new Set(all.filter(q=>['training','guided'].includes(q.generationPhase)).map(q=>q.ra+' · '+q.ce));
 for(const q of all.filter(q=>['assessment','exam'].includes(q.generationPhase)))if(!trained.has(q.ra+' · '+q.ce))throw Error('Falta entrenamiento en el lote para '+q.ra+' · '+q.ce);
 if(all.some(q=>DB.items.some(x=>x.id===q.id||x.caseTitle===q.caseTitle))||documents.some(x=>DB.documents.some(y=>y.id===x.id)))throw Error('Conflicto de identificadores.');
 const setId=uid('dossier-set');all.forEach(q=>q.generationSet=setId);
 const rows=phases.flatMap(phase=>{const items=all.filter(q=>q.generationPhase===phase);return items.length?[{phase,count:items.length,ids:items.map(q=>q.id),key:'Expedientes',type:'journal',difficulty,history:[],activityHistory:[],documentModels:[]}]:[]});
 DB.generalSets=Array.isArray(DB.generalSets)?DB.generalSets:[];DB.generalSets.push({id:setId,title:u.title+' · Expedientes comerciales',moduleCode:p.moduleCode,planId:p.id,unitId:u.id,author,wizard:{selection:Object.fromEntries(rows.map(r=>[r.phase,r.count])),penalty:0,minutes:0,instructions:'Resuelve los expedientes en el orden establecido. Consulta los documentos de cada actividad.'},rows,dossierBatch:true});
 DB.items.push(...all);DB.documents.push(...documents);persist();$('modal').close();go('bank');notify(batch.length+' expedientes, '+all.length+' actividades y '+documents.length+' documentos incorporados. Revisa las declaraciones editoriales.');
}
function proDossierFingerprint(q){
 const cents=n=>Math.round(n*100);
 if(q.type==='journal')return JSON.stringify(['journal',(q.data?.accepted?.[0]||[]).map(r=>[r[0],cents(r[1]),cents(r[2])]).sort((a,b)=>a[0].localeCompare(b[0]))]);
 return JSON.stringify([q.type,(q.data?.fields||[]).map(f=>[f.label,cents(f.correct)]).sort((a,b)=>a[0].localeCompare(b[0]))])
}
function proDossierBatch(template,counts,selected,difficulty,previous=new Set()){
 const phases=['training','guided','assessment','exam'],total=phases.reduce((n,k)=>n+counts[k],0);
 if(!phases.every(k=>Number.isInteger(counts[k])&&counts[k]>=0&&counts[k]<=25)||total<1||total>25)throw Error('Selecciona de 1 a 25 expedientes por lote.');
 if(counts.assessment+counts.exam>0&&counts.training+counts.guided===0)throw Error('Incluye expedientes de entrenamiento o práctica guiada en el lote evaluable.');
 if(!['baja','media','alta'].includes(difficulty))throw Error('Dificultad inválida.');
 const invoice=template.documents.find(x=>x.kind==='invoice'),order=template.documents.find(x=>x.kind==='order'),payment=template.documents.find(x=>x.kind==='transfer');
 const seen=new Set(previous),batch=[];let serial=0;
 for(const phase of phases)for(let i=0;i<counts[phase];i++){
  let found=false;
  for(let attempt=0;attempt<250;attempt++){
   const n=serial++,suffix='-'+String(n+1).padStart(3,'0'),ref=total===1&&n===0?template.reference:template.reference.slice(0,24-suffix.length)+suffix;
   const d=n===0&&total===1?template:proCommercialDossier({reference:ref,seller:invoice.issuer,buyer:invoice.recipient,date:order.date,delivery:invoice.date,payment:payment.date,igic:invoice.fields.igic,items:invoice.rows.map((r,j)=>({name:r[0],quantity:r[1]+(n+1)*(difficulty==='alta'?3:1)+j,price:Math.round((r[2]+(n+1)*(j+1)*.17)*100)/100,discount:r[3]}))});
   const steps=proDossierSteps(d,selected),keys=steps.map(s=>proDossierFingerprint({type:s.type,data:s.type==='journal'?{accepted:[s.lines.map(([a,b,c])=>[a,b/100,c/100])]}:{fields:s.fields}}));
   if(keys.some(k=>seen.has(k))||new Set(keys).size!==keys.length)continue;
   keys.forEach(k=>seen.add(k));batch.push({phase,dossier:d});found=true;break
  }
  if(!found)throw Error('No se pudo generar una variante sin soluciones repetidas. Cambia los datos iniciales.')
 }
 return batch
}
