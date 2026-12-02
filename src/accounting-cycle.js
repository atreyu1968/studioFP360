// Deterministic cycle generator: integer cents, explicit instructional assumptions.
const CYCLE_OPTIONS=Object.freeze({
 discount:{label:'Descuentos en factura',count:1,level:'basic'},
 returns:{label:'Devolución y factura rectificativa',count:2,level:'medium'},
 advances:{label:'Anticipo a proveedor y factura definitiva',count:2,level:'medium'},
 effects:{label:'Efectos comerciales a cobrar y pagar',count:4,level:'medium'},
 payroll:{label:'Nómina y pago de remuneraciones',count:2,level:'advanced'},
 withholding:{label:'Factura profesional con retención',count:1,level:'advanced'},
 loan:{label:'Préstamo a corto plazo y amortización parcial',count:2,level:'advanced'},
 accrual:{label:'Periodificación de seguro',count:2,level:'advanced'},
 impairment:{label:'Deterioro de crédito comercial',count:2,level:'advanced'},
 fixed:{label:'Adquisición de inmovilizado',count:1,level:'medium'}
});
function cycleOptions(count,tax,selected=[]){
 if(!Number.isInteger(count)||count<10||count>100||!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(k=>!Object.hasOwn(CYCLE_OPTIONS,k)))throw Error('Selecciona entre 10 y 100 asientos y operaciones válidas.');
 const standard=tax>0?12:11,base=Math.min(standard,count-selected.reduce((n,k)=>n+CYCLE_OPTIONS[k].count,0)),required=base+selected.reduce((n,k)=>n+CYCLE_OPTIONS[k].count,0);
 if(base<10||required>count)throw Error('Se necesitan al menos '+(10+selected.reduce((n,k)=>n+CYCLE_OPTIONS[k].count,0))+' asientos para las familias seleccionadas.');
 return{count,base,extra:count-required,selected:Object.keys(CYCLE_OPTIONS).filter(k=>selected.includes(k))};
}

function cycleModel(seed,month,tax=7,profile='profit',config=null){
 if(!Number.isInteger(seed)||seed<1||seed>4294967295||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)||!Number.isFinite(tax)||tax<0||tax>100||Math.abs(tax*100-Math.round(tax*100))>1e-8||!['profit','loss','mixed'].includes(profile))throw Error('Semilla, periodo o tipo de IGIC no válido.');
 let state=seed>>>0;const rand=n=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)%n},eur=n=>n*100,amount=(min,steps)=>eur(min+rand(steps)*50),fmt=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(n/100);
 const company='Comercial Atlántico '+seed+', S. L. (ficticia)',supplier='Suministros Teide, S. L. (ficticia)',customer='Comercio Anaga, S. L. (ficticia)';
 const opt=config===null?null:cycleOptions(config.count,tax,config.selected),loss=profile==='loss'||profile==='mixed'&&seed%2===0;
 const bank=amount(10000,40)+(opt?eur(opt.count*1500)+seed%100000:0),inventory=amount(1200,12),equipment=amount(2400,20),purchase=amount(1500,20)+(opt&&loss?eur(6000):0),sale=loss?amount(400,12):amount(3200,30)+(opt?eur(6000):0),service=amount(150,6),endInv=inventory+amount(200,6),dep=Math.round(equipment/60),vat=n=>Math.round(n*tax/100);
 const moves=[],steps=[],balances=new Map(),deferredAdjustments=[],row=(code,d=0,h=0)=>[code,d,h],date=d=>month+'-'+String(d).padStart(2,'0'),last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).getUTCDate();
 const get=code=>balances.get(code)||{d:0,h:0},net=code=>get(code).d-get(code).h;
 function post(title,prompt,day,lines,feedback,docs=[]){
  lines=lines.filter(r=>r[1]||r[2]);
  if(lines.length<2||lines.length>30||lines.some(r=>!Number.isSafeInteger(r[1])||!Number.isSafeInteger(r[2])||r[1]<0||r[2]<0||!!r[1]===!!r[2])||lines.reduce((n,r)=>n+r[1]-r[2],0)!==0)throw Error('Asiento generado inválido: '+title);
  for(const [code,d,h] of lines){const v=get(code);balances.set(code,{d:v.d+d,h:v.h+h})}
  const op={type:'journal',title,prompt:date(day)+' · '+prompt,day,lines,feedback,docs};moves.push(op);steps.push(op)
 }
 const support=(kind,day,details)=>({tipo:'cycle_support',fecha:date(day),numero:'SIM-'+seed+'-'+String(steps.length+1).padStart(2,'0'),concepto:kind,details,empresa:company});
 const document=(tipo,day,base,emisor,receptor,concepto,sentido='pago',referencia='')=>({tipo,fecha:date(day),numero:'SIM-'+seed+'-'+String(steps.length+1).padStart(2,'0'),emisor,receptor,concepto,base:base/100,tax,dto:0,condicion:'credito',sentido,referencia});
 post('Apertura','Saldos iniciales: bancos '+fmt(bank)+', mercaderías '+fmt(inventory)+', equipos informáticos '+fmt(equipment)+'. Sin deudas ni amortización previa. El patrimonio inicial corresponde al capital.',1,[row('572',bank),row('300',inventory),row('217',equipment),row('100',0,bank+inventory+equipment)],'Los activos se cargan y el capital se abona por el total.');
 post('Compra de mercaderías','Factura de compra a crédito por '+fmt(purchase)+' de base más IGIC del '+tax+' %.',3,[row('600',purchase),row('4727',vat(purchase)),row('400',0,purchase+vat(purchase))],'La compra y el IGIC soportado se cargan; la deuda total se abona.',[document('factura_recibida',3,purchase,supplier,company,'Compra de mercaderías')]);
 post('Venta de mercaderías','Factura de venta a crédito por '+fmt(sale)+' de base más IGIC del '+tax+' %.',6,[row('430',sale+vat(sale)),row('700',0,sale),row('4777',0,vat(sale))],'El derecho de cobro incluye el impuesto; las ventas y el IGIC repercutido se abonan.',[document('factura_emitida',6,sale,company,customer,'Venta de mercaderías')]);
 if(!opt||opt.base>(tax>0?10:9))post('Pago a proveedor','Se paga íntegramente por transferencia la factura de compra.',9,[row('400',purchase+vat(purchase)),row('572',0,purchase+vat(purchase))],'Se cancela la deuda sin generar otro gasto.',[document('justificante_transferencia',9,purchase+vat(purchase),company,supplier,'Pago íntegro de factura de compra')]);
 if(!opt||opt.base>(tax>0?11:10))post('Cobro de cliente','Se cobra íntegramente mediante transferencia la factura de venta.',12,[row('572',sale+vat(sale)),row('430',0,sale+vat(sale))],'Se cancela el derecho de cobro sin reconocer otro ingreso.',[document('justificante_transferencia',12,sale+vat(sale),customer,company,'Cobro íntegro de factura de venta','cobro')]);
 post('Factura de suministros','Factura de suministros pendiente de pago: base '+fmt(service)+' más IGIC del '+tax+' %.',15,[row('628',service),row('4727',vat(service)),row('410',0,service+vat(service))],'El gasto se registra por su base y la obligación por el total.',[document('factura_recibida',15,service,supplier,company,'Suministros del periodo')]);

 if(opt){
 const extraTotal=opt.count-opt.base;let done=0;
 const day=()=>16+Math.floor(done++*Math.max(1,last-16)/Math.max(1,extraTotal));
 const ref=()=> 'SIM-'+seed+'-'+String(steps.length+1).padStart(2,'0');
 const purchaseDoc=(d,n,concept,discount=0)=>({...document('factura_recibida',d,n,supplier,company,concept),dto:discount});
 const saleDoc=(d,n,concept)=>document('factura_emitida',d,n,company,customer,concept);
 for(const key of opt.selected){
 if(key==='discount'){
  const d=day(),base=amount(300,8)+seed%1000,discount=10,netBase=base-Math.round(base*discount/100);
  post('Compra con descuento comercial','Compra a crédito por '+fmt(base)+' antes de un descuento comercial del 10 % en factura; IGIC '+tax+' % sobre la base neta.',d,[row('600',netBase),row('4727',vat(netBase)),row('400',0,netBase+vat(netBase))],'El descuento en factura reduce directamente el precio de adquisición.',[purchaseDoc(d,base,'Compra con descuento comercial',discount)]);
 }else if(key==='returns'){
  const d=day(),base=amount(400,8)+seed%1000,returned=Math.round(base/4),reference=ref();
  post('Compra objeto de devolución','Compra a crédito por '+fmt(base)+' más IGIC '+tax+' %.',d,[row('600',base),row('4727',vat(base)),row('400',0,base+vat(base))],'Se reconoce la compra y su deuda.',[purchaseDoc(d,base,'Compra objeto de devolución')]);
  const d2=day(),v=vat(returned);
  post('Devolución de compra','Se devuelve una cuarta parte de la compra anterior, base '+fmt(returned)+'; factura rectificativa por dicha base más IGIC. No hay devolución de dinero: disminuye la deuda.',d2,[row('400',returned+v),row('608',0,returned),row('4727',0,v)],'La devolución reduce la deuda y rectifica el impuesto soportado.',[document('factura_rectificativa_recibida',d2,returned,supplier,company,'Devolución de mercaderías','pago',reference)]);
 }else if(key==='advances'){
  const d=day(),advance=amount(100,5)+seed%1000,base=advance*3,v=vat(advance),fullVat=vat(base),refA=ref();
  post('Anticipo a proveedor','Entrega por banco un anticipo de '+fmt(advance)+' más IGIC '+tax+' %, por una futura compra.',d,[row('407',advance),row('4727',v),row('572',0,advance+v)],'El anticipo es un activo y el impuesto se registra al devengo simulado.',[{...purchaseDoc(d,advance,'Factura de anticipo'),condicion:'contado_transferencia'}]);
  const d2=day();
  post('Aplicación del anticipo','Compra definitiva por '+fmt(base)+' de base, incluido el anticipo anterior. Aplica el anticipo y el IGIC ya registrado; queda pendiente el resto. Cuota total redondeada menos cuota anticipada.',d2,[row('600',base),row('4727',fullVat-v),row('407',0,advance),row('400',0,base-advance+fullVat-v)],'Se cancela el anticipo sin duplicar la cuota soportada.',[support('Factura definitiva simplificada con anticipo',d2,'Proveedor: '+supplier+'\nBase total: '+fmt(base)+'\nCuota total IGIC: '+fmt(fullVat)+'\nAnticipo previo: '+refA+' · base '+fmt(advance)+' · IGIC '+fmt(v)+'\nImporte pendiente: '+fmt(base-advance+fullVat-v))]);
 }else if(key==='effects'){
  const d=day(),b=amount(200,6)+seed%1000,v=vat(b);
  post('Compra con posterior efecto','Compra a crédito por '+fmt(b)+' más IGIC '+tax+' %.',d,[row('600',b),row('4727',v),row('400',0,b+v)],'Primero nace la deuda comercial.',[purchaseDoc(d,b,'Compra a crédito')]);
  post('Aceptación de efecto a pagar','Se acepta un efecto comercial por la totalidad de la última factura de compra.',day(),[row('400',b+v),row('401',0,b+v)],'La deuda se reclasifica; no se produce otro gasto.');
  const d2=day(),a=amount(200,6)+seed%1000,w=vat(a);
  post('Venta con posterior efecto','Venta a crédito por '+fmt(a)+' más IGIC '+tax+' %.',d2,[row('430',a+w),row('700',0,a),row('4777',0,w)],'Primero nace el derecho de cobro.',[saleDoc(d2,a,'Venta a crédito')]);
  post('Efecto comercial a cobrar','El cliente acepta un efecto por la totalidad de la última factura de venta.',day(),[row('431',a+w),row('430',0,a+w)],'Se reclasifica el derecho de cobro.');
 }else if(key==='payroll'){
  const gross=eur(1500)+seed%30000,worker=Math.round(gross/15),employer=Math.round(gross*.3),ret=Math.round(gross*.1),salary=gross-worker-ret;
  const d=day();post('Devengo de nómina','Datos didácticos ya calculados: bruto '+fmt(gross)+', Seguridad Social trabajador '+fmt(worker)+', empresa '+fmt(employer)+', retención IRPF '+fmt(ret)+'. Nómina pendiente de pago. Usa 4751 para retenciones.',d,[row('640',gross),row('642',employer),row('476',0,worker+employer),row('4751',0,ret),row('465',0,salary)],'Se reconocen el gasto bruto, la cotización empresarial y todas las obligaciones. No son tipos legales calculados.',[support('Resumen de nómina simulada',d,'Empleado ficticio A\nDevengos brutos: '+fmt(gross)+'\nSeguridad Social trabajador: '+fmt(worker)+'\nRetención IRPF: '+fmt(ret)+'\nSeguridad Social empresa: '+fmt(employer)+'\nPendiente de pago. Importes facilitados como datos del ejercicio.')]);
  post('Pago de nómina','Se abona por banco el líquido de la nómina anterior; las obligaciones fiscales y sociales quedan pendientes.',day(),[row('465',salary),row('572',0,salary)],'Se cancela únicamente la remuneración pendiente.');
 }else if(key==='withholding'){
  const b=amount(300,6)+seed%1000,v=vat(b),ret=Math.round(b*.15),d=day();
  post('Factura profesional con retención','Servicio profesional pendiente de pago: base '+fmt(b)+', IGIC '+tax+' % y retención didáctica del 15 % de la base. Usa 4751 para retenciones.',d,[row('623',b),row('4727',v),row('4751',0,ret),row('410',0,b+v-ret)],'El acreedor recibe el importe neto de retención.',[support('Factura profesional simplificada',d,'Profesional ficticio A\nBase: '+fmt(b)+'\nIGIC ('+tax+' %): '+fmt(v)+'\nRetención didáctica (15 %): '+fmt(ret)+'\nImporte pendiente: '+fmt(b+v-ret))]);
 }else if(key==='loan'){
  const principal=eur(4000)+seed%50000,repayment=Math.round(principal/8),interest=Math.round(principal/100);
  post('Préstamo bancario','Se recibe en banco un préstamo a corto plazo de '+fmt(principal)+'.',day(),[row('572',principal),row('520',0,principal)],'La financiación no es ingreso.');
  post('Amortización parcial de préstamo','Se pagan por banco '+fmt(repayment)+' de principal y '+fmt(interest)+' de intereses.',day(),[row('520',repayment),row('662',interest),row('572',0,repayment+interest)],'Solo los intereses son gasto.');
 }else if(key==='accrual'){
  const premium=eur(1200)+seed%12000*12,deferred=premium-Math.round(premium/12);
  post('Seguro anual','Se paga por banco una prima anual de '+fmt(premium)+'. Para el supuesto, no está sujeta a IGIC. Corresponde a doce meses desde este periodo.',day(),[row('625',premium),row('572',0,premium)],'Se registra inicialmente la prima en gastos.');
  day();deferredAdjustments.push(()=>post('Periodificación del seguro','Al cierre mensual quedan once meses de cobertura futura por '+fmt(deferred)+'. Registra el ajuste de periodificación.',last,[row('480',deferred),row('625',0,deferred)],'Se traslada a activo el gasto todavía no devengado.'));
 }else if(key==='impairment'){
  const d=day(),b=amount(300,6)+seed%1000,v=vat(b),gross=b+v,loss=Math.round(gross*.5);
  post('Venta con riesgo de cobro','Venta a crédito por '+fmt(b)+' más IGIC '+tax+' %; permanece pendiente.',d,[row('430',gross),row('700',0,b),row('4777',0,v)],'Se reconoce el derecho de cobro.',[saleDoc(d,b,'Venta con riesgo de cobro')]);
  day();deferredAdjustments.push(()=>post('Deterioro del crédito comercial','Al cierre se estima una pérdida de valor individualizada del 50 % del derecho de cobro de la operación «Venta con riesgo de cobro», sin baja del crédito ni modificación del IGIC.',last,[row('694',loss),row('490',0,loss)],'El deterioro minora el valor neto del crédito, sin cancelarlo.'));
 }else if(key==='fixed'){
  const d=day(),b=amount(700,10)+seed%1000,v=vat(b);
  post('Adquisición de mobiliario','Se adquiere mobiliario por '+fmt(b)+' más IGIC '+tax+' %, a pagar a corto plazo. No entra en funcionamiento hasta el mes siguiente; no se amortiza este mes.',d,[row('216',b),row('4727',v),row('523',0,b+v)],'Se reconoce inmovilizado y deuda específica, no compra de mercaderías.',[purchaseDoc(d,b,'Adquisición de mobiliario')]);
 }}
 for(let i=0;i<opt.extra;i++){
  const d=day(),b=amount(20,8)+i+1,v=vat(b),expenseCode=['600','628','629'][i%3],revenueCode=i%2?'705':'700',expenseName=['mercaderías','suministros','otros servicios'][i%3],revenueName=i%2?'servicio':'mercaderías';
  if(loss){post('Gasto adicional '+(i+1),'Adquisición de '+expenseName+' pagada por banco: base '+fmt(b)+' más IGIC '+tax+' %.',d,[row(expenseCode,b),row('4727',v),row('572',0,b+v)],'Gasto y cuota soportada contra bancos.',[{...purchaseDoc(d,b,'Adquisición de '+expenseName+' · '+(i+1)),condicion:'contado_transferencia'}])}
  else {post('Ingreso adicional '+(i+1),(i%2?'Prestación de servicios':'Venta de mercaderías')+' cobrada por banco: base '+fmt(b)+' más IGIC '+tax+' %.',d,[row('572',b+v),row(revenueCode,0,b),row('4777',0,v)],'Ingreso y cuota repercutida contra bancos.',[{...saleDoc(d,b,'Facturación de '+revenueName+' · '+(i+1)),condicion:'contado_transferencia'}])}
 }
 }

 for(const adjust of deferredAdjustments)adjust();
 post('Amortización','Amortiza los equipos por el método lineal, vida útil de 60 meses, valor residual cero y un mes completo. Redondea a céntimos.',last,[row('681',dep),row('281',0,dep)],'Cuota mensual = coste de adquisición / 60.');
 post('Baja de existencias iniciales','Método especulativo: elimina las existencias iniciales por '+fmt(inventory)+'.',last,[row('610',inventory),row('300',0,inventory)],'La variación registra la baja del inventario inicial.');
 post('Alta de existencias finales','El inventario físico final de mercaderías, valorado a coste, asciende a '+fmt(endInv)+'.',last,[row('300',endInv),row('610',0,endInv)],'Se reconoce el inventario final y su variación.');
 if(tax>0){const input=net('4727'),output=-net('4777'),delta=output-input;post('Liquidación didáctica del IGIC','Simula la liquidación del IGIC de estas operaciones como si el periodo terminara hoy. Compensa las cuotas deducibles y repercutidas. Usa 475 para deuda o 470 para crédito fiscal. No registres pago.',last,[row('4777',output),row('4727',0,input),delta>=0?row('475',0,delta):row('470',-delta)],'Se cancelan ambas cuentas de IGIC y se reconoce la diferencia. No es una declaración fiscal real.')}
 const pre=[...balances].sort((a,b)=>a[0].localeCompare(b[0])).map(([code,v])=>({code,d:v.d,h:v.h,sd:Math.max(0,v.d-v.h),sh:Math.max(0,v.h-v.d)}));
 const fields=[],field=(label,c)=>({label,kind:'number',correct:c/100,tolerance:.001});
 for(const x of pre)for(const [col,k] of [['Sumas Debe','d'],['Sumas Haber','h'],['Saldo deudor','sd'],['Saldo acreedor','sh']])fields.push(field(x.code+' | '+col,x[k]));
 for(const [col,k] of [['Sumas Debe','d'],['Sumas Haber','h'],['Saldo deudor','sd'],['Saldo acreedor','sh']])fields.push(field('TOTAL | '+col,pre.reduce((n,x)=>n+x[k],0)));
 const trialStep=(suffix,cols,fs)=>({type:'trial_balance',title:'Balance de comprobación ajustado'+suffix,prompt:'Antes de regularizar los grupos 6 y 7, completa '+cols+' de todas las cuentas y los totales. Usa tus asientos anteriores; introduce cero si corresponde.',fields:fs,feedback:'Las sumas de Debe y Haber deben coincidir, igual que los saldos deudores y acreedores.'});
 if(fields.length<=100)steps.push(trialStep('','las sumas y saldos',fields));
 else{steps.push(trialStep(' · Sumas','las sumas del Debe y Haber',fields.filter(f=>f.label.includes(' | Sumas '))));steps.push(trialStep(' · Saldos','los saldos deudores y acreedores',fields.filter(f=>f.label.includes(' | Saldo '))))}

 const expense=pre.filter(x=>x.code.startsWith('6')).reduce((n,x)=>n+x.sd-x.sh,0),income=pre.filter(x=>x.code.startsWith('7')).reduce((n,x)=>n+x.sh-x.sd,0),result=income-expense;
 const closeNominal=pre.filter(x=>/^[67]/.test(x.code)&&x.sd!==x.sh).map(x=>row(x.code,x.sh,x.sd));
 post('Regularización del resultado','Cancela los saldos de los grupos 6 y 7 contra la cuenta 129. No se contempla impuesto sobre beneficios en este ejercicio didáctico.',last,[...closeNominal,result>=0?row('129',0,result):row('129',-result)],'El resultado coincide con ingresos menos gastos netos.');
 const fixedNet=net('216')+net('217')+net('281'),receivables=net('430')+net('431')+net('470')+net('490')+net('407')+net('480'),assets=net('572')+net('300')+fixedNet+receivables,liabilities=-['400','401','410','475','4751','476','465','520','523'].reduce((n,c)=>n+net(c),0),equity=-net('100')-net('129');
 if(assets!==liabilities+equity||-net('129')!==result)throw Error('Inconsistencia patrimonial.');
 steps.push({type:'annual_accounts',title:'Balance de situación y pérdidas y ganancias',prompt:'Elabora los estados simplificados después de regularizar y antes del cierre patrimonial. Usa la información del ejercicio completo. El resultado se presenta sin impuesto sobre beneficios.',fields:[field('Pérdidas y ganancias · Ingresos netos | Importe',income),field('Pérdidas y ganancias · Gastos netos | Importe',expense),field('Pérdidas y ganancias · Resultado | Importe',result),field('Balance · Inmovilizado neto | Importe',fixedNet),field('Balance · Existencias | Importe',net('300')),field('Balance · Tesorería | Importe',net('572')),field('Balance · Derechos de cobro y periodificaciones | Importe',receivables),field('Balance · Activo total | Importe',assets),field('Balance · Capital | Importe',-net('100')),field('Balance · Resultado | Importe',result),field('Balance · Patrimonio neto | Importe',equity),field('Balance · Pasivo exigible | Importe',liabilities),field('Balance · Total patrimonio neto y pasivo | Importe',equity+liabilities)],feedback:'Activo = Patrimonio neto + Pasivo. El resultado coincide con el saldo acreedor de la cuenta 129 (o deudor si es pérdida).'});
 post('Cierre patrimonial','Registra el asiento de cierre: cancela todos los saldos patrimoniales, incluido el resultado. No incluyas cuentas con saldo cero.',last,[...balances].filter(([code,v])=>v.d!==v.h).map(([code,v])=>row(code,Math.max(0,v.h-v.d),Math.max(0,v.d-v.h))),'Tras el cierre todas las cuentas quedan con saldo cero.');
 if([...balances.values()].some(v=>v.d!==v.h))throw Error('Cierre no cuadrado.');
 if(opt&&(moves.length!==opt.count||(loss?result>=0:result<=0)))throw Error('Número de asientos o signo del resultado incoherente.');
 return{seed,month,tax,profile,company,steps,pre,result,assets,liabilities,equity,config:opt,final:[...balances].map(([code,v])=>({code,...v}))};
}
const CYCLE_TYPES=['journal','trial_balance','annual_accounts'];
function cycleCompatible(plan,unit,type){return unit.criteria.filter(k=>{if(!plan.curriculum.catalogId)return true;const [ra,ce]=k.split(' · '),m=catalogueById(plan.curriculum.catalogId),c=catalogueCriterion(plan.curriculum.catalogId,ra,ce);return m&&c&&recommendedTypes(m,c).includes(type)})}

const CYCLE_SPECIAL_STEPS=['Apertura','Amortización','Baja de existencias iniciales','Alta de existencias finales','Liquidación didáctica del IGIC','Regularización del resultado','Cierre patrimonial'];
function cycleSpecificCriteria(p,u){
 const opts=cycleCompatible(p,u,'journal');
 return '<details><summary>Asignación de CE específicos por fase (opcional)</summary>'+CYCLE_SPECIAL_STEPS.map((title,i)=>'<label>'+esc(title)+'<select id="cycle-special-'+i+'"><option value="">Usar CE general del Diario</option>'+opts.map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></label>').join('')+'</details>'
}

function cycleSelected(){return Object.keys(CYCLE_OPTIONS).filter(k=>$('cycle-opt-'+k)?.checked)}
function cyclePreset(level){if(!['basic','medium','advanced','none'].includes(level))return;for(const [k,v] of Object.entries(CYCLE_OPTIONS))$('cycle-opt-'+k).checked=level==='advanced'||level==='medium'&&v.level!=='advanced'||level==='basic'&&v.level==='basic';if(level==='none')for(const k of Object.keys(CYCLE_OPTIONS))$('cycle-opt-'+k).checked=false;cycleCountUpdate()}
function cycleCountUpdate(){const custom=$('cycleMode').value==='custom',section=$('cycleCustom');section.hidden=!custom;if(!custom)return;const count=Number($('cycleCount').value),tax=Number($('cycleTax').value),selected=cycleSelected(),min=10+selected.reduce((n,k)=>n+CYCLE_OPTIONS[k].count,0);let msg='Mínimo: '+min+' asientos con estas familias. ';try{const opt=cycleOptions(count,tax,selected);msg+='Asientos de ciclo: '+opt.base+' · Operaciones seleccionadas: '+selected.reduce((n,k)=>n+CYCLE_OPTIONS[k].count,0)+' · Operaciones adicionales: '+opt.extra+'. Añade las hojas de balance y cuentas anuales al total.'}catch(e){msg+=e.message}$('cycleCountInfo').textContent=msg}
function cycleConfigHTML(){return '<label>Extensión del supuesto<select id="cycleMode" onchange="cycleCountUpdate()"><option value="classic">Ciclo básico original (13–14 actividades)</option><option value="custom">Ciclo personalizado (10–100 asientos)</option></select></label><div id="cycleCustom" hidden><label>Número total de asientos (incluidos apertura, ajustes y cierre)<input id="cycleCount" type="number" min="10" max="100" step="1" value="30" oninput="cycleCountUpdate()"></label><div class="row"><button onclick="cyclePreset(\'basic\')">Básico</button><button onclick="cyclePreset(\'medium\')">Intermedio</button><button onclick="cyclePreset(\'advanced\')">Avanzado</button><button onclick="cyclePreset(\'none\')">Ninguna familia adicional</button></div><div class="grid">'+Object.entries(CYCLE_OPTIONS).map(([k,v])=>'<label class="pick"><input type="checkbox" id="cycle-opt-'+k+'" onchange="cycleCountUpdate()"> '+esc(v.label)+' ('+v.count+' asientos)</label>').join('')+'</div><p class="notice" id="cycleCountInfo">Selecciona las operaciones que necesitas.</p><p class="muted">En un ciclo compacto pueden quedar pendientes el cobro y/o pago de las facturas iniciales. Se generan operaciones adicionales de importes distintos para completar la extensión. Las hojas de balance y cuentas anuales no cuentan como asientos.</p></div>'}
function cycleModal(planId='',unitId=''){
 const plans=DB.plans.filter(p=>planValid(p)&&['0441','0654'].includes(p.moduleCode)),p=plans.find(x=>x.id===planId)||plans[0],u=p?.units.find(x=>x.id===unitId)||p?.units[0];
 modal('Generador de ciclo contable completo',!p?'<p>Crea primero una programación validada de Técnica Contable o Contabilidad y Fiscalidad, con criterios distribuidos en unidades.</p>':'<p>Genera un expediente de actividades, no un HTML de alumno. Los importes y soluciones se calculan localmente, sin IA.</p><div class="grid"><label>Programación<select onchange="cycleModal(this.value)">'+plans.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+esc(x.moduleName+' · '+x.group)+'</option>').join('')+'</select></label><label>Unidad<select onchange="cycleModal('+js(p.id)+',this.value)">'+p.units.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===u?.id?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label><label>Periodo ficticio<input id="cycleMonth" type="month" value="'+new Date().toISOString().slice(0,7)+'"></label><label>Semilla (variación reproducible)<input id="cycleSeed" type="number" min="1" max="4294967295" value="'+(Math.floor(Math.random()*999999)+1)+'"></label><label>Variante económica<select id="cycleProfile"><option value="profit">Beneficio</option><option value="loss">Pérdida</option><option value="mixed">Alternar según semilla</option></select></label><label>IGIC del supuesto (%)<input id="cycleTax" type="number" min="0" max="100" step="0.01" value="7" oninput="cycleCountUpdate()"></label></div>'+cycleConfigHTML()+(!u?'<p>Añade una unidad primero.</p>':CYCLE_TYPES.map(type=>'<label>CE para '+esc(TYPES[type])+'<select id="cycle-'+type+'"><option value="">Seleccionar…</option>'+cycleCompatible(p,u,type).map(k=>'<option value="'+esc(k)+'">'+esc(k)+'</option>').join('')+'</select></label>').join('')+cycleSpecificCriteria(p,u)+'<p class="muted">Se utiliza un CE por tipo de actividad, elegido por el profesor. Puedes concretar criterios distintos en las fases especiales. Método especulativo, amortización lineal mensual, sin impuesto sobre beneficios. No es una liquidación fiscal real. El catálogo de cuentas utiliza tres dígitos y las subcuentas 4727/4777.</p><label>Autoría responsable<input id="cycleAuthor" value="'+esc(SETTINGS.teacherName||'')+'"></label><label class="pick"><input type="checkbox" id="cycleDocs" checked> Generar facturas y justificantes PDF ficticios</label><button class="primary" onclick="cycleSave('+js(p.id)+','+js(u.id)+')">Generar expediente de actividades</button>'))
}
function cycleTitle(model){return 'Ciclo contable · '+model.company+' · '+model.month+(model.config?' · '+model.config.count+' asientos · '+model.profile+' · IGIC '+model.tax+' % · '+(model.config.selected.join('+')||'ordinario'):'')}
function cycleItems(model,p,u,author,criteria,id){
 const title=cycleTitle(model);
 return model.steps.map((s,i)=>{
  const [ra,ce]=(criteria[s.title]||criteria[s.type]).split(' · '),q={...newItem(s.type),id:id+'-'+String(i+1).padStart(2,'0'),moduleCode:p.moduleCode,moduleName:p.moduleName,unit:u.title,ra,ce,title:s.title,author,caseId:id,caseTitle:title,caseStep:i+1,caseIntro:'Empresa ficticia: '+model.company+'. Periodo: '+model.month+'. IGIC didáctico: '+model.tax+' %. Método especulativo de existencias; sin impuesto sobre beneficios. Registra cada operación en orden.',prompt:s.prompt,hints:['Identifica los elementos patrimoniales y revisa sus movimientos antes de introducir los importes.'],feedback:s.feedback,documents:[],partial:s.type!=='journal',data:s.type==='journal'?{rows:Math.min(30,Math.max(4,s.lines.length+2)),accepted:[s.lines.map(([c,d,h])=>[c,d/100,h/100])]}:{fields:clone(s.fields)},editorial:{...editorialDefaults(),justification:'Aplicación secuencial del ciclo contable mediante un supuesto empresarial ficticio.',objectives:'Registrar operaciones, comprobar saldos y elaborar estados contables simplificados.',methodology:'Simulación práctica con corrección verificable por CE.',instructions:'Lee el enunciado y los documentos. Utiliza el Diario y los libros disponibles; conserva el orden del expediente.',bibliography:p.curriculum.source,thirdParty:['Documentos de simulación generados localmente; revisar autoría y derechos antes de publicar.'],aiAssisted:false}};
  if(p.curriculum.catalogId){q.catalogId=p.curriculum.catalogId;q.curriculumConfirmed=true;q.curricularReference=catalogueActivityMeta(q)}
  return q
 })
}
let cycleBusy=false;
async function cycleSave(planId,unitId){
 if(cycleBusy)return;cycleBusy=true;
 try{
  const p=planFor(planId),u=p?.units.find(x=>x.id===unitId);if(!p||!u||!planValid(p))throw Error('Programación no válida.');
  const criteria=Object.fromEntries(CYCLE_TYPES.map(t=>[t,$('cycle-'+t).value]));for(const t of CYCLE_TYPES)if(!cycleCompatible(p,u,t).includes(criteria[t]))throw Error('Selecciona un criterio compatible para '+TYPES[t]);
  for(const [i,title] of CYCLE_SPECIAL_STEPS.entries()){const key=$('cycle-special-'+i)?.value;if(key){if(!cycleCompatible(p,u,'journal').includes(key))throw Error('CE específico no compatible: '+title);criteria[title]=key}}
  const author=$('cycleAuthor').value.trim(),withDocs=$('cycleDocs').checked;if(!author)throw Error('Indica la autoría responsable.');
  if(!$('cycleSeed').value||!$('cycleTax').value)throw Error('Completa semilla e IGIC.');
  const advanced=$('cycleMode').value==='custom',cfg=advanced?{count:Number($('cycleCount').value),selected:cycleSelected()}:null;
  const model=cycleModel(Number($('cycleSeed').value),$('cycleMonth').value,Number($('cycleTax').value),$('cycleProfile').value,cfg),id=uid('ciclo');
  if(DB.items.some(q=>q.caseId&&q.caseTitle===cycleTitle(model)))throw Error('Ya existe un supuesto con esta semilla y periodo; elige otra semilla.');
  const items=cycleItems(model,p,u,author,criteria,id),documents=[];
  if(withDocs)for(let i=0;i<model.steps.length;i++)for(const v of model.steps[i].docs||[]){
   const blob=v.tipo==='cycle_support'?new Blob([auditPDF('Documento de simulación · '+v.concepto,[['Identificación',v.numero+' · '+v.fecha+'\n'+v.empresa],['Datos del documento',v.details],['Advertencia','Documento exclusivamente didáctico, no válido fiscal ni laboralmente.']])],{type:'application/pdf'}):await docGenBlob(docGenCreate(v)),bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let j=0;j<bytes.length;j+=8192)bin+=String.fromCharCode(...bytes.slice(j,j+8192));const doc={id:uid('doc'),name:safeName(v.numero+'-'+v.tipo)+'.pdf',mime:'application/pdf',base64:btoa(bin)};if(!docValid(doc))throw Error('Documento no válido.');documents.push(doc);items[i].documents.push(doc.id)
  }
  for(const q of items){const errors=[...validate(q),...catalogueResourceErrors(q)];if(errors.length)throw Error(q.title+': '+errors.join('; '))}
  if(caseErrors({id,items}).length)throw Error('Expediente no válido.');
  DB.items.push(...items);DB.documents.push(...documents);persist();$('modal').close();go('cases');notify(items.length+' actividades y '+documents.length+' documentos incorporados. Revisa las declaraciones editoriales antes de publicar.');
 }catch(e){notify(e.message)}finally{cycleBusy=false}
}
function cycleExportZIP(id){try{
 const c=cases().find(x=>x.id===id);if(!c||!id.startsWith('ciclo-'))throw Error('Supuesto no encontrado.');
 const docs=DB.documents.filter(d=>c.items.some(q=>q.documents.includes(d.id))),files={'actividades.json':JSON.stringify({schemaVersion:'1.0',items:c.items,documents:docs},null,2),'LEEME.txt':'PAQUETE DOCENTE DE TRABAJO. Contiene soluciones. No entregar al alumnado. Revisión curricular, editorial y de derechos pendiente cuando proceda.'};
 files['instrucciones.pdf']=auditPDF('Ciclo contable · Instrucciones',[['Identificación',c.items[0].caseTitle+'\nAutoría: '+c.items[0].author+'\n'+c.items[0].caseIntro],['Procedimiento','Registra los asientos en orden. Consulta los documentos justificativos, el plan de cuentas y las vistas disponibles. Completa las hojas de sumas y saldos y estados contables; utiliza cero en las casillas que lo requieran. Los importes se expresan en euros.'],...c.items.map(q=>[q.caseStep+'. '+q.title,q.prompt+'\n'+q.editorial.instructions])]);
 files['guia-solucion.pdf']=auditPDF('Ciclo contable · Guía docente',[['Identificación',c.items[0].caseTitle+'\nAutoría: '+c.items[0].author+'\n'+c.items[0].caseIntro],...c.items.map(q=>[q.caseStep+'. '+q.title,q.ra+' · '+q.ce+'\n'+q.prompt+'\nSolución:\n'+editorialSolution(q)+'\nExplicación: '+q.feedback])]);
 for(const d of docs)files['documentos/'+d.id+'-'+safeName(d.name)]=Uint8Array.from(atob(d.base64),c=>c.charCodeAt(0));
 downloadBlob(safeName(id)+'-docente.zip',zip(files));
 }catch(e){notify(e.message)}}

function cycleReview(id){const c=cases().find(x=>x.id===id);if(!c||!id.startsWith('ciclo-'))return;modal('Revisión editorial conjunta','<p>Revisa previamente las '+c.items.length+' actividades, sus soluciones y los documentos. Las declaraciones se aplicarán a todas las actividades de este expediente. No acreditan publicación ni certificación oficial.</p><p>Licencia propuesta de las actividades: '+esc([...new Set(c.items.map(q=>q.license))].join(', '))+'</p><label class="pick"><input type="checkbox" id="cycleOriginal"> Confirmo que he revisado la originalidad y los derechos de todos los materiales y documentos.</label><label class="pick"><input type="checkbox" id="cycleLicense"> Confirmo la licencia indicada de todas las actividades.</label><label class="pick"><input type="checkbox" id="cycleRevision"> He revisado las soluciones, la adecuación curricular y asumo la responsabilidad editorial.</label><button class="primary" onclick="cycleReviewSave('+js(id)+')">Registrar revisión docente</button>')}
function cycleReviewSave(id){try{const c=cases().find(x=>x.id===id);if(!c||!id.startsWith('ciclo-'))throw Error('Expediente no disponible.');if(!['cycleOriginal','cycleLicense','cycleRevision'].every(k=>$(k).checked))throw Error('Confirma expresamente las tres declaraciones.');const items=c.items.map(q=>({...clone(q),editorial:{...clone(q.editorial),originality:true,licenseAccepted:true,revisionAccepted:true}}));for(const q of items){const errors=[...validate(q),...catalogueResourceErrors(q),...editorialErrors(q)];if(errors.length)throw Error(q.title+': '+errors.join('; '))}const map=new Map(items.map(q=>[q.id,q]));DB.items=DB.items.map(q=>map.get(q.id)||q);persist();$('modal').close();render();notify('Revisión docente registrada. No constituye certificación oficial.')}catch(e){notify(e.message)}}
