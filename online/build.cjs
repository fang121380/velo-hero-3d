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
let template=html;
media.forEach((path,i)=>{
 const data=fs.readFileSync(path).toString('base64');
 assert(template.includes(data),'Missing embedded asset '+path);
 save(i<4?'音频 '+(i+1):['海岸小镇','青松山谷','跨海大桥','霓虹港湾','云上雪岭'][i-4],data);
 template=template.replace(data,'@@asset'+i+'@@')
});
save('游戏程序',template);
const entry=fs.readFileSync('online/index.html');
fs.writeFileSync(dir+'index.html',entry);
fs.copyFileSync('online/sw.js',dir+'sw.js');
const release={schema:1,entry:hash(entry),files,game:hash(html)};
const version=hash(JSON.stringify(release)).slice(0,12);
fs.writeFileSync(dir+'version.json',JSON.stringify({...release,version}));
console.log('Version',version,files.map(f=>[f.name,f.size]));
