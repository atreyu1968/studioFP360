// Professional PDF layouts. Source documents intentionally omit assessed results.
function professionalVisualPDF(x){
 if(['loan_schedule','asset_schedule','inventory','suppliers','carriage','cash_budget'].includes(x.kind))return professionalOperationsPDF(x);
 if(['igic_return','withholding_return','corporation_tax','corrective_invoice','advance_invoice'].includes(x.kind))return professionalFiscalPDF(x);
 if(['payroll','contract','settlement'].includes(x.kind))return professionalHRPDF(x);
 if(['cheque','promissory','bill_of_exchange','transfer','receipt'].includes(x.kind))return professionalPaymentPDF(x);
 const {PDFCanvas,makePdf}=accountingDocumentEngine;
 const t=PRO_DOCS[x.kind],titles={invoice:'FACTURA COMERCIAL',quote:'PRESUPUESTO',bank:'EXTRACTO DE CUENTA',order:'PEDIDO',delivery:'ALBARÁN DE ENTREGA',remittance:'REMESA DE RECIBOS',contribution:'DATOS DE COTIZACIÓN'};
 if(!Object.hasOwn(titles,x.kind))return null;
 const colors=x.kind==='bank'?[.04,.34,.36]:[.12,.24,.38],pages=[];
 const split=(value,max)=>{const a=[];for(const word of String(value).split(/\s+/)){let rest=word;while(rest.length>max){a.push(rest.slice(0,max));rest=rest.slice(max)}if(rest){if(a.length&&a.at(-1).length+rest.length+1<=max)a[a.length-1]+=' '+rest;else a.push(rest)}}return a.length?a:['']};
 let c,y;
 function page(){c=new PDFCanvas();pages.push(c);c.rect(36,738,523,66,colors);c.text(48,775,titles[x.kind],21,true,[1,1,1]);c.text(48,750,'DOCUMENTO DIDÁCTICO · SIN VALIDEZ OFICIAL',9,true,[1,1,1]);c.text(36,716,'Referencia: '+x.number,10,true);c.rightText(558,716,'Fecha: '+x.date.split('-').reverse().join('/'),10);
 c.text(36,691,x.kind==='bank'?'ENTIDAD FICTICIA':x.kind==='contribution'?'EMPRESA FICTICIA':'EMISOR / PROVEEDOR',9,true);c.text(306,691,x.kind==='bank'?'TITULAR FICTICIO':x.kind==='contribution'?'DESTINATARIO FICTICIO':'DESTINATARIO / CLIENTE',9,true);
 split(x.issuer,37).forEach((l,i)=>c.text(36,674-i*13,l,10));split(x.recipient,37).forEach((l,i)=>c.text(306,674-i*13,l,10));y=615;
 c.line(36,64,523);c.text(36,46,'Simulación educativa · datos ficticios · sin validez comercial, bancaria o fiscal.',9,true);c.rightText(558,30,'AulaFP360 Studio · página '+pages.length,8)}
 function need(h){if(y-h<82)page()}
 function field(label,value){const lines=split(value,78);for(let i=0;i<lines.length;i++){need(i===0?36:14);if(i===0){c.text(36,y,label,9,true);y-=15}c.text(36,y,lines[i],10);y-=14}y-=6}
 page();for(const [k,l,type] of t.fields)field(l,proDocDisplay(x.fields[k],type));
 const widths=x.kind==='contribution'?[220,55,124,124]:x.kind==='remittance'?[105,220,90,108]:x.kind==='bank'?[80,247,98,98]:x.kind==='delivery'||x.kind==='order'?[100,223,100,100]:[235,65,112,111];
 const labels=x.kind==='contribution'?['Trabajador ficticio','Días','Base común (€)','Base profesional (€)']:x.kind==='remittance'?['Referencia','Pagador ficticio','Vencimiento','Importe (€)']:x.kind==='bank'?['Fecha','Concepto','Cargo (€)','Abono (€)']:x.kind==='delivery'?['Referencia','Descripción','Uds. pedidas','Uds. recibidas']:x.kind==='order'?['Referencia','Descripción','Unidades','Precio unit.']:['Concepto','Unidades','Precio unit.','Descuento'];
 function tableHead(){need(29);c.rect(36,y-20,523,24,colors);let left=36;labels.forEach((l,i)=>{c.text(left+5,y-11,l,9,true,[1,1,1]);left+=widths[i]});y-=24}
 tableHead();
 x.rows.forEach((row,index)=>{const lines=row.map((v,i)=>split(proDocDisplay(v,t.rows[i][1]),Math.floor((widths[i]-12)/5.5)));const n=Math.max(...lines.map(a=>a.length));let offset=0;
 while(offset<n){let fit=Math.floor((y-86)/13);if(fit<1){page();tableHead();fit=Math.floor((y-86)/13)}const count=Math.min(n-offset,fit),h=count*13+3;
 if(index%2===0)c.rect(36,y-h,523,h,[.95,.97,.98]);let left=36;lines.forEach((ls,i)=>{ls.slice(offset,offset+count).forEach((l,j)=>c.text(left+5,y-12-j*13,l,9));left+=widths[i]});y-=h;c.line(36,y,523);offset+=count;if(offset<n){page();tableHead()}}});
 need(36);y-=14;c.text(36,y,'Datos de partida para resolver el ejercicio.',10,true);y-=14;c.text(36,y,'Los resultados que deba obtener el alumnado no se imprimen.',9);
 return makePdf(pages,x.number)
}

function professionalPaymentPDF(x){
 const {PDFCanvas,makePdf}=accountingDocumentEngine;
 const meta={
 cheque:['CHEQUE','Librador ficticio','Beneficiario ficticio','Lugar de emisión'],
 promissory:['PAGARÉ','Firmante / emisor ficticio','Beneficiario ficticio','Lugar de emisión'],
 bill_of_exchange:['LETRA DE CAMBIO','Librador ficticio','Librado ficticio','Lugar de emisión'],
 transfer:['JUSTIFICANTE DE TRANSFERENCIA','Ordenante ficticio','Beneficiario ficticio','Fecha de valor'],
 receipt:['RECIBO DE PAGO','Perceptor ficticio','Pagador ficticio','Lugar de emisión']
 }[x.kind];
 if(!meta)return null;
 const colors=x.kind==='transfer'?[.04,.34,.36]:x.kind==='promissory'||x.kind==='bill_of_exchange'?[.35,.30,.21]:[.12,.24,.38];
 const pages=[];let c,y;
 const split=(v,n)=>{let a=[];for(const w of String(v).split(/\s+/)){let r=w;while(r.length>n){a.push(r.slice(0,n));r=r.slice(n)}if(r){if(a.length&&a.at(-1).length+r.length+1<=n)a[a.length-1]+=' '+r;else a.push(r)}}return a.length?a:['']};
 const date=v=>v.split('-').reverse().join('/');
 function page(){c=new PDFCanvas();pages.push(c);c.rect(36,738,523,66,colors);c.text(48,775,meta[0],20,true,[1,1,1]);c.text(48,750,'SIMULACIÓN DIDÁCTICA · NO NEGOCIABLE',10,true,[1,1,1]);c.text(36,716,'Referencia: '+x.number,10,true);c.rightText(558,716,'Emisión: '+date(x.date),10);
 c.rect(36,642,523,58,[.93,.95,.97]);c.text(48,681,'IMPORTE DE LA OPERACIÓN',9,true);c.text(48,654,proDocDisplay(x.fields.importe,'money'),20,true,colors);
 c.line(36,64,523);c.text(36,47,'SIN VALIDEZ BANCARIA, COMERCIAL NI CONTRACTUAL · DATOS FICTICIOS',9,true,[.55,.18,.18]);c.rightText(558,30,'AulaFP360 Studio · página '+pages.length,8);y=618}
 function field(label,value){let lines=split(value,78);for(let i=0;i<lines.length;i++){if(y<(i===0?122:96))page();if(i===0){c.text(36,y,label.toUpperCase(),9,true,colors);y-=16}c.text(36,y,lines[i],11);y-=15}c.line(36,y+3,523);y-=13}
 page();field(meta[1],x.issuer);field(meta[2],x.recipient);
 if(x.kind==='bill_of_exchange')field('Tomador ficticio',x.fields.tomador);
 if(x.fields.lugar!==undefined)field('Lugar de emisión',x.fields.lugar);
 if(x.fields.vencimiento!==undefined)field('Vencimiento',date(x.fields.vencimiento));
 if(x.fields.fechaValor!==undefined)field('Fecha de valor',date(x.fields.fechaValor));
 field('Concepto / referencia',x.fields.concepto);
 if(x.kind!=='transfer'){if(y<166)page();c.rect(36,y-58,523,58,[.96,.97,.98]);c.text(48,y-18,'Zona de firma / aceptación (sin firma real)',9,true);c.text(48,y-42,'NO UTILIZABLE COMO INSTRUMENTO DE PAGO',10,true,[.55,.18,.18]);}
 return makePdf(pages,x.number)
}

function professionalHRPDF(x){
 const {PDFCanvas,makePdf}=accountingDocumentEngine,ink=[.14,.27,.39],pale=[.92,.95,.97],pages=[];
 const title={payroll:'RECIBO SALARIAL · DATOS DE PARTIDA',contract:'CONTRATO · FICHA DE CONDICIONES',settlement:'LIQUIDACIÓN Y FINIQUITO'}[x.kind];
 const split=(v,n)=>{let a=[];for(const w of String(v).split(/\s+/)){let r=w;while(r.length>n){a.push(r.slice(0,n));r=r.slice(n)}if(r){if(a.length&&a.at(-1).length+r.length+1<=n)a[a.length-1]+=' '+r;else a.push(r)}}return a.length?a:['']};
 const date=v=>v.split('-').reverse().join('/');
 let c,y;
 function page(){c=new PDFCanvas();pages.push(c);c.rect(36,750,523,54,ink);c.text(46,778,title,16,true,[1,1,1]);c.text(46,760,'MODELO DIDÁCTICO · NO OFICIAL · DATOS FICTICIOS',9,true,[1,1,1]);c.text(36,727,'Referencia: '+x.number,10,true);c.rightText(558,727,date(x.date),10);
 c.text(36,704,'EMPRESA FICTICIA',9,true);c.text(306,704,'TRABAJADOR/A FICTICIO/A',9,true);split(x.issuer,37).forEach((l,i)=>c.text(36,688-i*13,l,10));split(x.recipient,37).forEach((l,i)=>c.text(306,688-i*13,l,10));y=635;
 c.line(36,64,523);c.text(36,47,'SIN VALIDEZ LABORAL NI CONTRACTUAL · NO ACREDITA PAGO NI COTIZACIÓN',8.5,true,[.55,.18,.18]);c.rightText(558,30,'AulaFP360 Studio · página '+pages.length,8)}
 function need(n){if(y-n<82)page()}
 function section(label){need(58);c.rect(36,y-20,523,23,ink);c.text(44,y-12,label,10,true,[1,1,1]);y-=27}
 function row(label,value,type='text'){const lines=split(type==='date'?date(value):proDocDisplay(value,type),type==='money'?30:52);let offset=0;while(offset<lines.length){need(34);const count=Math.min(lines.length-offset,Math.max(1,Math.floor((y-86)/14))),h=count*14+8;c.rect(36,y-h,523,h,pale);c.text(43,y-13,offset?'(continuación)':label,9,true);lines.slice(offset,offset+count).forEach((l,i)=>c.text(265,y-13-i*14,l,10));y-=h;c.line(36,y,523);offset+=count}}
 function blankResult(label){need(30);c.text(43,y-13,label,10,true);c.line(300,y-17,250);y-=26}
 const f=x.fields;page();
 if(x.kind==='payroll'){section('I. IDENTIFICACIÓN DEL PERIODO');row('Periodo',f.periodo);row('Categoría profesional',f.puesto);section('II. DEVENGOS');row('Salario base',f.base,'money');row('Complementos',f.complementos,'money');blankResult('Total devengado · a calcular');section('III. DEDUCCIONES');row('Cuota trabajador facilitada',f.ss,'money');row('Retención facilitada',f.irpf,'money');blankResult('Total deducciones · a calcular');blankResult('Líquido a percibir · a calcular')}
 else if(x.kind==='contract'){section('I. CONDICIONES DEL PUESTO');row('Puesto',f.puesto);row('Inicio',f.inicio,'date');row('Modalidad indicada',f.modalidad);row('Jornada y horario',f.jornada);row('Retribución mensual bruta',f.salario,'money');section('II. DURACIÓN Y CONDICIONES');row('Condiciones del supuesto',f.duracion);need(55);c.text(36,y-12,'Ficha informativa: no constituye contrato de trabajo.',10,true);y-=30}
 else{section('I. DATOS DE FINALIZACIÓN');row('Inicio',f.inicio,'date');row('Finalización',f.fin,'date');row('Motivo indicado',f.motivo);row('Periodo pendiente',f.periodo);section('II. DEVENGOS FACILITADOS');row('Salarios pendientes',f.salario,'money');row('Vacaciones pendientes',f.vacaciones,'money');row('Pagas extraordinarias',f.extras,'money');row('Otros devengos',f.otros,'money');blankResult('Total devengado · a calcular');section('III. DEDUCCIONES');row('Deducciones facilitadas',f.deducciones,'money');blankResult('Líquido pendiente · a calcular')}
 return makePdf(pages,x.number)
}

function professionalFiscalPDF(x){
 const {PDFCanvas,makePdf}=accountingDocumentEngine,ink=[.18,.32,.28],pale=[.93,.96,.94],pages=[];
 const title={igic_return:'LIQUIDACIÓN DIDÁCTICA DE IGIC',withholding_return:'LIQUIDACIÓN DE RETENCIONES',corporation_tax:'IMPUESTO SOBRE SOCIEDADES',corrective_invoice:'FACTURA RECTIFICATIVA',advance_invoice:'FACTURA DE ANTICIPO'}[x.kind];
 const split=(v,n)=>{let a=[];for(const w of String(v).split(/\s+/)){let r=w;while(r.length>n){a.push(r.slice(0,n));r=r.slice(n)}if(r){if(a.length&&a.at(-1).length+r.length+1<=n)a[a.length-1]+=' '+r;else a.push(r)}}return a.length?a:['']};
 let c,y,sectionName='';
 function page(){c=new PDFCanvas();pages.push(c);c.rect(36,750,523,54,ink);c.text(46,778,title,18,true,[1,1,1]);c.text(46,760,'SIMULACIÓN DIDÁCTICA · NO ES UN MODELO OFICIAL',9,true,[1,1,1]);c.text(36,727,'Referencia: '+x.number,10,true);c.rightText(558,727,x.date.split('-').reverse().join('/'),10);
 c.text(36,703,'DECLARANTE / EMISOR FICTICIO',9,true);c.text(306,703,'DESTINATARIO FICTICIO',9,true);split(x.issuer,37).forEach((l,i)=>c.text(36,687-i*13,l,10));split(x.recipient,37).forEach((l,i)=>c.text(306,687-i*13,l,10));y=635;
 c.line(36,64,523);c.text(36,47,'SIN VALIDEZ FISCAL · NO PRESENTAR ANTE LA ADMINISTRACIÓN TRIBUTARIA',9,true,[.55,.18,.18]);c.rightText(558,30,'AulaFP360 Studio · página '+pages.length,8)}
 function bar(label){c.rect(36,y-20,523,23,ink);c.text(44,y-12,label,10,true,[1,1,1]);y-=27}
 function need(h){if(y-h<82){page();if(sectionName)bar(sectionName+' (continuación)')}}
 function section(label){sectionName='';need(56);sectionName=label;bar(label)}
 function row(label,value,type='text'){const v=type==='date'?value.split('-').reverse().join('/'):proDocDisplay(value,type),lines=split(v,44),labels=split(label,35);let offset=0,n=Math.max(lines.length,labels.length);
 while(offset<n){need(32);const count=Math.min(n-offset,Math.max(1,Math.floor((y-86)/14))),h=count*14+8;c.rect(36,y-h,523,h,pale);labels.slice(offset,offset+count).forEach((l,i)=>c.text(43,y-13-i*14,l,9,true));lines.slice(offset,offset+count).forEach((l,i)=>c.text(288,y-13-i*14,l,10));y-=h;c.line(36,y,523);offset+=count}}
 function result(label){need(34);c.rect(36,y-26,523,26,[.96,.97,.96]);c.text(43,y-17,label,10,true);c.rect(405,y-22,145,18,[1,1,1]);c.line(405,y-22,145);y-=29}
 function entries(){x.rows.forEach((r,i)=>{need(60);c.text(43,y-12,'OPERACIÓN '+String(i+1).padStart(2,'0'),10,true,ink);y-=19;PRO_DOCS[x.kind].rows.forEach(([label,type],j)=>row(label,r[j],type));y-=7})}
 page();const f=x.fields;
 if(x.kind==='igic_return'){section('A. PERIODO Y DATOS FACILITADOS');row('Periodo',f.periodo);row('Saldo anterior disponible',f.compensacion,'money');row('Otros ajustes facilitados',f.ajustes,'signedMoney');section('B. OPERACIONES');entries();section('C. LIQUIDACIÓN A CALCULAR');result('Total cuotas repercutidas');result('Total cuotas soportadas deducibles');result('Diferencia de cuotas');result('Resultado según el supuesto')}
 else if(x.kind==='withholding_return'){section('A. IDENTIFICACIÓN');row('Periodo',f.periodo);row('Clase de retención',f.clase);section('B. PERCEPTORES Y BASES');entries();section('C. RESULTADOS A CALCULAR');result('Total bases');result('Total retenciones')}
 else if(x.kind==='corporation_tax'){section('A. DATOS DEL EJERCICIO');row('Ejercicio fiscal',f.ejercicio);row('Resultado contable',f.resultado,'signedMoney');row('Ajustes positivos',f.aumentos,'money');row('Ajustes negativos',f.disminuciones,'money');row('Compensación facilitada',f.compensacion,'money');section('B. DATOS PARA LA CUOTA');row('Tipo del supuesto',f.tipo,'percent');row('Deducciones facilitadas',f.deducciones,'money');row('Pagos a cuenta',f.pagos,'money');section('C. LIQUIDACIÓN A CALCULAR');result('Base previa');result('Base tras compensación');result('Cuota íntegra');result('Cuota tras deducciones');result('Resultado del supuesto')}
 else if(x.kind==='corrective_invoice'){section('A. FACTURA RECTIFICADA');row('Referencia original',f.original);row('Fecha original',f.fechaOriginal,'date');row('Motivo',f.motivo);row('Sentido',f.sentido);row('Tipo IGIC facilitado',f.igic,'percent');section('B. PARTIDAS RECTIFICADAS');entries();section('C. IMPORTES A CALCULAR');result('Variación de base imponible');result('Variación de cuota IGIC');result('Variación del total')}
 else {section('A. OPERACIÓN FUTURA');row('Referencia',f.pedido);row('Concepto',f.concepto);row('Condiciones de pago',f.pago);section('B. DATOS DEL ANTICIPO');row('Base facilitada',f.base,'money');row('Tipo IGIC facilitado',f.igic,'percent');section('C. IMPORTES A CALCULAR');result('Cuota IGIC');result('Total anticipo')}
 return makePdf(pages,x.number)
}

function professionalOperationsPDF(x){
 const {PDFCanvas,makePdf}=accountingDocumentEngine,ink=[.18,.29,.43],pale=[.94,.96,.98],pages=[];
 const title={loan_schedule:'CUADRO DE AMORTIZACIÓN FINANCIERA',asset_schedule:'AMORTIZACIÓN DEL INMOVILIZADO',inventory:'FICHA DE ALMACÉN',suppliers:'COMPARATIVA DE PROVEEDORES',carriage:'CARTA DE PORTE',cash_budget:'PRESUPUESTO DE TESORERÍA'}[x.kind];
 const split=(v,n)=>{let a=[];for(const w of String(v).split(/\s+/)){let r=w;while(r.length>n){a.push(r.slice(0,n));r=r.slice(n)}if(r){if(a.length&&a.at(-1).length+r.length+1<=n)a[a.length-1]+=' '+r;else a.push(r)}}return a.length?a:['']};
 let c,y;
 function page(){c=new PDFCanvas();pages.push(c);c.rect(36,750,523,54,ink);c.text(46,778,title,16,true,[1,1,1]);c.text(46,760,'SIMULACIÓN DIDÁCTICA · DATOS FICTICIOS · NO OFICIAL',9,true,[1,1,1]);c.text(36,727,'Referencia: '+x.number,10,true);c.rightText(558,727,x.date.split('-').reverse().join('/'),10);
 c.text(36,703,'EMISOR FICTICIO',9,true);c.text(306,703,'DESTINATARIO FICTICIO',9,true);split(x.issuer,37).forEach((l,i)=>c.text(36,687-i*13,l,10));split(x.recipient,37).forEach((l,i)=>c.text(306,687-i*13,l,10));y=635;
 c.line(36,64,523);c.text(36,47,'DOCUMENTO EDUCATIVO · SIN VALIDEZ COMERCIAL, FINANCIERA O CONTRACTUAL',8.5,true,[.55,.18,.18]);c.rightText(558,30,'AulaFP360 Studio · página '+pages.length,8)}
 function need(h){if(y-h<82)page()}
 function section(label){need(55);c.rect(36,y-20,523,23,ink);c.text(44,y-12,label,10,true,[1,1,1]);y-=27}
 function table(headers,widths,rows){
  function head(){need(42);c.rect(36,y-28,523,28,ink);let left=36;headers.forEach((v,i)=>{split(v,Math.max(4,Math.floor((widths[i]-8)/5))).slice(0,3).forEach((l,j)=>c.text(left+4,y-8-j*9,l,8,true,[1,1,1]));left+=widths[i]});y-=28}
  head();rows.forEach((r,index)=>{const lines=r.map((v,i)=>split(v,Math.max(4,Math.floor((widths[i]-8)/5.5))));let n=Math.max(...lines.map(a=>a.length)),offset=0;while(offset<n){let fit=Math.floor((y-86)/12);if(fit<1){page();head();fit=Math.floor((y-86)/12)}const count=Math.min(fit,n-offset),h=count*12+4;c.rect(36,y-h,523,h,index%2?pale:[1,1,1]);let left=36;lines.forEach((ls,i)=>{ls.slice(offset,offset+count).forEach((l,j)=>c.text(left+4,y-10-j*12,l,9));left+=widths[i]});y-=h;c.line(36,y,523);offset+=count;if(offset<n){page();head()}}});y-=10
 }
 const t=PRO_DOCS[x.kind],f=x.fields;
 page();section('DATOS DE PARTIDA');table(['Concepto','Dato facilitado'],[245,278],t.fields.map(([k,l,type])=>[l,proDocDisplay(f[k],type)]));
 if(x.kind==='loan_schedule'){section('CUADRO DE CUOTAS · A COMPLETAR');table(['Cuota','Capital inicial','Interés','Amortización','Pago','Capital pendiente'],[43,100,85,100,90,105],Array.from({length:f.periodos},(_,i)=>[String(i+1),'','','','','']))}
 else if(x.kind==='asset_schedule'){section('CUADRO DE AMORTIZACIÓN · A COMPLETAR');table(['Año de vida útil','Base amortizable','Dotación','Amort. acumulada','Valor contable'],[85,110,100,115,113],Array.from({length:f.vida},(_,i)=>[String(i+1),'','','','']))}
 else if(x.kind==='inventory'){section('MOVIMIENTOS FACILITADOS');table(['Fecha','Movimiento','Unidades','Precio entrada'],[95,170,100,158],x.rows.map(r=>r.map((v,i)=>proDocDisplay(v,t.rows[i][1]))));section('VALORACIÓN DE EXISTENCIAS · A COMPLETAR');table(['Mov.','Entrada valor','Salida valor','Existencias uds.','Existencias valor'],[65,110,110,110,128],x.rows.map((_,i)=>[String(i+1),'','','','']))}
 else if(x.kind==='suppliers'){section('OFERTAS FACILITADAS');table(['Proveedor','Precio unit.','Dto.','Transporte','Entrega días','Pago'],[135,85,55,80,65,103],x.rows.map(r=>r.map((v,i)=>proDocDisplay(v,t.rows[i][1]))));section('COMPARACIÓN · A COMPLETAR');table(['Oferta','Coste neto','Coste total','Valoración'],[105,125,125,168],x.rows.map((_,i)=>[String(i+1),'','','']))}
 else if(x.kind==='carriage'){section('MERCANCÍAS TRANSPORTADAS');table(['Referencia','Mercancía','Bultos','Peso bruto kg'],[95,220,90,118],x.rows.map(r=>r.map((v,i)=>proDocDisplay(v,t.rows[i][1]))));section('RECEPCIÓN · SIMULADA');table(['Incidencias','Conformidad / observaciones'],[245,278],[['',''],['','']])}
 else if(x.kind==='cash_budget'){section('PREVISIONES DE COBROS Y PAGOS');table(['Periodo','Concepto','Cobros','Pagos'],[100,225,99,99],x.rows.map(r=>r.map((v,i)=>proDocDisplay(v,t.rows[i][1]))));section('RESUMEN POR PERIODOS · A COMPLETAR');table(['Periodo','Cobros totales','Pagos totales','Saldo final'],[130,130,130,133],[...new Set(x.rows.map(r=>r[0]))].map(p=>[p,'','','']))}
 return makePdf(pages,x.number)
}
