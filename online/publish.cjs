// Execute from the repository root. Keep credentials out of subprocess arguments and logs.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFile,execFileSync}=require('node:child_process'),{verifyRelease,sha}=require('./validate-release.cjs');
const downloadFile=require('node:util').promisify(execFile);
const url='https://gicp.fun/s/vyn2vd/',resource='1797228634001214079';
const env={...process.env};delete env.HSK_FILE_KEY;
const key=process.env.HSK_FILE_KEY;
const read=f=>fs.readFileSync(path.join('web-dist',f));
const manifest=JSON.parse(read('version.json'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'velo-publish-'));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function upload(file){
 const cli=process.env.VELO_HSK_CLI;
 const args=['file-hosting','update',file,'--resource-id',resource,'--yes','--format','json'];
 if(key)args.push('--api-key-stdin');
 const prefix=cli?[]:['exec','--yes','--package=@aweray/hsk-cli@0.11.25','--','hsk-cli'];
 try{
  const out=execFileSync(cli||'npm',[...prefix,...args],{env,input:key?key+'\n':'',stdio:['pipe','pipe','pipe'],timeout:300000});
  if(!JSON.parse(out).success)throw Error();
 }catch(e){
  let code='';try{code=JSON.parse(e.stdout).code}catch{}
  throw Error('Hosting update failed'+(/^[A-Z0-9_]+$/.test(code)?' ('+code+')':''))
 }
}
async function fetchFile(file,check=()=>true,attempts=4){
 const resource=new URL(file,url);
 for(let i=0;i<attempts;i++){
  resource.searchParams.set('release',Date.now()+'-'+i);
  try{
   const asset=file.endsWith('.txt');
   const {stdout:data}=await downloadFile('curl',[
    '-fsSL','--connect-timeout','12','--speed-time','25','--speed-limit','512',
    '--max-time',asset?'240':'25',resource.href
   ],{env,encoding:'buffer',maxBuffer:100_000_000});
   if(check(data))return data;
   console.warn('Unexpected response for',file||'entry','on attempt',i+1,'bytes',data.length);
  }catch(e){
   console.warn('Read failed for',file||'entry','on attempt',i+1,'curl exit',e.code??'unknown');
  }
  if(i+1<attempts)await wait(1800*(i+1));
 }
 throw Error('Unable to verify '+(file||'production entry'));
}
function pack(folder,name,files){
 const archive=path.join(dir,name+'.zip');
 execFileSync('zip',['-q',archive,...files],{cwd:folder,env});
 return archive
}
async function mirror(m,folder,entry,expected=null){
 const files=m.files.slice();
 const copy=(name,data)=>{if(folder)fs.writeFileSync(path.join(folder,name),data)};
 copy('index.html',entry);
 const worker=await fetchFile('sw.js',b=>expected?sha(b)===sha(expected('sw.js')):/serviceWorker|self\.addEventListener/.test(b.toString()));
 copy('sw.js',worker);
 // Recheck successful HTTP responses by digest as a CDN error page can also return 200.
 const hashes=new Map();
 async function download(){
  while(files.length){
   const f=files.shift();
   assert(/^[a-f0-9]{64}\.txt$/.test(f.file));
   const data=await fetchFile(f.file,b=>b.length===f.size&&sha(b)+'.txt'===f.file);
   hashes.set(f.file,data);copy(f.file,data)
  }
 }
 const result=await Promise.allSettled(Array.from({length:3},download));
 for(const outcome of result)if(outcome.status==='rejected')throw outcome.reason;
 verifyRelease(m,name=>hashes.get(name))
}

(async()=>{
 try{
  verifyRelease(manifest,read);
  const entry=read('index.html');
  assert.equal(sha(entry),manifest.entry);
  const files=['index.html','sw.js','version.json',...manifest.files.map(x=>x.file)];
  const next=pack('web-dist','game',files);
  const priorDir=path.join(dir,'prior');
  fs.mkdirSync(priorDir);
  const oldEntry=await fetchFile('');
  let priorArchive;
  let priorManifest;
  if(oldEntry.includes('id="velo-loader"')){
   priorManifest=await fetchFile('version.json',b=>{
    try{return JSON.parse(b).entry===sha(oldEntry)}catch{return false}
   });
   const m=JSON.parse(priorManifest);
   if(m.version===manifest.version){
    assert.equal(sha(priorManifest),sha(read('version.json')));
    await mirror(manifest,null,oldEntry,read);
    console.log('Verified existing live version',manifest.version);
    return
   }
   const local=process.env.VELO_PRIOR_WEB;
   if(local){
    const from=name=>fs.readFileSync(path.join(local,name));
    assert.deepEqual(from('index.html'),oldEntry);
    assert.deepEqual(from('version.json'),priorManifest);
    verifyRelease(m,from);
    const worker=await fetchFile('sw.js',b=>sha(b)===sha(from('sw.js')));
    assert.deepEqual(worker,from('sw.js'));
    priorArchive=pack(local,'previous',['index.html','sw.js','version.json',...m.files.map(x=>x.file)]);
   }else{
    await mirror(m,priorDir,oldEntry);
    fs.writeFileSync(path.join(priorDir,'version.json'),priorManifest);
    priorArchive=pack(priorDir,'previous',['index.html','sw.js','version.json',...m.files.map(x=>x.file)]);
   }
   console.log('Verified rollback package for',m.version);
  }else{
   assert.equal(sha(oldEntry),'f94eebc55e58cba653694c89aabfc3e9479cd1eb22d4ea1cb1d78cfa52c94b03','Unexpected live entry');
   priorArchive=path.join(priorDir,'index.html');
   fs.writeFileSync(priorArchive,oldEntry);
  }
  // Detect a publish from another session while mirroring the production files.
  await fetchFile(priorManifest?'version.json':'',b=>sha(b)===sha(priorManifest||oldEntry),1);
  if(process.env.VELO_PUBLISH_PRECHECK==='1')return;
  upload(next);
  try{
   await fetchFile('',b=>sha(b)===manifest.entry,6);
   await fetchFile('version.json',b=>sha(b)===sha(read('version.json')),6);
   await mirror(manifest,null,entry,read);
   console.log('Verified',url,manifest.version)
  }catch(e){
   upload(priorArchive);
   await fetchFile('',b=>sha(b)===sha(oldEntry),6);
   if(priorManifest)await fetchFile('version.json',b=>sha(b)===sha(priorManifest),6);
   throw Error('Restored previous site. '+e.message)
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message);process.exitCode=1})
