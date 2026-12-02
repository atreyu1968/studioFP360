// Integration test using real Electron, real renderer and real IPC.
// Run with the Electron executable, not Node. Uses only synthetic data.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs/promises');
const {mkdtempSync,mkdirSync}=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=mkdtempSync(path.join(os.tmpdir(),'studio-electron-smoke-'));
const profile=path.join(root,'profile');
mkdirSync(profile,{recursive:true});
app.setPath('userData',profile);
const portable=process.argv.includes('--studio-test-portable');
if(portable&&process.platform!=='win32')throw Error('Esta prueba portable requiere Windows');
const portableRoot=path.join(root,'USB ficticio');
if(portable){mkdirSync(portableRoot,{recursive:true});process.env.PORTABLE_EXECUTABLE_DIR=portableRoot}
else delete process.env.PORTABLE_EXECUTABLE_DIR;
const mode=portable?'portable':'local';
const dataDir=portable?path.join(portableRoot,'AulaFP360-datos'):profile;
let timer=setTimeout(()=>{console.error('Tiempo agotado en prueba Electron');app.exit(1)},60000);
async function cleanup(code){
 clearTimeout(timer);
 try{await fs.rm(root,{recursive:true,force:true})}catch{}
 app.exit(code);
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn){
 for(let i=0;i<100;i++){if(await fn())return;await pause(150)}
 throw Error('Condición de arranque o guardado no satisfecha');
}
app.once('browser-window-created',(_e,win)=>{
 win.webContents.once('did-finish-load',async()=>{
  try{
   assert.equal(win.webContents.getLastWebPreferences().contextIsolation,true);
   assert.equal(win.webContents.getLastWebPreferences().nodeIntegration,false);
   const js=s=>win.webContents.executeJavaScript(s);
   await waitFor(()=>js('desktopReady===true'));
   assert.equal(await js('window.studioDesktop.workspaceMode()'),mode);
   assert.equal(await js('typeof require'),'undefined');
   await js("loadDemo();DB.project.title='Prueba Electron RC2';persist()");
   const file=path.join(dataDir,'workspace.json');
   await waitFor(async()=>{try{return JSON.parse(await fs.readFile(file,'utf8')).project.title==='Prueba Electron RC2'}catch{return false}});
   await js("DB.project.title='Prueba Electron RC2 · segunda edición';persist()");
   await waitFor(async()=>{try{return JSON.parse(await fs.readFile(file,'utf8')).project.title.endsWith('segunda edición')}catch{return false}});
   assert.equal(JSON.parse(await fs.readFile(file+'.bak','utf8')).project.title,'Prueba Electron RC2');
   await new Promise((resolve,reject)=>{
    win.webContents.once('did-finish-load',resolve);
    win.webContents.once('did-fail-load',()=>reject(Error('Falló la recarga')));
    win.webContents.reload();
   });
   await waitFor(()=>js('desktopReady===true'));
   assert.equal(await js('DB.project.title'),'Prueba Electron RC2 · segunda edición');
   assert.equal(await js('DB.items.length>0'),true);
   const settings={version:1,teacherName:'Docente ficticio',teacherEmail:'demo@example.invalid',provider:'openai',endpoint:'https://api.openai.com/v1/chat/completions',model:'',maxTokens:8000,pinVerifier:null};
   await js('window.studioDesktop.saveSettings('+JSON.stringify({settings,apiKey:'',clearApiKey:false})+')');
   assert.equal(JSON.parse(await fs.readFile(path.join(profile,'settings.json'),'utf8')).settings.teacherName,settings.teacherName);
   if(portable){
    await assert.rejects(fs.stat(path.join(profile,'workspace.json')),e=>e.code==='ENOENT');
    await assert.rejects(fs.stat(path.join(dataDir,'settings.json')),e=>e.code==='ENOENT');
    const text=await js("document.getElementById('storageStatus').textContent");
    assert.ok(text.includes('unidad portable'),text);
   }
   console.log('Electron real ('+mode+'): arranque, aislamiento, IPC, guardado, copia anterior, recarga y separación de configuración: OK');
   // Destroy only after verified writes; this is a dedicated test process.
   win.destroy();
   await cleanup(0);
  }catch(e){console.error(e);await cleanup(1)}
 });
});
require('./main.cjs');
