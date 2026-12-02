// Professional PDF layouts. Source documents intentionally omit assessed results.
function professionalVisualPDF(x){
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
