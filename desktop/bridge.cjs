const fs=require('node:fs/promises');
const path=require('node:path');
const MAX_WORKSPACE=180*1024*1024;
function validateWorkspace(raw){if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_WORKSPACE)throw Error('Proyecto demasiado grande o no válido.');let x;try{x=JSON.parse(raw)}catch{throw Error('JSON de proyecto no válido.')}if(x?.schemaVersion!=='1.0'||!Array.isArray(x.items)||!Array.isArray(x.documents)||!x.project||!Array.isArray(x.project.stages))throw Error('Formato de proyecto no válido.');return raw;}
async function loadWorkspace(file){try{return validateWorkspace(await fs.readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}}
async function saveWorkspace(file,raw){validateWorkspace(raw);await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});let temp=file+'.tmp-'+process.pid;try{let fd=await fs.open(temp,'wx',0o600);try{await fd.writeFile(raw,'utf8');await fd.sync()}finally{await fd.close()}let prior=await loadWorkspace(file);if(prior!==null){let bak=file+'.bak',tmpBak=bak+'.tmp-'+process.pid;try{await fs.writeFile(tmpBak,prior,{mode:0o600,flag:'wx'});await fs.rename(tmpBak,bak)}finally{await fs.rm(tmpBak,{force:true})}}await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true})}}
function requestSpec(x){if(!x||!['openai','compatible','ollama'].includes(x.provider)||typeof x.model!=='string'||!x.model.trim()||x.model.length>200||typeof x.prompt!=='string'||!x.prompt.trim()||x.prompt.length>200000||!Number.isInteger(x.maxTokens)||x.maxTokens<500||x.maxTokens>16000||typeof x.apiKey!=='string'||x.apiKey.length>4096||/[\r\n]/.test(x.apiKey))throw Error('Configuración de IA no válida.');let u;try{u=new URL(x.endpoint)}catch{throw Error('Endpoint no válido.')}if(u.username||u.password||u.search||u.hash)throw Error('No incluyas credenciales ni parámetros en el endpoint.');if(x.provider==='openai'&&(u.href!=='https://api.openai.com/v1/chat/completions'||!x.apiKey.trim()))throw Error('Usa el endpoint oficial de OpenAI y una clave válida.');if(x.provider==='compatible'&&u.protocol!=='https:')throw Error('La API compatible debe utilizar HTTPS.');if(x.provider==='ollama'&&(!['http:','https:'].includes(u.protocol)||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.pathname!=='/v1/chat/completions'))throw Error('Ollama debe usar un endpoint local /v1/chat/completions.');let body={model:x.model.trim(),messages:[{role:'user',content:x.prompt}],...(x.provider==='openai'?{max_completion_tokens:x.maxTokens}:{max_tokens:x.maxTokens})};return{url:u.href,headers:{'Content-Type':'application/json',...(x.apiKey?{Authorization:'Bearer '+x.apiKey}:{})},body:JSON.stringify(body)}}
async function generate(x,fetcher=fetch){let spec=requestSpec(x),response;try{response=await fetcher(spec.url,{method:'POST',headers:spec.headers,body:spec.body,redirect:'error',signal:AbortSignal.timeout(120000)})}catch{throw Error('No se pudo conectar con el proveedor de IA o se agotó el tiempo de respuesta.')}if(!response.ok){await response.body?.cancel();throw Error('El proveedor devolvió HTTP '+response.status+'. '+({400:'Revisa el modelo, parámetros y tamaño del encargo.',401:'La clave API no es válida o ha caducado.',403:'La clave no tiene permiso para este modelo o proyecto.',404:'Comprueba el modelo y el endpoint.',429:'Límite de solicitudes o saldo/cuota del proveedor agotados.',500:'Error interno del proveedor; vuelve a intentarlo.',503:'Servicio temporalmente no disponible.'}[response.status]||'Revisa modelo, clave, límites y endpoint.'))}let reader=response.body?.getReader();if(!reader)throw Error('Respuesta vacía.');let chunks=[],size=0;try{while(true){let {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4*1024*1024)throw Error('Respuesta de IA demasiado grande.');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}let j;try{j=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Error('El proveedor no devolvió JSON compatible.')}const choice=j?.choices?.[0];if(choice?.finish_reason==='length')throw Error('Respuesta truncada por límite de tokens de salida. Reduce el tamaño del lote o aumenta los tokens máximos en Configuración. No se ha incorporado ninguna actividad.');if(choice?.finish_reason==='content_filter'||choice?.message?.refusal)throw Error('El proveedor no ha completado el encargo. Revisa las instrucciones o utiliza otro modelo autorizado.');let content=choice?.message?.content;if(typeof content!=='string'||!content.trim())throw Error('La respuesta no contiene texto de actividad.');let usage=j?.usage,prompt=usage?.prompt_tokens,completion=usage?.completion_tokens;return{content,...(Number.isSafeInteger(prompt)&&prompt>=0&&Number.isSafeInteger(completion)&&completion>=0?{usage:{prompt_tokens:prompt,completion_tokens:completion}}:{})};}
// The portable executable is unpacked in a temporary directory by electron-builder.
// Use its original directory, never the temporary extraction path. Credentials stay
// in the normal OS userData directory and are deliberately not transported.
function workspaceLocation(userData,env=process.env,platform=process.platform){
 const p=platform==='win32'?path.win32:path.posix;
 const portable=platform==='win32'&&Object.hasOwn(env,'PORTABLE_EXECUTABLE_DIR');
 if(portable&&(!env.PORTABLE_EXECUTABLE_DIR||!p.isAbsolute(env.PORTABLE_EXECUTABLE_DIR)))throw Error('Ruta portable no válida. No se usará una carpeta alternativa.');
 const directory=portable?p.join(p.normalize(env.PORTABLE_EXECUTABLE_DIR),'AulaFP360-datos'):userData;
 return {portable,directory,file:p.join(directory,'workspace.json')};
}
async function prepareWorkspace(location){
 // Check writability before opening an empty workspace, without touching prior data.
 // A failed removable drive must not silently switch to a different workspace.
 await fs.mkdir(location.directory,{recursive:true,mode:0o700});
 let probe=await fs.mkdtemp(path.join(location.directory,'.studio-write-'));
 await fs.rmdir(probe);
 return location.file;
}
// Chromium and Node can spell the same Windows path differently (8.3 aliases,
// escaping and drive-letter casing). Resolve the physical path, retaining the
// exact internal ASAR member. Do not permit a directory or a wildcard.
function localEntryGuard(index,platform=process.platform,realpath=require('node:fs').realpathSync.native){
 const {fileURLToPath}=require('node:url'),p=platform==='win32'?path.win32:path.posix;
 function identity(raw){
  const normalized=p.normalize(raw);
  if(!p.isAbsolute(normalized))throw Error('Ruta no absoluta');
  const components=normalized.split(p.sep),archive=components.findIndex(c=>c.toLowerCase().endsWith('.asar'));
  const physical=archive<0?normalized:components.slice(0,archive+1).join(p.sep);
  const member=archive<0?'':components.slice(archive+1).join('/');
  return JSON.stringify([realpath(physical),member]);
 }
 const expected=identity(index);
 return input=>{try{
  const u=new URL(input);
  if(u.protocol!=='file:'||u.hostname||u.search||u.hash||u.username||u.password)return false;
  return identity(fileURLToPath(u,{windows:platform==='win32'}))===expected;
 }catch{return false}};
}
module.exports={loadWorkspace,saveWorkspace,validateWorkspace,requestSpec,generate,workspaceLocation,prepareWorkspace,localEntryGuard};
