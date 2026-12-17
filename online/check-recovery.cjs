/*
 * Local production-shaped server only. Run after node online/build.cjs.
 * VELO_PRIOR_WEB optionally points to a deployed schema-3 web-dist directory.
 * VELO_LOADER_EVIDENCE optionally captures unedited Chromium screenshots.
 */
const {chromium}=require('playwright-core'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {sha,verifyRelease}=require('./validate-release.cjs');
const evidenceDir=process.env.VELO_LOADER_EVIDENCE,comparison=process.env.VELO_LOAD_BASELINE==='1';
function release(dir){
 const read=f=>fs.readFileSync(path.join(dir,f)),m=JSON.parse(read('version.json')),assets={};
 verifyRelease(m,f=>assets[f]=read(f));assert.equal(m.schema,3);
 assert.equal(m.entry,sha(read('index.html')));
 for(const f of ['index.html','version.json','sw.js'])assets[f]=read(f);
 return {m,assets};
}
const current=release('web-dist'),prior=process.env.VELO_PRIOR_WEB?release(process.env.VELO_PRIOR_WEB):null;
const report={version:current.m.version,shellBytes:current.assets['index.html'].length,workerBytes:current.assets['sw.js'].length,firstPayloadBytes:current.m.files[4].size+current.m.files[9].size,comparison};
const base='/s/vyn2vd/',eventLog=[];
let active=current,hold='',fault='',attempts=0,badShell=false;
const pending=new Set();
function resumeTransfers(){hold='';for(const finish of pending)finish()}
const server=http.createServer((req,res)=>{
 const raw=new URL(req.url,'http://127.0.0.1').pathname;
 const name=raw.slice(base.length)||'index.html',body=active.assets[name];
 if(!raw.startsWith(base)||!Buffer.isBuffer(body)){res.writeHead(404);return res.end()}
 eventLog.push(name);
 res.setHeader('Content-Type',name.endsWith('.html')?'text/html;charset=utf-8':name.endsWith('.js')?'application/javascript':name.endsWith('.json')?'application/json':'text/plain');
 res.setHeader('Cache-Control','no-store');
 if(badShell&&name==='index.html')return res.end('<html><script id="velo-loader" data-generation="2">/* broken */</script></html>');
 if(name===fault&&++attempts===1){res.writeHead(503);return res.end('Temporary failure')}
 if(name===hold){
  res.write(body.subarray(0,32768));
  const finish=()=>{res.end(body.subarray(32768));pending.delete(finish)};
  pending.add(finish);res.on('close',()=>pending.delete(finish));return
 }
 res.end(body)
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const findAsset=(i,release=active)=>release.m.files[i].file;
const count=(i,release=active)=>eventLog.filter(x=>x===findAsset(i,release)).length;
const home=(p,v=active.m.version)=>p.waitForFunction(v=>document.documentElement.dataset.version===v&&window.rideMode?.()==='home',v,{timeout:15000,polling:60});
const click=(p,selector)=>p.locator(selector).click({timeout:7000});
const unlock={open:4,wallet:739,owned:[0,1,3],records:[1234,4567,9211,0,0],medals:[2,1,3,2,2]};
async function snap(p,name){
 if(evidenceDir){fs.mkdirSync(evidenceDir,{recursive:true});await p.screenshot({path:path.join(evidenceDir,name+'.png')})}
}
async function mapList(p){
 await click(p,'#mapButton');
 await p.waitForFunction(()=>document.querySelectorAll('#pages button')[1]?.textContent?.match(/未下载|已缓存/),null,{timeout:7000,polling:70});
 return p.locator('#pages button');
}
async function shell(p){
 await p.waitForFunction(async()=>{
  const root=new URL('./',location.href).href;
  return navigator.serviceWorker.controller&&(await (await caches.open('velo-shell:'+root)).match(root))?.headers.get('x-velo-shell')==='2'
 },null,{timeout:15000,polling:80});
}
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-proxy-server','--host-resolver-rules=MAP velo-resume.localhost 127.0.0.1']});
 const errors=[];
 try{
  report.browser=browser.version();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://velo-resume.localhost:'+server.address().port+base;
  async function open({storage=true,saveData=false}={}){
   const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
   const p=await ctx.newPage();
   p.on('pageerror',e=>{errors.push(e.message);console.error('LOADER_BROWSER',e.message)});
   await p.addInitScript(({unlock,storage,saveData})=>{
    if(!localStorage.getItem('coastJourney1')){
     localStorage.setItem('coastJourney1',JSON.stringify(unlock));localStorage.setItem('coastForm','3');localStorage.setItem('coastMute','1')
    }
    if(saveData&&navigator.connection)Object.defineProperty(navigator.connection,'saveData',{value:true});
    if(!storage)Object.defineProperty(window,'caches',{get(){throw Error('Storage disabled')}});
   },{unlock,storage,saveData});
   return {ctx,p};
  }
  {
   const {ctx,p}=await open({saveData:true});hold=findAsset(9);
   await p.goto(url);
   await p.waitForFunction(()=>document.querySelector('main progress')?.value>.85,null,{polling:30,timeout:7000});
   await wait(150);
   report.progressWhileProgramPending=await p.locator('main progress').evaluate(x=>x.value);
   if(!comparison)assert(report.progressWhileProgramPending<1,'startup completion announced before the program was received');
   await snap(p,'loading-phone');
   for(const [width,height,name] of [[320,568,'small'],[844,390,'landscape'],[1366,768,'wide']]){
    await p.setViewportSize({width,height});await wait(70);await snap(p,'loading-'+name);
    const fits=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1);
    if(!comparison)assert(fits,'loading overflow '+name)
   }
   await p.setViewportSize({width:390,height:844});
   resumeTransfers();await home(p);await shell(p);await snap(p,'menu');
   // An unrelated stored response must never become an offline-ready map.
   await p.evaluate(async name=>{
    const root=new URL('./',location.href).href;
    await (await caches.open('velo-v1:'+root)).put(root+name,new Response('damaged cache'));
   },findAsset(5));
   const pine=(await mapList(p)).nth(1);
   report.damagedMapLabel=await pine.textContent();
   await snap(p,'atlas');
   if(!comparison)assert.match(report.damagedMapLabel,/未下载/);
   // Accelerate only the network watchdog, leaving browser/game time alone.
   await p.evaluate(()=>{
    const native=window.setTimeout;
    window.setTimeout=(fn,ms,...rest)=>native(fn,ms===120000||ms===20000?240:ms,...rest)
   });
   hold=findAsset(5);await pine.click();await wait(1450);
   report.timeoutRetryAvailable=await p.locator('#stageDownload button').first().isVisible();
   await snap(p,'timeout');
   assert.equal(await p.evaluate(()=>stage),0);
   resumeTransfers();
   if(!comparison){
    assert(report.timeoutRetryAvailable,'timed-out selection must allow retry');
    fault=findAsset(5);attempts=0;await p.locator('#stageDownload button').first().click();
    await p.waitForFunction(()=>stage===1&&artStage?.index===1,null,{timeout:9000,polling:50});
    assert.equal(attempts,2);fault='';
    report.network503Retried=true;
    assert.equal(await p.locator('#stageDownload').isVisible(),false);
    // Changing maps again should cancel the old transfer without stray prompts.
    hold=findAsset(6);(await mapList(p)).nth(2).click().catch(e=>errors.push(e.message));
    await p.waitForFunction(()=>document.querySelector('#stageDownload progress')?.value>0&&!document.querySelector('#stageDownload').hidden,null,{timeout:7000,polling:40});
    await click(p,'#stageDownload button:last-child');resumeTransfers();await wait(250);
    assert(await p.locator('#stageDownload').isHidden());assert.equal(await p.evaluate(()=>stage),1);
    report.cancelledMapStayedPut=true;
   }else await click(p,'#stageDownload button:last-child');
   eventLog.length=0;
   await click(p,'#start');await p.waitForFunction(()=>state==='play'&&travel>1,null,{timeout:9000,polling:80});await wait(1500);
   report.optionalMapBytesRequestedWithSaveData=[5,6,7,8].reduce((n,i)=>n+count(i)*current.m.files[i].size,0);
   if(!comparison)assert.equal(report.optionalMapBytesRequestedWithSaveData,0);
   await click(p,'#pause');await click(p,'#back');await home(p);
   badShell=true;await p.reload();await home(p);await wait(450);
   report.shellPreserved=await p.evaluate(async()=>{
    const root=new URL('./',location.href).href;
    const stored=await (await caches.open('velo-shell:'+root)).match(root);
    return !(await stored.text()).includes('/* broken */')
   });badShell=false;
   if(!comparison)assert(report.shellPreserved);
   await ctx.close()
  }
  {
   const {ctx,p}=await open({storage:false});const start=performance.now();
   await p.goto(url);await home(p);
   report.noCacheStorageBootMs=Math.round(performance.now()-start);
   await ctx.close()
  }
  if(prior&&!comparison){
   active=prior;eventLog.length=0;
   const {ctx,p}=await open();
   await p.goto(url);await home(p);await shell(p);
   await p.waitForFunction(async()=>{
    const root=new URL('./',location.href).href;
    return !!(await (await caches.open('velo-v1:'+root)).match(root+'active'))
   });
   const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('coastJourney1')));
   eventLog.length=0;active=current;
   await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   await p.waitForSelector('#versionPrompt:has-text("发现新版")',{timeout:12000});
   await snap(p,'offer-on-old-build');
   await click(p,'#versionPrompt button:first-of-type');await home(p);
   await p.waitForFunction(async target=>{
    const root=new URL('./',location.href).href;
    const hit=await (await caches.open('velo-shell:'+root)).match(root);
    const active=await (await caches.open('velo-v1:'+root)).match(root+'active');
    if(!hit||!active||(await active.json()).version!==target.version)return false;
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await hit.arrayBuffer()));
    return Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')===target.entry
   },{entry:current.m.entry,version:current.m.version},{timeout:15000,polling:100});
   await ctx.setOffline(true);await p.reload();await home(p);
   const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('coastJourney1')));
   for(const key of Object.keys(before))assert.deepEqual(after[key],before[key],key);
   assert.equal(count(4),0,'unchanged first map downloaded twice');
   assert.equal(count(9),1,'program must transfer exactly once');
   await click(p,'#start');await p.waitForFunction(()=>state==='play'&&travel>1&&artTransition,null,{polling:100,timeout:15000});
   report.upgrade={from:prior.m.version,to:current.m.version,oldWorker:true,coastTransferred:count(4),programTransferred:count(9),preservedFields:Object.keys(before),offlinePlay:true};
   await ctx.close()
  }
  assert.deepEqual(errors,[]);
  console.log('VERIFIED_LOADER_RECOVERY',JSON.stringify(report));
  if(evidenceDir)fs.writeFileSync(path.join(evidenceDir,'results.json'),JSON.stringify(report,null,2)+'\n')
 }finally{resumeTransfers();await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
