// Actual packaged Electron application, not a browser imitation.
const {_electron}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'studio-electron-audit-'));
 const portable=path.join(dir,'portable');
 await fs.mkdir(portable);
 const executablePath=path.resolve(process.env.STUDIO_AUDIT_EXE||'dist/win-unpacked/AulaFP360 Studio.exe');
 const mode=process.env.STUDIO_AUDIT_MODE==='local'?'local':'portable';
 const env={...process.env,APPDATA:path.join(dir,'appdata'),PORTABLE_EXECUTABLE_DIR:portable};
 if(mode==='local')delete env.PORTABLE_EXECUTABLE_DIR;
 const launch=()=>_electron.launch({executablePath,args:['--user-data-dir='+path.join(dir,'profile')],env,timeout:60000});
 let app;
 try{
  app=await launch();
  let page=await app.firstWindow();
  await page.waitForFunction(expected=>typeof desktopReady!=='undefined'&&desktopReady&&document.querySelector('#storageStatus').textContent.includes(expected),mode==='local'?'Guardado en disco':'Guardado en unidad portable',{timeout:30000});
  assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await page.evaluate(()=>window.studioDesktop.workspaceMode()),mode);
  const profile={version:1,teacherName:'Docente de auditoría',teacherEmail:'docente@example.invalid',provider:'openai',endpoint:'https://api.openai.com/v1/chat/completions',model:'modelo-ficticio',maxTokens:8000,pinVerifier:null};
  const key='clave-ficticia-solo-pruebas';
  const stored=await page.evaluate(({profile,key})=>window.studioDesktop.saveSettings({settings:profile,apiKey:key,clearApiKey:false}),{profile,key});
  assert.equal(stored.hasApiKey,true);assert.equal(stored.apiKey,undefined);
  const settingsPath=path.join(await app.evaluate(({app})=>app.getPath('userData')),'settings.json');
  assert.ok(!(await fs.readFile(settingsPath,'utf8')).includes(key));
  const workspace=mode==='local'?path.join(path.dirname(settingsPath),'workspace.json'):path.join(portable,'AulaFP360-datos','workspace.json');
  const count=await page.evaluate(async()=>{loadDemo();await desktopWrite;return DB.items.length});
  assert.ok(count>0);
  assert.equal(JSON.parse(await fs.readFile(workspace,'utf8')).items.length,count);
  assert.ok((await fs.stat(workspace+'.bak')).isFile());
  await page.screenshot({path:'desktop-audit.png',fullPage:true});
  await app.close();app=null;
  app=await launch();page=await app.firstWindow();
  await page.waitForFunction(expected=>typeof desktopReady!=='undefined'&&desktopReady&&document.querySelector('#storageStatus').textContent.includes(expected),mode==='local'?'Guardado en disco':'Guardado en unidad portable',{timeout:30000});
  assert.equal(await page.evaluate(()=>DB.items.length),count);
  const reloaded=await page.evaluate(()=>window.studioDesktop.loadSettings());
  assert.equal(reloaded.teacherName,profile.teacherName);assert.equal(reloaded.hasApiKey,true);assert.equal(reloaded.apiKey,undefined);
  await page.evaluate(profile=>window.studioDesktop.saveSettings({settings:profile,apiKey:'',clearApiKey:true}),profile);
  assert.equal((await page.evaluate(()=>window.studioDesktop.loadSettings())).hasApiKey,false);
  console.log('Electron Windows: arranque, IPC, guardado portable, copia, reapertura y credenciales verificadas.');
 }finally{if(app){try{const current=await app.firstWindow();await current.screenshot({path:'desktop-audit-final.png',fullPage:true})}catch{}await app.close()}await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
