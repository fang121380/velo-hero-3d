const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const html=fs.readFileSync('releases/index.html','utf8');
assert.equal(hash(html),hash(fs.readFileSync('releases/game.html')));
const dir='web-dist/';
fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
const files=[];
function save(name,data){
 const id=hash(data),file=id+'.txt';
 fs.writeFileSync(dir+file,data);
 files.push({name,file,size:Buffer.byteLength(data)});
 return id
}
const media=[...fs.readdirSync('audio').sort().map(f=>'audio/'+f),...Array.from({length:5},(_,i)=>'artwork/blender-atlases/stage-'+i+'.json.gz')];
assert.equal(media.length,9,'Online format expects four audio assets and five maps');
let template=html;
// Keep the schema-3 shell and the four audio slots. This pack is requested
// when a rider needs a secondary voice/track, never on the critical path.
const soundPack={};
for(const name of ['pilotVoiceBank','duoBgmData']){
 const mark='const '+name+'=',start=template.indexOf(mark)+mark.length;
 const payload=template.slice(start,template.indexOf(';\n',start));
 const bank=JSON.parse(payload);
 for(const [key,item] of name==='duoBgmData'?[['music',bank]]:Object.entries(bank)){
  assert(item.clip.length>1000&&template.includes(item.clip),'Missing pilot take: '+key);
  soundPack[key]=item.clip;template=template.replace(item.clip,'')
 }
}
media.forEach((path,i)=>{
 const data=fs.readFileSync(path).toString('base64');
 const offset=template.indexOf(data);
 assert(offset>=0&&template.indexOf(data,offset+data.length)<0,'Missing or ambiguous embedded asset '+path);
 save(i<4?'音频 '+(i+1):['海岸小镇','青松山谷','跨海大桥','霓虹港湾','云上雪岭'][i-4],i===1?JSON.stringify({native:data,...soundPack}):data);
 template=template.replace(data,'')
});
const end=template.lastIndexOf('</script>');
assert(end>0,'Missing game script footer');
template=template.slice(0,end)+'\n'+fs.readFileSync('online/audio.js','utf8')+'\n'+fs.readFileSync('online/client.js','utf8')+'\n'+template.slice(end);
const actorDir=process.env.VELO_PILOT_DIR||'artwork/pilots';
const actors=['cow','titan'].map(id=>{
 const p=require('node:path').join(actorDir,id+'.json.gz');
 return fs.existsSync(p)?fs.readFileSync(p).toString('base64'):''
});
assert(!actors.some(Boolean)||actors.every(Boolean),'Online build needs both uploaded characters');
const schema=actors.every(Boolean)?3:2;
if(schema===3)for(const a of actors){
 const token='"'+a+'"';
 assert(template.includes(token),'Pilot model missing from offline build');
 template=template.replace(token,'""')
}
save('游戏程序',template);
if(schema===3)actors.forEach((a,i)=>save(['牛来角色','灭爸角色'][i],a));
const entry=fs.readFileSync('online/index.html');
fs.writeFileSync(dir+'index.html',entry);
fs.copyFileSync('online/sw.js',dir+'sw.js');
const release={schema,entry:hash(entry),files,game:hash(html)};
const version=hash(JSON.stringify(release)).slice(0,12);
fs.writeFileSync(dir+'version.json',JSON.stringify({...release,version}));
console.log('Version',version,files.map(f=>[f.name,f.size]));
