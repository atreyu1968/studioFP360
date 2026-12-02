// Teacher-only editor for declarative AED formulas.
function aedEditorAllowed(q){return !['xlsx_submission','docx_submission'].includes(q.type)}
function aedFormulaNode(i,node,path='',depth=0){
 if(depth>20)return '<p>Profundidad máxima excedida.</p>';
 const p=esc(path),handler=(action)=>'aedFormulaChange('+i+',\''+p+'\',\''+action+'\',this.value)';
 const kind=typeof node==='number'?'constant':node&&Object.hasOwn(node,'field')?'field':'operation';
 const options=(xs,v)=>xs.map(([k,label])=>'<option value="'+esc(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+esc(label)+'</option>').join('');
 let html='<div class="step"><label>Elemento<select onchange="'+handler('kind')+'">'+options([['constant','Valor constante'],['field','Otro campo'],['operation','Operación']],kind)+'</select></label>';
 if(kind==='constant')html+='<label>Valor<input type="number" step="any" value="'+esc(node)+'" onchange="'+handler('constant')+'"></label>';
 else if(kind==='field')html+='<label>Campo de referencia<select onchange="'+handler('field')+'"><option value="">Seleccionar…</option>'+options(edit.data.fields.flatMap((f,j)=>j!==i&&f.kind==='number'?[[j,(j+1)+' · '+f.label]]:[]),node.field)+'</select></label>';
 else{html+='<label>Operador<select onchange="'+handler('op')+'">'+options([['add','Sumar'],['sub','Restar'],['mul','Multiplicar'],['div','Dividir'],['round','Redondear (segundo operando: decimales)']],node?.op)+'</select></label>';if(Array.isArray(node?.args)&&node.args.length===2)html+=aedFormulaNode(i,node.args[0],path+'0',depth+1)+aedFormulaNode(i,node.args[1],path+'1',depth+1)}
 return html+'</div>'
}
function aedFormulaChange(i,path,action,value){
 try{const f=edit.data.fields[i];if(!f||f.kind!=='number'||!/^[01]{0,20}$/.test(path))throw Error('Campo o ruta inválidos');let owner=f,key='formula';for(const part of path){owner=owner[key].args;key=Number(part)}const node=owner[key];if(action==='kind'){owner[key]=value==='constant'?0:value==='field'?{field:-1}:{op:'add',args:[0,0]}}else if(action==='constant'){if(value.trim()===''||!Number.isFinite(Number(value)))throw Error('Introduce un número válido');owner[key]=Number(value)}else if(action==='field'){owner[key]={field:value===''?-1:Number(value)}}else if(action==='op'){if(!['add','sub','mul','div','round'].includes(value))throw Error('Operación no válida');owner[key]={op:value,args:node.args}}else throw Error('Acción inválida');editor()}catch(e){notify(e.message)}
}
function aedFormulaPanel(q,f,i){if(!aedEditorAllowed(q)||f.kind!=='number')return '';return Object.hasOwn(f,'formula')?'<div class="card"><b>Fórmula de solución</b>'+aedFormulaNode(i,f.formula)+'<button onclick="aedFormulaToggle('+i+',false)">Usar solución fija</button></div>':'<button onclick="aedFormulaToggle('+i+',true)">Definir fórmula de solución</button>'}
function aedFormulaToggle(i,on){const f=edit.data.fields[i];if(on)f.formula=Number.isFinite(f.correct)?f.correct:0;else delete f.formula;editor()}
function aedRecalculate(q){const fs=q.data?.fields;if(!Array.isArray(fs)||!fs.some(f=>f&&Object.hasOwn(f,'formula')))return;if(!aedEditorAllowed(q))throw Error('Este tipo no admite fórmulas');const values=aedResolve(fs);fs.forEach((f,i)=>{if(Object.hasOwn(f,'formula'))f.correct=values[i]})}
function aedRefreshSolutions(){try{aedRecalculate(edit);editor();notify('Soluciones recalculadas.')}catch(e){notify(e.message)}}
function aedRemoveField(i){const fs=edit.data.fields;if(fs.some(f=>Object.hasOwn(f,'formula'))){notify('Retira las fórmulas antes de eliminar campos para no alterar sus referencias.');return}fs.splice(i,1);editor()}
