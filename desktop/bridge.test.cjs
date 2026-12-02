const test=require('node:test');const assert=require('node:assert/strict');const {mkdtemp,readFile,rm}=require('node:fs/promises');const {tmpdir}=require('node:os');const path=require('node:path');const B=require('./bridge.cjs');
const sample={schemaVersion:'1.0',items:[],documents:[],project:{stages:[]}};
const req={provider:'openai',endpoint:'https://api.openai.com/v1/chat/completions',model:'test',apiKey:'ficticia',prompt:'Ejercicio ficticio',maxTokens:800};
test('guardado atómico, copia y rechazo de JSON inválido',async()=>{let d=await mkdtemp(path.join(tmpdir(),'studio-'));try{let f=path.join(d,'workspace.json');assert.equal(await B.loadWorkspace(f),null);let a=JSON.stringify(sample);await B.saveWorkspace(f,a);let b=JSON.stringify({...sample,plans:[]});await B.saveWorkspace(f,b);assert.equal(await B.loadWorkspace(f),b);assert.equal(await readFile(f+'.bak','utf8'),a);await assert.rejects(B.saveWorkspace(f,'malformado'));assert.equal(await B.loadWorkspace(f),b)}finally{await rm(d,{recursive:true,force:true})}});
test('endpoint, límites y credenciales',()=>{assert.equal(B.requestSpec(req).url,req.endpoint);assert.throws(()=>B.requestSpec({...req,endpoint:'https://ejemplo.invalid/v1/chat/completions'}));assert.throws(()=>B.requestSpec({...req,provider:'compatible',endpoint:'http://ejemplo.invalid/v1/chat/completions'}));assert.throws(()=>B.requestSpec({...req,provider:'ollama',endpoint:'http://192.168.1.1:11434/v1/chat/completions'}));assert.equal(B.requestSpec({...req,provider:'ollama',endpoint:'http://127.0.0.1:11434/v1/chat/completions',apiKey:''}).url,'http://127.0.0.1:11434/v1/chat/completions')});
test('petición explícita y respuesta API simulada',async()=>{let r=await B.generate(req,async(u,o)=>{assert.equal(u,req.endpoint);assert.equal(o.redirect,'error');assert.equal(o.headers.Authorization,'Bearer ficticia');assert.equal(JSON.parse(o.body).max_completion_tokens,800);return new Response(JSON.stringify({choices:[{message:{content:'{"items":[]}'}}],usage:{prompt_tokens:50,completion_tokens:10}}),{status:200})});assert.equal(r.content,'{"items":[]}');assert.deepEqual(r.usage,{prompt_tokens:50,completion_tokens:10});await assert.rejects(B.generate(req,async()=>new Response('error',{status:401})),/HTTP 401/)});

test('modo portable Windows conserva los datos junto al ejecutable y no en la extracción temporal',()=>{
 let r=B.workspaceLocation('C:\\Users\\Demo\\AppData\\Roaming\\Studio',{PORTABLE_EXECUTABLE_DIR:'E:\\FP360'},'win32');
 assert.deepEqual(r,{portable:true,directory:'E:\\FP360\\AulaFP360-datos',file:'E:\\FP360\\AulaFP360-datos\\workspace.json'});
 assert.equal(B.workspaceLocation('C:\\Studio',{},'win32').file,'C:\\Studio\\workspace.json');
 assert.equal(B.workspaceLocation('/home/demo/studio',{PORTABLE_EXECUTABLE_DIR:'/tmp/ignored'},'linux').file,'/home/demo/studio/workspace.json');
 assert.throws(()=>B.workspaceLocation('C:\\Studio',{PORTABLE_EXECUTABLE_DIR:'relativa'},'win32'),/Ruta portable/);
 assert.throws(()=>B.workspaceLocation('C:\\Studio',{PORTABLE_EXECUTABLE_DIR:''},'win32'),/Ruta portable/);
});
test('preparación de carpeta de datos y rechazo de destino no disponible',async()=>{
 const d=await mkdtemp(path.join(tmpdir(),'studio-portable-'));
 try{
 const location={directory:path.join(d,'datos'),file:path.join(d,'datos','workspace.json')};
 assert.equal(await B.prepareWorkspace(location),location.file);
 assert.equal(await B.loadWorkspace(location.file),null);
 await B.saveWorkspace(location.file,JSON.stringify(sample));
 assert.equal(await B.prepareWorkspace(location),location.file);
 assert.equal(await B.loadWorkspace(location.file),JSON.stringify(sample));
 await assert.rejects(B.prepareWorkspace({directory:location.file,file:path.join(location.file,'workspace.json')}));
 }finally{await rm(d,{recursive:true,force:true})}
});

test('control de origen: alias de la ruta física ASAR no autorizan otros miembros',()=>{
 const expected='C:\\Users\\Runner Admin\\AppData\\Studio\\resources\\app.asar';
 const short='C:\\Users\\RUNNER~1\\AppData\\Studio\\resources\\app.asar';
 const resolve=p=>{if([expected,short].includes(p))return expected;throw Error('No existe')};
 const guard=B.localEntryGuard(expected+'\\index.html','win32',resolve);
 assert.equal(guard('file:///C:/Users/Runner%20Admin/AppData/Studio/resources/app.asar/index.html'),true);
 assert.equal(guard('file:///C:/Users/RUNNER~1/AppData/Studio/resources/app.asar/index.html'),true);
 for(const url of [
  'file:///C:/Users/RUNNER~1/AppData/Studio/resources/app.asar/desktop/main.cjs',
  'file:///C:/Users/RUNNER~1/AppData/Studio/resources/app.asar/index.html?x=1',
  'file:///C:/Users/RUNNER~1/AppData/Studio/resources/app.asar/index.html#x',
  'file:///C:/other/app.asar/index.html',
  'file://server/share/index.html',
  'https://example.invalid/index.html',
  'data:text/html,test'
 ])assert.equal(guard(url),false,url);
});
test('control de origen: ruta local real, espacios y archivo diferente',async()=>{
 const d=await mkdtemp(path.join(tmpdir(),'studio guard '));
 try{
 const {writeFile}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
 const index=path.join(d,'index.html'),other=path.join(d,'other.html');
 await writeFile(index,'studio');await writeFile(other,'otro');
 const guard=B.localEntryGuard(index);
 assert.equal(guard(pathToFileURL(index).href),true);
 assert.equal(guard(pathToFileURL(other).href),false);
 assert.equal(guard(pathToFileURL(index).href+'?x=1'),false);
 }finally{await rm(d,{recursive:true,force:true})}
});
