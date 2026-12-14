const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),http=require('node:http');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync('web-dist/'+f);
const original=JSON.parse(read('version.json'));
const next=structuredClone(original),program=next.files.at(-1);
const edited=Buffer.concat([read(program.file),Buffer.from('\n')]);
program.file=hash(edited)+'.txt';program.size=edited.length;
next.version='aabbccdd0011';next.game=hash(Buffer.concat([fs.readFileSync('releases/index.html'),Buffer.from('\n')]));
let manifest=original,broken=false,requests=[];
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice('/s/test/'.length)||'index.html';
 if(!/^[a-z0-9.]+$/.test(name)){res.writeHead(404);return res.end()}
 if(name.endsWith('.txt'))requests.push(name);
 res.setHeader('Content-Type',name.endsWith('.html')?'text/html':name.endsWith('.js')?'application/javascript':'text/plain');
 if(name==='version.json')return res.end(JSON.stringify(manifest));
 if(name===program.file)return res.end(broken?'damaged':edited);
 if(!fs.existsSync('web-dist/'+name)){res.writeHead(404);return res.end()}
 res.end(read(name))
});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const ctx=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const p=await ctx.newPage(),errors=[];// CI software rasterization stalls touch dispatch. Keep the simulation and DOM live.
if(process.env.CI)await p.addInitScript(()=>{
 for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[fn]=()=>{};
});
p.on('pageerror',e=>errors.push(e.message));
  const check=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await p.goto('http://127.0.0.1:'+server.address().port+'/s/test/');
  await p.waitForFunction('window.rideMode?.()==="home"');
  assert.equal(requests.length,10);
  await p.evaluate(()=>localStorage.setItem('save-check','keep'));
  await p.tap('#start');await p.waitForFunction('travel>1');
  manifest=next;requests=[];await check();
  await p.waitForFunction("document.querySelector('#versionPrompt span').textContent.includes('发现新版')");
  assert(await p.isHidden('#versionPrompt'));
  await p.tap('#pause');await p.tap('#back');
  const btn='#versionPrompt button:first-of-type';
  await p.waitForFunction('window.rideMode()==="home"');broken=true;await p.locator(btn).evaluate(el=>el.click());await p.waitForSelector('#versionPrompt:has-text("更新失败")');
  assert.equal(await p.evaluate('window.rideMode()'),'home');
  broken=false;requests=[];await p.locator(btn).evaluate(el=>el.click());
  await p.waitForFunction(v=>document.documentElement.dataset.version===v,next.version);
  assert.deepEqual(requests,[program.file]);assert.equal(await p.evaluate('localStorage.getItem("save-check")'),'keep');
  manifest={...next,version:'deadbeefaaaa',game:'0'.repeat(64)};
  await p.reload();await p.waitForFunction(v=>document.documentElement.dataset.version===v,next.version);
  assert.deepEqual(errors,[]);
  console.log('Verified first load, racing deferral, corrupt download, single-file upgrade, save retention and rollback');
 }finally{await b.close();server.close()}
})()
