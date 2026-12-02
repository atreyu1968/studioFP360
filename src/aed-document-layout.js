// AED interactive document projection: public data and indexed response slots only.
function aedDocumentSpec(q,raw){
 const x=proDocNormalize(raw);
 if(!['document_form','fields','payroll'].includes(q.type)||!Array.isArray(q.data?.fields))return null;
 if(!['invoice','payroll'].includes(x.kind))return null;
 const fields=q.data.fields,used=new Set();
 const title=x.kind==='invoice'?'FACTURA COMERCIAL':'RECIBO SALARIAL';
 const blocks=[{title:'Identificación',rows:[['Referencia',x.number],['Fecha',x.date],[x.kind==='invoice'?'Proveedor':'Empresa',x.issuer],[x.kind==='invoice'?'Cliente':'Trabajador/a',x.recipient]]}];
 const normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const take=(aliases)=>{const a=new Set(aliases.map(normalize)),hits=fields.map((f,i)=>({i,f})).filter(({i,f})=>!used.has(i)&&a.has(normalize(f.label)));if(hits.length!==1)return null;used.add(hits[0].i);return {answer:hits[0].i}};
 const supplied=(label,value,type,aliases=[])=>[label,take([label,...aliases])??proDocDisplay(value,type)];
 const result=(label,aliases=[])=>{const cell=take([label,...aliases]);return cell?[label,cell]:null};
 const add=(title,rows,columns)=>{rows=rows.filter(Boolean);if(rows.length)blocks.push({title,rows,...(columns?{columns}:{})})};
 if(x.kind==='invoice'){
  add('Condiciones comerciales',[supplied('Condiciones de pago',x.fields.pago,'text',['Forma de pago']),supplied('Tipo IGIC',x.fields.igic,'percent',['Tipo IGIC (%)','Porcentaje IGIC','Tipo IGIC facilitado (%)'])]);
  const partRows=x.rows.map((r,i)=>{
   const n=i+1,aliases=(name)=>['Línea '+n+' | '+name,'Partida '+n+' | '+name,name+' línea '+n];
   return [String(n),take(aliases('Concepto'))??String(r[0]),take([...aliases('Unidades'),...aliases('Cantidad')])??String(r[1]),take([...aliases('Precio unitario'),...aliases('Precio unitario (€)')])??proDocDisplay(r[2],'money'),take([...aliases('Descuento'),...aliases('Descuento (%)')])??proDocDisplay(r[3],'percent'),take([...aliases('Importe'),...aliases('Importe neto'),...aliases('Importe (€)')])??'—'];
  });
  add('Partidas',partRows,['N.º','Concepto','Unidades','Precio unitario','Descuento','Importe neto']);
  add('Resumen comercial',[result('Importe bruto',['Subtotal','Total bruto','Importe bruto (€)']),result('Descuento comercial',['Importe descuento','Total descuento','Descuento comercial (€)']),result('Base imponible',['Base imponible (€)','Total base imponible'])]);
  add('Liquidación del impuesto',[result('Cuota IGIC',['IGIC','Cuota IGIC (€)','Importe IGIC','IGIC repercutido'])]);
  add('Total factura',[result('Total factura',['Total','Importe total','Total factura (€)','Total a pagar'])]);
 }else{
  add('Periodo de liquidación',[supplied('Periodo de liquidación',x.fields.periodo,'text',['Periodo']),supplied('Categoría profesional',x.fields.puesto,'text',['Puesto','Categoría'])]);
  add('I. Devengos',[supplied('Salario base',x.fields.base,'money',['Salario base (€)']),supplied('Complementos',x.fields.complementos,'money',['Complementos (€)','Complementos salariales']),result('Total devengado',['Total devengos','Total devengado (€)','Salario bruto'])]);
  add('II. Deducciones',[supplied('Cuota trabajador',x.fields.ss,'money',['Cuota trabajador facilitada (€)','Seguridad Social','Cuota Seguridad Social']),supplied('Retención IRPF',x.fields.irpf,'money',['Retención facilitada (€)','IRPF','Retención IRPF (€)']),result('Total deducciones',['Total deducciones (€)','Total a deducir'])]);
  add('III. Bases de cotización',[result('Base de contingencias comunes',['BCCC','Base contingencias comunes']),result('Base de contingencias profesionales',['BCCP','Base contingencias profesionales']),result('Base sujeta a IRPF',['Base IRPF'])]);
  add('IV. Líquido a percibir',[result('Líquido a percibir',['Líquido','Salario neto','Neto','Líquido a percibir (€)','Total'])]);
 }
 add('Otros campos solicitados',fields.flatMap((f,i)=>used.has(i)?[]:[[f.label,{answer:i}]]));
 return {version:1,kind:x.kind,title,blocks}
}
function aedDocumentErrors(q){
 const d=q.data?.documentLayout;if(d===undefined)return [];
 const errors=[];const need=(v,msg)=>{if(!v)errors.push(msg)};
 need(['document_form','fields','payroll'].includes(q.type),'Tipo incompatible con documento interactivo');
 need(d&&d.version===1&&['invoice','payroll'].includes(d.kind)&&typeof d.title==='string'&&d.title.length<=100,'Cabecera AED inválida');
 if(!d||!Array.isArray(d.blocks)||d.blocks.length<1||d.blocks.length>20)return [...errors,'Bloques AED inválidos'];
 const used=[];
 for(const b of d.blocks){
  if(!b||typeof b.title!=='string'||b.title.length>150||!Array.isArray(b.rows)||b.rows.length>100){errors.push('Bloque AED inválido');continue}
  const n=b.columns===undefined?2:Array.isArray(b.columns)&&b.columns.length>=1&&b.columns.length<=8&&b.columns.every(c=>typeof c==='string'&&c.length<=150)?b.columns.length:0;
  if(!n){errors.push('Columnas AED inválidas');continue}
  for(const r of b.rows){if(!Array.isArray(r)||r.length!==n){errors.push('Fila AED inválida');continue}
   for(const v of r){if(typeof v==='string'&&v.length<=2000)continue;if(v&&typeof v==='object'&&Object.keys(v).length===1&&Number.isInteger(v.answer)&&v.answer>=0&&v.answer<(q.data.fields?.length||0))used.push(v.answer);else errors.push('Celda AED inválida')}
  }
 }
 need(used.length===q.data.fields?.length&&new Set(used).size===used.length,'Cada respuesta debe aparecer exactamente una vez en el documento');
 return errors
}
function aedDocumentHTML(q,control){
 const d=q.data?.documentLayout;if(!d||aedDocumentErrors(q).length)return null;
 return '<section class="aed-document"><header class="aed-document-head"><strong>'+esc(d.title)+'</strong><small>SIMULACIÓN DIDÁCTICA · SIN VALIDEZ OFICIAL</small></header>'+d.blocks.map(b=>'<section class="aed-document-block"><h3>'+esc(b.title)+'</h3><div class="aed-document-scroll"><table>'+(b.columns?'<thead><tr>'+b.columns.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead>':'')+'<tbody>'+b.rows.map(r=>'<tr>'+r.map((v,i)=>typeof v==='string'?(!b.columns&&i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>'):'<td class="aed-answer">'+control(q.data.fields[v.answer],v.answer)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>').join('')+'<footer>Documento educativo · datos ficticios</footer></section>'
}
