const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib');
const sha=b=>createHash('sha256').update(b).digest('hex');
function verifyRelease(m,read){
 assert([1,2,3].includes(m.schema),'Unsupported online release schema');
 assert.equal(m.files.length,m.schema===3?12:10);
 const assets=m.files.map(f=>{
  assert(/^[a-f0-9]{64}\.txt$/.test(f.file));
  const b=read(f.file);assert.equal(b.length,f.size);assert.equal(sha(b)+'.txt',f.file);
  return b
 });
 if(m.schema===1){
  assert.equal(sha(assets[9].toString().replace(/@@asset(\d)@@/g,(_,i)=>assets[i].toString())),m.game);
  return
 }
 const {version,...release}=m;
 assert.equal(sha(JSON.stringify(release)).slice(0,12),version,'Online release identity mismatch');
 const program=assets[9].toString();
 assert(!program.includes('@@asset')&&program.includes('const BLENDER_ART_GZIP=["","","","",""]')&&program.includes('assets.afterFirstRace()'),'Online program must lazy load its media');
 if(m.schema===3){
  assert(program.includes('const PILOT_ART_GZIP=["",""]'),'Role models must not be loaded during startup');
  for(const [i,id] of ['cow','titan'].entries()){
   const mesh=JSON.parse(gunzipSync(Buffer.from(assets[10+i].toString(),'base64'),{maxOutputLength:3_400_000}));
   assert(mesh.id===id&&mesh.version===1&&mesh.parts?.length>0,'Missing or wrong published rider: '+id)
  }
 }
}
if(require.main===module){
 const root=process.argv[2]||'web-dist',read=f=>fs.readFileSync(path.join(root,f)),m=JSON.parse(read('version.json'));
 verifyRelease(m,read);assert.equal(sha(read('index.html')),m.entry);
 const initialBytes=m.files[4].size+m.files[9].size;
 if(m.schema===3)assert(initialBytes<16_000_000,'First payload exceeds 16 MB: '+initialBytes);
 console.log('VALIDATED_ONLINE_RELEASE',JSON.stringify({version:m.version,schema:m.schema,entry:m.entry,offlineSha:m.game,initialBytes,assets:m.files.map(f=>({name:f.name,size:f.size,hash:f.file.slice(0,64)}))}));
}
module.exports={verifyRelease,sha};
