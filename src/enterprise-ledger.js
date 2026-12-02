// Motor contable de expediente empresarial. Todos los importes en céntimos.
function enterpriseLedger(model, options={}){
 const employerRate=options.employerRate??0;
 if(!Number.isFinite(employerRate)||employerRate<0||employerRate>100)throw Error('Tipo empresarial didáctico inválido');
 const journal=[], accounts=new Map(), money=n=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Importe inválido');return n};
 const post=(date,title,rows,refs=[])=>{rows=rows.filter(r=>r[1]||r[2]);if(rows.length<2||rows.some(r=>!r[0]||money(r[1])&&money(r[2]))||rows.reduce((s,r)=>s+r[1]-r[2],0)!==0)throw Error('Asiento descuadrado: '+title);const id=journal.length+1;journal.push({id,date,title,rows,refs});for(const [code,d,h] of rows){money(d);money(h);const a=accounts.get(code)||{code,debit:0,credit:0,movements:[]};a.debit+=d;a.credit+=h;a.movements.push({id,date,title,debit:d,credit:h,balance:a.debit-a.credit});accounts.set(code,a)}};
 const date=d=>model.month+'-'+String(d).padStart(2,'0'), last=new Date(Date.UTC(+model.month.slice(0,4),+model.month.slice(5,7),0)).getUTCDate(), net=c=>{const a=accounts.get(c);return a?a.debit-a.credit:0}, trial=()=>[...accounts.values()].sort((a,b)=>a.code.localeCompare(b.code)).map(({code,debit,credit})=>({code,debit,credit,debitBalance:Math.max(0,debit-credit),creditBalance:Math.max(0,credit-debit)}));
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 post(date(1),'Apertura',[['572',model.initialBank,0],['100',0,model.initialBank]]);
 let stock=0;
 for(const t of model.transactions){
 const day=1+(t.i-1)*2,r=t.refs;
 check(t.n>=t.sold&&t.sold>=0&&t.base===t.n*t.unit&&t.saleBase===t.sold*t.saleUnit&&t.purchase===t.base+t.purchaseTax&&t.sale===t.saleBase+t.saleTax,'Datos comerciales incoherentes');
 check(t.opening===net('572')&&t.net===t.gross+t.extras-t.ss-t.ret,'Tesorería o nómina incoherente');
 post(date(day),'Compra '+t.sku,[['600',t.base,0],['4727',t.purchaseTax,0],['400',0,t.purchase]],[r.invoiceIn]);
 post(date(day),'Pago proveedor '+t.sku,[['400',t.purchase,0],['572',0,t.purchase]],[r.invoiceIn,r.statement]);
 post(date(day+1),'Venta '+t.sku,[['430',t.sale,0],['700',0,t.saleBase],['4777',0,t.saleTax]],[r.invoiceOut]);
 post(date(day+1),'Cobro cliente '+t.sku,[['572',t.sale,0],['430',0,t.sale]],[r.invoiceOut,r.statement]);
 const employer=money(t.employerSS??Math.round((t.gross+t.extras)*employerRate/100));
 post(date(day+1),'Devengo de nómina '+t.sku,[['640',t.gross+t.extras,0],['642',employer,0],['476',0,t.ss+employer],['4751',0,t.ret],['465',0,t.net]],[r.payroll]);
 post(date(day+1),'Pago nómina '+t.sku,[['465',t.net,0],['572',0,t.net]],[r.payroll,r.statement]);
 stock+=(t.n-t.sold)*t.unit;
 check(net('572')===t.closing,'Saldo bancario no conciliado');
 }
 check(net('572')===model.finalBank,'Saldo final incorrecto');
 if(stock)post(date(last),'Existencias finales (inventario inicial cero)',[['300',stock,0],['610',0,stock]]);
 const input=net('4727'),output=-net('4777'),delta=output-input;
 if(input||output)post(date(last),'Liquidación simulada del IGIC',[['4777',output,0],['4727',0,input],delta>=0?['475',0,delta]:['470',-delta,0]]);
 const adjusted=trial(), result=-adjusted.filter(a=>/^[67]/.test(a.code)).reduce((s,a)=>s+a.debitBalance-a.creditBalance,0);
 const closing=adjusted.filter(a=>/^[67]/.test(a.code)&&(a.debitBalance||a.creditBalance)).map(a=>[a.code,a.creditBalance,a.debitBalance]);
 if(result)closing.push(result>0?['129',0,result]:['129',-result,0]);
 if(closing.length)post(date(last),'Regularización de ingresos y gastos',closing);
 const final=trial(), assets=final.filter(a=>/^[23]|^470$|^572$/.test(a.code)).reduce((s,a)=>s+a.debitBalance-a.creditBalance,0), liabilities=final.filter(a=>/^(100|129|475|4751|476)$/.test(a.code)).reduce((s,a)=>s+a.creditBalance-a.debitBalance,0);
 check(assets===liabilities,'Balance patrimonial descuadrado');
 const bank=net('572'), operatingJournal=journal.slice(), operatingLedger=JSON.parse(JSON.stringify([...accounts.values()]));
 const closingRows=final.filter(a=>a.debitBalance||a.creditBalance).map(a=>[a.code,a.creditBalance,a.debitBalance]);
 if(closingRows.length)post(date(last),'Cierre patrimonial',closingRows);
 const closed=trial();check(closed.every(a=>a.debitBalance===0&&a.creditBalance===0),'Cierre incompleto');
 return {journal:operatingJournal,ledger:operatingLedger,closingEntry:closingRows.length?journal[journal.length-1]:null,closed,adjusted,final,result,stock,assets,equityAndLiabilities:liabilities,bank,limitations:[...(model.transactions.some(t=>t.employerSS==null)?['Cotización empresarial no documentada en expedientes antiguos: tipo didáctico aplicado '+employerRate+' %.']:[]),'Liquidación de IGIC exclusivamente didáctica. El cierre se muestra separado de los estados previos.']};
}
if(typeof module!=='undefined'&&module.exports)module.exports={enterpriseLedger};
