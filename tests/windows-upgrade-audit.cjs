// Real NSIS upgrade between RC3 and RC4 in the same installation and user profile.
const {_electron}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
(async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'studio-upgrade-'));
 const install=path.join(root,'installed'),profileDir=path.join(root,'profile');
 const env={...process.env,APPDATA:path.join(root,'appdata')};delete env.PORTABLE_EXECUTABLE_DIR;
 const profile={version:1,teacherName:'Docente actualización ficticio',teacherEmail:'docente@example.invalid',provider:'openai',endpoint:'https://api.openai.com/v1/chat/completions',model:'modelo-ficticio',maxTokens:8000,pinVerifier:null};
 const fakeKey='clave-ficticia-solo-migracion';
 const installVersion=async(dir,version)=>{
  const candidates=(await fs.readdir(dir)).filter(n=>n.endsWith('-setup.exe'));
  assert.equal(candidates.length,1);assert.ok(candidates[0].includes(version));
  await exec(path.resolve(dir,candidates[0]),['/S','/D='+install],{env,timeout:180000,windowsVerbatimArguments:true});
  await fs.access(path.join(install,'AulaFP360 Studio.exe'))
 };
 const launch=()=>_electron.launch({executablePath:path.join(install,'AulaFP360 Studio.exe'),args:['--user-data-dir='+profileDir],env,timeout:60000});
 let app;
 try{
  await installVersion('rc3/dist','0.4.0-rc.3');
  app=await launch();let page=await app.firstWindow();
  await page.waitForFunction(()=>desktopReady&&document.querySelector('#storageStatus').textContent.includes('Guardado en disco'),{},{timeout:30000});
  assert.match(await page.locator('.sidebottom').innerText(),/Versión 0\.4\.0-rc\.3/);
  const old=await page.evaluate(async({profile,fakeKey})=>{
   loadDemo();
   const p={id:'upgrade-plan',revision:1,group:'Grupo ficticio RC3',year:'2026-2027',title:'Programación anterior',moduleCode:'MIGTEST',moduleName:'Módulo ficticio',curriculum:{moduleCode:'MIGTEST',source:'Datos ficticios',version:'1',confirmed:true,demo:true,criteria:[{ra:'RA1',ce:'CEa'}]},units:[{id:'upgrade-unit',title:'Unidad anterior',period:'1',hours:25,criteria:['RA1 · CEa']}],ceWeights:{},instrumentWeights:{portfolio:60,exam:40},pass:5,coverage:0,requireAllRA:true,allowFailedCE:false};
   planSave(p);
   await window.studioDesktop.saveSettings({settings:profile,apiKey:fakeKey,clearApiKey:false});
   persist();await desktopWrite;return JSON.parse(JSON.stringify(DB))
  },{profile,fakeKey});
  assert.ok(old.items.length>0);assert.ok(old.plans.some(p=>p.id==='upgrade-plan'));
  const storage=await app.evaluate(({app})=>app.getPath('userData'));
  const original=JSON.parse(await fs.readFile(path.join(storage,'workspace.json'),'utf8'));
  const credentials=await fs.readFile(path.join(storage,'settings.json'),'utf8');
  assert.ok(!credentials.includes(fakeKey));
  await app.close();app=null;
  await installVersion('dist','0.4.0-rc.4');
  app=await launch();page=await app.firstWindow();
  await page.waitForFunction(()=>desktopReady&&document.querySelector('#storageStatus').textContent.includes('Guardado en disco'),{},{timeout:30000});
  assert.match(await page.locator('.sidebottom').innerText(),/Versión 0\.4\.0-rc\.4/);
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),storage);
  const after=await page.evaluate(()=>JSON.parse(JSON.stringify(DB)));
  for(const key of ['items','documents','plans','instruments','reports','rosters','curricula','corrections','delivery'])assert.deepEqual(after[key],original[key],key+' cambió durante actualización');
  const saved=await page.evaluate(()=>window.studioDesktop.loadSettings());
  assert.equal(saved.teacherName,profile.teacherName);assert.equal(saved.teacherEmail,profile.teacherEmail);assert.equal(saved.hasApiKey,true);
  assert.equal(await fs.readFile(path.join(storage,'settings.json'),'utf8'),credentials);
  await page.screenshot({path:'desktop-upgrade-audit.png',fullPage:true});
  await page.evaluate(async profile=>window.studioDesktop.saveSettings({settings:profile,apiKey:'',clearApiKey:true}),profile);
  console.log('Actualización NSIS RC3 a RC4: versión nueva, banco, programación, perfil y credencial cifrada conservados.');
 }finally{if(app)await app.close();await fs.rm(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
