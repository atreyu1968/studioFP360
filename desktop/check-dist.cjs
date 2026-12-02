const fs=require('node:fs/promises');
const {createReadStream}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const target=process.argv[2],dir=path.join(__dirname,'..','dist');
 const entries=(await fs.readdir(dir,{withFileTypes:true})).filter(e=>e.isFile()&&/\.(exe|AppImage|deb|dmg)$/.test(e.name)).map(e=>e.name).sort();
 const patterns={
  'windows-x64':[/windows-x64-setup\.exe$/,/windows-x64-portable\.exe$/],
  'linux-x64':[/\.AppImage$/,/\.deb$/],
  'macos':[/macos-x64\.dmg$/,/macos-arm64\.dmg$/]
 };
 assert.ok(Object.hasOwn(patterns,target),'Destino no reconocido');
 for(const rx of patterns[target])assert.equal(entries.filter(name=>rx.test(name)).length,1,'Falta distribución o existen duplicados: '+rx);
 assert.equal(entries.length,patterns[target].length,'Distribuciones inesperadas');
 const hashes=[];
 for(const name of entries){
  const file=path.join(dir,name),stat=await fs.stat(file);
  assert.ok(stat.size>1024*1024,'Distribución demasiado pequeña: '+name);
  const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);
  hashes.push(h.digest('hex')+'  '+name);
  console.log(name+' · '+stat.size+' bytes');
 }
 await fs.writeFile(path.join(dir,'SHA256SUMS.txt'),hashes.join('\n')+'\n');
 console.log('Archivos esperados y SHA-256: OK. No equivale a firma digital ni a prueba de instalación.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
