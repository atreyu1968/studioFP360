// AED interactive document projection: public data and indexed response slots only.
function aedDocumentSpec(q,raw){
 const x=proDocNormalize(raw);
 if(!['document_form','fields','payroll'].includes(q.type)||!Array.isArray(q.data?.fields))return null;
 if(!['invoice','payroll'].includes(x.kind))return null;
 const fields=q.data.fields;
 const title=x.kind==='invoice'?'FACTURA COMERCIAL':'RECIBO SALARIAL';
 const blocks=[{title:'Identificación',rows:[['Referencia',x.number],['Fecha',x.date],[x.kind==='invoice'?'Proveedor':'Empresa',x.issuer],[x.kind==='invoice'?'Cliente':'Trabajador/a',x.recipient]]}];
 const t=PRO_DOCS[x.kind];
 blocks.push({title:x.kind==='invoice'?'Condiciones comerciales':'Datos del periodo y remuneración',rows:t.fields.map(([k,l,y])=>[l,proDocDisplay(x.fields[k],y)])});
 if(x.rows.length)blocks.push({title:'Partidas',columns:t.rows.map(([l])=>l),rows:x.rows.map(r=>r.map((v,i)=>proDocDisplay(v,t.rows[i][1])))});
 blocks.push({title:'Cumplimentación del documento',rows:fields.map((f,i)=>[f.label,{answer:i}])});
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
