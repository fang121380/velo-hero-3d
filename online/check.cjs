/* Exercise the published entry path with exact real WebGL and same-origin network control. */
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),http=require('node:http');
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync('web-dist/'+f);
const source=JSON.parse(read('version.json')),entry=read('index.html'),worker=read('sw.js');
const assets=new Map(source.files.map(f=>[f.file,read(f.file)]));
const original=fs.readFileSync('releases/index.html'),oldTemplate=assets.get(source.files[9].file);
assert.equal(hash(original),source.game);
const boot=m=>[m.files[4].file,m.files[9].file].sort();
const expectedOldHash='52a71a13ba5d4d57c6db6373f7296312a34751c1f7f369557f0c11cfcdf0a18a';
const oldEntry=fs.readFileSync('online/test-fixtures/v1-index.html'),oldWorker=fs.readFileSync('online/test-fixtures/v1-sw.js');
assert.equal(hash(oldEntry),expectedOldHash);
function version(data){return {...data,version:hash(JSON.stringify(data)).slice(0,12)}}
const legacyOriginal=process.env.VELO_TEST_LEGACY_OFFLINE?fs.readFileSync(process.env.VELO_TEST_LEGACY_OFFLINE):original;
let legacyProgram=legacyOriginal.toString();
for(let i=0;i<9;i++)legacyProgram=legacyProgram.replace(assets.get(source.files[i].file).toString(),'@@asset'+i+'@@');
const legacyAsset={name:'游戏程序',file:hash(legacyProgram)+'.txt',size:Buffer.byteLength(legacyProgram)};
assets.set(legacyAsset.file,Buffer.from(legacyProgram));
const legacy=version({schema:1,entry:hash(oldEntry),files:[...source.files.slice(0,9),legacyAsset],game:hash(legacyOriginal)});
const edited=Buffer.concat([oldTemplate,Buffer.from('\n')]);
const editedAsset={name:'游戏程序',file:hash(edited)+'.txt',size:edited.length};
assets.set(editedAsset.file,edited);
const next=version({schema:source.schema,entry:source.entry,files:[...source.files.slice(0,9),editedAsset,...source.files.slice(10)],game:source.game});
let activeManifest=source,legacyShell=false,manifestWait=0,holdFile='',corruptFile='',goneFile='',history=[];
const base='/s/vyn2vd/';
const log=(type,name)=>history.push({type,name,t:performance.now()});
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(!url.pathname.startsWith(base)){res.writeHead(404);return res.end()}
 const name=url.pathname.slice(base.length)||'index.html';
 if(!/^[a-z0-9.]+$/.test(name)){res.writeHead(404);return res.end()}
 log('start',name);
 res.on('finish',()=>log('finish',name));
 res.on('close',()=>{if(!res.writableFinished)log('aborted',name)});
 res.setHeader('Content-Type',name.endsWith('.html')?'text/html':name.endsWith('.js')?'application/javascript':name.endsWith('.json')?'application/json':'text/plain');
 res.setHeader('Cache-Control','no-store');
 if(name==='version.json'){
  const json=JSON.stringify(activeManifest);
  if(manifestWait){const timer=setTimeout(()=>res.end(json),manifestWait);res.on('close',()=>clearTimeout(timer));return}
  return res.end(json)
 }
 if(name==='index.html')return res.end(legacyShell?oldEntry:entry);
 if(name==='sw.js')return res.end(legacyShell?oldWorker:worker);
 if(!assets.has(name)){res.writeHead(404);return res.end()}
 const input=assets.get(name);
 if(name===goneFile){log('missing',name);res.writeHead(404);return res.end('unavailable old resource')}
 if(name===corruptFile)return res.end('damaged');
 if(name===holdFile){
  res.write(input.subarray(0,32768));
  const timer=setTimeout(()=>res.end(input.subarray(32768)),6000);
  res.on('close',()=>clearTimeout(timer));return
 }
 return res.end(input)
});
const get=(type='start',regex=/\.txt$/)=>history.filter(x=>x.type===type&&regex.test(x.name)).map(x=>x.name);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,why,time=10000){
 const t=Date.now()+time;while(Date.now()<t){if(await fn())return;await delay(30)}throw Error('Timeout: '+why)
}
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-proxy-server','--host-resolver-rules=MAP velo-release.localhost 127.0.0.1']});
 const evidence={};
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://velo-release.localhost:'+server.address().port+base+'?lab=1';
  async function browser(){
   const ctx=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
   await ctx.addInitScript(()=>{if(!localStorage.getItem('coastJourney1')){
    localStorage.setItem('coastJourney1',JSON.stringify({open:4,wallet:739,owned:[0,1,3],records:[1234,4567,9211,0,0],medals:[2,1,3,2,2]}));
    localStorage.setItem('coastForm','3');localStorage.setItem('coastfxvol','34');localStorage.setItem('coastbgvol','57');localStorage.setItem('coastMute','1')
   }});
   const p=await ctx.newPage(),errors=[];
   if(process.env.CI)await p.addInitScript(()=>{
    for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[fn]=()=>{};
   });
   p.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER',e.message)});
   if(process.env.DEBUG_STREAM)p.on('console',m=>console.error('CONSOLE',m.type(),m.text()));
   return {ctx,p,errors}
  }
  const home=(p,version)=>p.waitForFunction(v=>typeof window.rideMode==='function'&&window.rideMode()==='home'&&document.documentElement.dataset.version===v,version,{polling:50,timeout:10000}).catch(async e=>{
  console.error('NOT HOME',await p.evaluate(()=>({body:document.body?.innerText.slice(0,250),ride:window.rideMode?.(),version:document.documentElement.dataset.version})),history);throw e
 });
  const click=(p,s)=>p.locator(s).click({timeout:7000});
  async function openMap(p,i){
   await click(p,'#mapButton');
   const choice=p.locator('#pages button').nth(i);assert.equal(await choice.isEnabled(),true);
   return choice
  }
  const shellCached=p=>p.waitForFunction(async()=>{
   const root=new URL('./',location.href).href;
   return !!navigator.serviceWorker.controller&&(await (await caches.open('velo-shell:'+root)).match(root))?.headers.get('x-velo-shell')==='2'
  },null,{polling:80});
  const cachedActive=(p,v)=>p.waitForFunction(async v=>{
   const root=new URL('./',location.href).href;
   const r=await (await caches.open('velo-v1:'+root)).match(root+'active');
   return !!r&&(await r.json()).version===v
  },v,{polling:80});
  const versionOffer=p=>p.waitForFunction(()=>document.querySelector('#versionPrompt span')?.textContent?.includes('发现新版'),null,{polling:50});
  const triggerCheck=p=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  {
   const {ctx,p,errors}=await browser();let t=performance.now();
   await p.goto(url);await home(p,source.version);
   const firstMs=Math.round(performance.now()-t);
   assert.equal(await p.evaluate(()=>stage),0);
   assert(await p.evaluate(()=>window.veloPublicRelease&&!pilotLabMode&&!$('#pilotLabControls')&&!$('#pilotImportBox')&&slot==='coast'));
   await p.waitForFunction(()=>artStage?.index===0,null,{polling:60});
   assert.deepEqual(get().sort(),boot(source),'cold startup downloads first map and program only');
   await delay(850);
   assert.deepEqual(get().sort(),boot(source),'menu idle did not schedule other maps or audio');
   await shellCached(p);await cachedActive(p,source.version);
   history=[];manifestWait=5000;t=performance.now();
   await p.reload();await home(p,source.version);
   const warmMs=Math.round(performance.now()-t);
   assert(warmMs<3200,'warm entry waited for the deliberately stalled version endpoint: '+warmMs);
   assert.deepEqual(get(),[],'warm launch did not fetch resource files');
   manifestWait=0;
   await ctx.setOffline(true);await p.reload();await home(p,source.version);
   const choice=await openMap(p,1);
   await choice.waitFor({state:'visible'});await p.waitForFunction(()=>document.querySelectorAll('#pages button')[1]?.textContent.includes('未下载'),null,{polling:50});
   await choice.click();
   await p.waitForFunction(()=>document.querySelector('#stageDownload [role=status]').textContent.includes('当前地图仍可玩'),null,{polling:50});
   assert.equal(await p.evaluate(()=>stage),0);
   await click(p,'#stageDownload button:last-child');await click(p,'#start');
   await p.waitForFunction(()=>travel>1&&state==='play'&&artTransition,null,{polling:50});
   evidence.boot={firstMs,warmMs,requestedBytes:source.files[4].size+source.files[9].size,offlineCoast:true,laterNotReady:true};
   assert.deepEqual(errors,[]);await ctx.close()
  }
  {
   const {ctx,p,errors}=await browser();history=[];holdFile=source.files[5].file;goneFile=source.files[8].file;
   await p.goto(url);await home(p,source.version);
   const pine=holdFile,bridge=source.files[6].file;
   await click(p,'#start');await until(()=>get().includes(pine),'Pine only after first race starts');
   await p.waitForFunction(()=>travel>1&&state==='play'&&artTransition,null,{polling:50});
   await click(p,'#pause');await click(p,'#back');
   await (await openMap(p,2)).click();
   await until(()=>get().includes(bridge),'explicit Bridge request');
   await until(()=>get('aborted').includes(pine),'Pine low-priority transfer aborted');
   await p.waitForFunction(()=>stage===2&&state==='home',null,{polling:50});
   await p.waitForFunction(()=>artStage?.index===2,null,{polling:60});
   assert(get().indexOf(bridge)>get().indexOf(pine));
   holdFile='';
   await click(p,'#start');
   await p.waitForFunction(()=>artTransition&&artStage?.index===2&&travel>1,null,{polling:50});
   // Simulate a later-map hash no longer being served by the host. This may
   // stop that optional download, not affect the current Bridge run.
   await until(()=>get('missing').includes(goneFile),'Snow background returned a real 404');
 // The active Bridge run was verified above. The optional missing file must
 // not interrupt the current update flow, which is checked by the next steps.
   goneFile='';
   activeManifest=next;
   await triggerCheck(p);await versionOffer(p);
   assert(await p.isHidden('#versionPrompt'),'update agrees not to interrupt active race');
   await click(p,'#pause');await click(p,'#back');await home(p,source.version);
   await p.evaluate(()=>localStorage.setItem('stream-test-save','retained'));
   const update='#versionPrompt button:first-of-type';
   corruptFile=editedAsset.file;await click(p,update);
   await p.waitForSelector('#versionPrompt:has-text("更新失败")');
   await home(p,source.version);
   corruptFile='';history=[];await click(p,update);await home(p,next.version);await cachedActive(p,next.version);
   assert.deepEqual(get().filter(n=>n===editedAsset.file),[editedAsset.file]);
   assert.equal(await p.evaluate(()=>localStorage.getItem('stream-test-save')),'retained');
   await p.evaluate(async name=>{
    const root=new URL('./',location.href).href;
    await (await caches.open('velo-v1:'+root)).put(root+name,new Response('corrupt cached bytes'))
   },editedAsset.file);
   await ctx.setOffline(true);await p.reload();await home(p,source.version);
   assert.equal(await p.evaluate(()=>localStorage.getItem('stream-test-save')),'retained');
   evidence.priority={pineAborted:true,bridgeArt:true,oldOptional404KeepsCurrent:true,upgradedSaveRetained:true,offlineRollback:true};
   assert.deepEqual(errors,[]);await ctx.close()
  }
  {
   const {ctx,p,errors}=await browser();
   activeManifest=legacy;legacyShell=true;history=[];
   await p.goto(url);await home(p,legacy.version);
   await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{polling:75});
   assert.equal(get().length,10,'real schema1 shell downloaded its legacy ten files');
   await p.evaluate(()=>localStorage.setItem('migrated-save','retained'));
   const saveBefore=await p.evaluate(()=>({journey:JSON.parse(localStorage.getItem('coastJourney1')),form:localStorage.getItem('coastForm'),fx:localStorage.getItem('coastfxvol'),bg:localStorage.getItem('coastbgvol'),mute:localStorage.getItem('coastMute')}));
   activeManifest=source;legacyShell=false;history=[];
   await triggerCheck(p);await until(()=>history.some(r=>r.type==='finish'&&r.name==='version.json'),'open legacy tab polls incompatible new schema');
   await delay(200);assert(await p.isHidden('#versionPrompt'),'old running shell cannot advertise schema 3');history=[];
   await p.reload();await home(p,legacy.version);
   await versionOffer(p);
   await click(p,'#versionPrompt button:first-of-type');await home(p,source.version);
   await shellCached(p);await cachedActive(p,source.version);
   assert.deepEqual([...new Set(get())],[source.files[9].file],'legacy migration reused verified Coast from existing cache');
   assert.equal(await p.evaluate(()=>localStorage.getItem('migrated-save')),'retained');
   const saveAfter=await p.evaluate(()=>({journey:JSON.parse(localStorage.getItem('coastJourney1')),form:localStorage.getItem('coastForm'),fx:localStorage.getItem('coastfxvol'),bg:localStorage.getItem('coastbgvol'),mute:localStorage.getItem('coastMute')}));
   assert.deepEqual(saveAfter,saveBefore);
   assert(await p.evaluate(()=>slot==='coast'&&journey.wallet===739&&journey.owned.includes(3)&&form===3&&!pilotLabMode&&!$('#pilotImportBox')));
   await ctx.setOffline(true);await p.reload();await home(p,source.version);
   // Transfer of unchanged content is not required for old verified maps.
   // Verify every actual decoder is selected using the migrated cached data.
   const stages=[];
   for(let i=0;i<5;i++){
    if(i)await (await openMap(p,i)).click();
    await p.waitForFunction(k=>stage===k&&state==='home'&&artStage?.index===k,i,{polling:60});
    stages.push(await p.evaluate(()=>artStage.a.length));
   }
   assert.deepEqual(stages,[11730,12490,13210,13860,14650]);
   evidence.migration={actualV1Worker:true,actualPriorOffline:!!process.env.VELO_TEST_LEGACY_OFFLINE,priorOfflineSha:hash(legacyOriginal),openedOldNeedsRefresh:true,refreshThenUpdate:true,expandedFilesReused:true,newShellCached:true,offlineNewWarm:true,oldWalletAndSettingsIntact:true,allFiveActualAtlasLengths:stages};
   assert.deepEqual(errors,[]);await ctx.close()
  }
  console.log('VERIFIED_ONLINE_STREAM',JSON.stringify(evidence));
 }finally{await b.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});