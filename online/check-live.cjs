// Production browser smoke in fresh, isolated Chromium profiles.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const live='https://gicp.fun/s/vyn2vd/';
const version=JSON.parse(fs.readFileSync('web-dist/version.json')).version;
const out=process.env.VELO_LIVE_EVIDENCE||'artifacts/live';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const spec of [{width:1366,height:820,mobile:false},{width:390,height:844,mobile:true}]){
   const {width,height,mobile}=spec;
   const ctx=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
   const p=await ctx.newPage(),errors=[],failed=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.url().startsWith(live)&&r.status()>=400)failed.push(new URL(r.url()).pathname)});
   let offline=false;
   const favicon=new URL('/favicon.ico',live).href;
   const manifest=new URL('version.json',live).href;
   p.on('console',m=>{
    if(m.type()!=='error')return;
    const location=m.location().url,message=m.text();
    // The shared host serves other unrelated sites at its root.
    if(location===favicon&&message.includes('404'))return;
    // The controlled offline reload intentionally prevents the background version query.
    if(offline&&location.split('?')[0]===manifest&&message.includes('ERR_INTERNET_DISCONNECTED'))return;
    errors.push({location,message})
   });
   const snap=key=>p.screenshot({path:path.join(out,width+'-'+key+'.png'),animations:'disabled',timeout:30000});
   const begin=performance.now();
   await p.goto(live,{timeout:60000});
   await p.waitForFunction(v=>document.documentElement.dataset.version===v&&document.documentElement.dataset.game==='5.0.0'&&window.rideMode?.()==='home',version,{timeout:180000});
   const launchMs=Math.round(performance.now()-begin);
   assert.equal(await p.title(),'奶鹕逃亡 · 潮汐远征 5.0');
   assert(await p.evaluate(()=>slot==='coast'&&window.veloPublicRelease&&!pilotLabMode&&journey.owned.join()==='0'));
   await snap('menu');
   await p.locator('#dailyTab').click();
   await p.locator('#start').click();
   await p.waitForFunction(()=>state==='play'&&artTransition&&lengthM===2160&&travel>24,null,{timeout:45000});
   await snap('daily');
   await p.keyboard.press('Escape');
   await p.locator('#back').click();
   await p.locator('#pilotButton').click();
   await p.locator('button[data-pilot="cow"]').click();
   await p.waitForFunction(()=>pilotId==='cow'&&!!pilotModel(),null,{timeout:45000});
   await p.locator('#closePilot').click();
   await p.locator('#start').click();
   await p.waitForFunction(()=>trackNode?.family==='duo'&&trackNode.s.buffer.duration>=28,null,{timeout:45000});
   const sound=await p.evaluate(async()=>({voice:(await pilotVoiceBuffer('cow')).duration,bgm:trackNode.s.buffer.duration}));
   assert(sound.voice>.6&&sound.bgm>=28);
   await p.keyboard.press('Escape');await p.locator('#back').click();
   await p.waitForFunction(async()=>!!navigator.serviceWorker.controller&&!!await (await caches.open('velo-v1:'+new URL('./',location.href).href)).match(new URL('active',location.href).href),null,{timeout:30000});
   offline=true;
   await ctx.setOffline(true);
   await p.reload({timeout:45000});
   await p.waitForFunction(v=>window.rideMode?.()==='home'&&document.documentElement.dataset.version===v,version,{timeout:30000});
   assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
   console.log(JSON.stringify({width,height,mobile,version,launchMs,sound,offline:true,errors,failed}));
   await ctx.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
