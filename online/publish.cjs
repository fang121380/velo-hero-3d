// Run from the repository root. Never log tickets, account credentials or claim URLs.
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),path=require('node:path');
const crypto=require('node:crypto'),os=require('node:os'),assert=require('node:assert/strict');
const url='https://gicp.fun/s/vyn2vd/',resource='1797228634001214079';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'velo-publish-'));
const env={...process.env};delete env.HSK_FILE_KEY;
const read=f=>fs.readFileSync(path.join('web-dist',f));
const m=JSON.parse(read('version.json'));
const key=process.env.HSK_FILE_KEY;
function upload(file){
 const args=['exec','--yes','--package=@aweray/hsk-cli@0.11.25','--','hsk-cli','file-hosting','update',file,'--resource-id',resource,'--yes','--json'];
 if(key)args.push('--api-key-stdin');
 let out;
 try{out=execFileSync('npm',args,{env,input:key?key+'\n':'',stdio:['pipe','pipe','pipe'],timeout:300000})}
 catch(e){let code;try{code=JSON.parse(e.stdout).code}catch{}throw Error('Hosting update failed: '+(code||'check login and upload limits'))}
 assert(JSON.parse(out).success,'Hosting rejected update')
}
function fetchFile(file){
 return execFileSync('curl',['-fsSL','--retry','2','--max-time','100',url+file+'?release='+Date.now()],{env,maxBuffer:110000000})
}
function pack(folder,name){
 const archive=path.join(dir,name+'.zip');
 execFileSync('zip',['-q',archive,'index.html','sw.js','version.json',...JSON.parse(fs.readFileSync(path.join(folder,'version.json'))).files.map(x=>x.file)],{cwd:folder,env});
 return archive
}
function verify(manifest,reader){
 assert.equal(manifest.schema,1);assert.equal(manifest.files.length,10);
 const assets=manifest.files.map(f=>{
  assert(/^[a-f0-9]{64}\.txt$/.test(f.file));
  const b=reader(f.file);assert.equal(sha(b)+'.txt',f.file);return b.toString()
 });
 assert.equal(sha(assets.pop().replace(/@@asset(\d)@@/g,(_,i)=>assets[i])),manifest.game)
}
try{
 verify(m,read);assert.equal(sha(read('index.html')),m.entry);
 const file=pack('web-dist','game');
 const old=fetchFile(''),prev=path.join(dir,'prev');
 fs.mkdirSync(prev);fs.writeFileSync(path.join(prev,'index.html'),old);
 let backup=path.join(prev,'index.html');
 if(old.includes('id="velo-loader"')){
  const save=name=>{const b=fetchFile(name);fs.writeFileSync(path.join(prev,name),b);return b};
  const prior=JSON.parse(save('version.json'));assert.equal(sha(old),prior.entry);
  save('sw.js');verify(prior,save);backup=pack(prev,'previous')
 }else assert.equal(sha(old),'f94eebc55e58cba653694c89aabfc3e9479cd1eb22d4ea1cb1d78cfa52c94b03','Unexpected live site. Check before replacing.');
 upload(file);
 try{
  let verified=false;
  for(let i=0;i<5;i++){
   if(sha(fetchFile(''))===m.entry&&sha(fetchFile('version.json'))===sha(read('version.json'))){verified=true;break}
   execFileSync('sleep',['5'])
  }
  assert(verified,'Live manifest mismatch');verify(m,fetchFile);
  console.log('Verified',url,m.version)
 }catch(e){upload(backup);assert.equal(sha(fetchFile('')),sha(old));throw Error('Restored previous site. '+e.message)}
}finally{fs.rmSync(dir,{recursive:true,force:true})}
