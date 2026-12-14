/* Chromium file:// renderer regression and checkpoint capture.
NODE_PATH=... node check-blender-atlas.cjs path/to/game.html /tmp/output-directory [--all]
*/
const {chromium}=require('playwright-core');
const {resolve,join}=require('node:path'),{pathToFileURL}=require('node:url'),{mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const chrome=process.env.CHROMIUM_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url=pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href;
const dir=resolve(process.argv[3]||'/tmp/velo-blender-smoke');
const all=process.argv.includes('--all'),fallback=process.argv.includes('--fallback'),sample=all?[0,1,2,3,4]:process.env.ART_STAGES?.split(',').map(Number)||[2];
const lengths=[11730,12490,13210,13860,14650];
(async()=>{
 mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:chrome,args:['--disable-background-networking','--disable-component-update','--disable-features=OptimizationGuideModelDownloading,Translate','--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
 const ctx=await b.newContext({viewport:{width:1040,height:640},offline:true});
 await ctx.route(/^https?:/,r=>r.abort());
 const p=await ctx.newPage(),errors=[],badHttp=[],report=[],failedFetch=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());else if(m.type()==='warning'&&m.text().includes('Blender stage art unavailable'))failedFetch.push(m.text())});
 p.on('request',r=>{if(/^https?:/.test(r.url()))badHttp.push(r.url())});
 await p.goto(url,{timeout:120000});
 const initial=await p.evaluate(()=>({ready:!!gl&&!gl.isContextLost(),stage,state,decoder:typeof DecompressionStream, version:gl.getParameter(gl.VERSION)}));
 assert.equal(initial.ready,true);assert.equal(initial.state,'home');
 assert.equal(initial.decoder,'function');
 for(const k of sample){
  await p.evaluate(k=>{menu();stage=k;journey.open=5;refreshMenu();muted=true;},k);
  if(!fallback)await p.waitForFunction(k=>artStage?.a.stage===k&&!!artStage.cache.get(0)?.vao,k,{polling:50,timeout:25000});
  const startBtn=p.locator('#play');if(await startBtn.count())await startBtn.click();else await p.evaluate(()=>start());
  await p.waitForFunction(()=>state==='play',null,{polling:50,timeout:10000});
  const first=await p.evaluate(()=>({travel,stage,length:lengthM,rows:rows.length, life}));
  assert.equal(first.stage,k);assert.equal(first.length,lengths[k]);assert.equal(first.life,1);assert(first.rows>0);
  const snaps=[];
  const positions=fallback?[12]:[13,.22*lengths[k],.57*lengths[k],.90*lengths[k]];
  for(const x of positions){
   await p.evaluate(x=>{
    if(state!=='play')resume();
    travel=x;elapsed=clock=255*x/lengthM+3;pathAngle=travel/radius;v=12;speedFx=.28;lane=0;to=0;
    life=1;inv=10;rows=[];bends=[];safeLine=[];nextRow=Infinity;diversions=[];activeRide=null;chaseView=null;
    forcePaint=true;
   },x);
   if(!fallback)await p.waitForFunction(x=>{
    const near=Math.floor(x/64);
    return artTransition&&artVisible.includes(near)&&!!artStage.cache.get(near)?.vao
   },x,{polling:50,timeout:30000});
   else assert.equal(await p.evaluate(()=>!!artTransition),false);
   const outcome=await p.evaluate(()=>{
    const collect=[];
    const own=gl.drawArrays.bind(gl);
    gl.drawArrays=(...args)=>{collect.push(args);return own(...args)};
    try{render()}finally{gl.drawArrays=own}
    let centerDiff=null;
    if(artStage){
     const x=travel,ii=artCenter(artStage.path,x),a=heading(x);
     // Local absolute arc is integral of the same game heading; compare the
     // moving native road basis near its center, not a clamped distant pose.
     const go=artCenter(artStage.path,x+14),q=tf(onRoad(x+14),[0,0,0]);
     centerDiff=Math.hypot(go[0]-ii[0]-q[0],go[1]-ii[1]-q[2])
    }
    return {at:travel,active:artTransition,visible:artVisible.slice(), cached:artStage?.cache.size||0, centerDiff,
      localTileTriangles:[...artStage?.cache.entries()||[]].map(([n,t])=>[n,t.triangles||0]),
      artDraws:collect.filter(x=>x[2]>3).length,artVertices:collect.filter(x=>x[2]>3).reduce((s,t)=>s+t[2],0),state,glError:gl.getError(),stage};
   });
   assert.equal(outcome.state,'play');assert.equal(outcome.glError,0);
   if(!fallback){assert(outcome.artDraws>0);assert(outcome.cached<=7);assert(outcome.centerDiff<.10,outcome.centerDiff+' m')}
   if(!fallback&&process.env.ART_SHOTS!=='none')await p.screenshot({path:join(dir,'map-'+k+'-'+Math.round(x)+'.png')});
   snaps.push(outcome);
  }
  report.push({stage:k,initial:first,snaps});
 }
 assert.deepEqual(badHttp,[]);assert.deepEqual(errors,[]);assert.deepEqual(failedFetch,[]);
 writeFileSync(join(dir,'render-report.json'),JSON.stringify({url,initial,report,externalRequests:badHttp,errors},null,2));
 console.log('BLENDER_ATLAS_CHROMIUM_OK',JSON.stringify(report));
 await ctx.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
