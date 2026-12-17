// Chrome WebGL measurements. Render + one-pixel synchronous readback at controlled
// poses, not an FPS estimate. Run identical inputs against the two offline files.
// node check-render-budget.cjs releases/game.html artifacts/render [--all] [--quick]
const {chromium}=require('playwright-core');
const {resolve,join}=require('node:path'),{pathToFileURL}=require('node:url');
const {mkdirSync,writeFileSync,readFileSync}=require('node:fs');
const {createHash}=require('node:crypto'),assert=require('node:assert/strict');
const file=resolve(process.argv[2]||'releases/game.html'),out=resolve(process.argv[3]||'artifacts/render');
const all=process.argv.includes('--all'),quick=process.argv.includes('--quick');
const frames=quick?12:72;
const poseList=all?['home','intro','road','burst','flight','cow','titan','switch']:['home','road','burst'];
const deviceList=[
 {name:'desktop',viewport:{width:1080,height:720},hasTouch:false,isMobile:false,deviceScaleFactor:1},
 {name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}
];
function installCounters(){
 // Avoid including requestAnimationFrame cadence, game logic and page screenshots in render cost.
 window.requestAnimationFrame=()=>0;
 const proto=WebGL2RenderingContext.prototype,log={};
 window.webglCounters=log;
 const reset=()=>{for(const k of Object.keys(log))log[k]=0};
 window.resetWebGL=reset;
 for(const key of ['createBuffer','deleteBuffer','createVertexArray','deleteVertexArray','bufferData','bufferSubData','drawArrays','drawElements','drawElementsInstanced','bindBuffer','uniformMatrix4fv','uniform1f','getUniformLocation']){
  const fn=proto[key];
  proto[key]=function(...args){
   log[key]=(log[key]||0)+1;
   if(key==='bufferData'||key==='bufferSubData'){
    const i=key==='bufferData'?1:2,b=args[i];
    const size=typeof b==='number'?0:args[4]?args[4]*b.BYTES_PER_ELEMENT:b?.byteLength||0;
    log.uploadBytes=(log.uploadBytes||0)+size
   }
   if(key.startsWith('draw')){
    log.submissions=(log.submissions||0)+1;
    const vertices=args[key==='drawArrays'?2:1],instances=key==='drawElementsInstanced'?args[4]:1;
    log.triangles=(log.triangles||0)+vertices*instances/3
   }
   return fn.apply(this,args)
  }
 }
}
async function run(browser,device){
 const {name,...options}=device,p=await browser.newPage({...options,offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.addInitScript(installCounters);
 const before=performance.now();
 await p.goto(pathToFileURL(file).href,{timeout:120000});
 const loadMs=performance.now()-before;
 const deviceInfo=await p.evaluate(()=>{
  muted=true;
  let seed=0x42715269;
  // Deterministic local RNG only. Do not write settings or change the live game.
  randRow=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  window.syncFrame=(()=>{const pixel=new Uint8Array(4);return ()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)})();
  artWant(0);
  return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',
   resolution:[canvas.width,canvas.height],aa:gl.getContextAttributes().antialias,mobileGPU,init:{...webglCounters}}
 });
 await p.waitForFunction(()=>artStage?.index===0,null,{polling:30,timeout:30000});
 const metrics={...device,loadMs,...deviceInfo,scenes:{}};
 for(const pose of poseList){
  const stationary=await p.evaluate(async pose=>{
   if(pose==='intro'||pose==='road'){
    if(state==='home')start();
    while(elapsed+1e-6<(pose==='intro'?1:5.16)&&state==='play')tick(1/144)
   }
   if(pose==='burst'){
    for(let i=0;i<4;i++)burst(i,40,1);
    // Same state and number of live particles across old and new versions.
    bits=bits.slice(-160);
    for(const b of bits)b.t=clock-.17
   }
   if(pose==='flight'){
    bits=[];collect({type:'flight'});for(let i=0;i<185;i++)tick(1/144)
   }
   if(['cow','titan','switch'].includes(pose)){
    menu();
    if(pose==='switch'){pilotId='';stage=0}
    else {await fetchPilot(pose);pilotId=pose}
    start();for(let i=0;i<430;i++)tick(1/144)
   }
   for(let i=0;i<64;i++)artPrepare();
   if(state==='play')hud();
   render();motionOverlay();syncFrame();
   const snapshot={state,stage,travel,elapsed,particles:bits.length,pilot:pilotId,tiles:artVisible.slice(),cached:artStage.cache.size,glError:gl.getError()};
   return snapshot
  },pose);
  assert.equal(stationary.state,pose==='home'?'home':'play',JSON.stringify(stationary));
  assert.equal(stationary.glError,0);assert(stationary.cached<=7);
  if(pose!=='home')assert(stationary.tiles.length>0);
  await p.screenshot({path:join(out,name+'-'+pose+'.png')});
  const samples=await p.evaluate(n=>{
   const sample=()=>{
    const t=performance.now();render();const cpu=performance.now();syncFrame();return [cpu-t,performance.now()-t]
   };
   for(let i=0;i<12;i++)sample();
   resetWebGL();sample();
   const counters={...webglCounters};
   const timings=[];
   for(let i=0;i<n;i++){
    // The pedals and arm joints continue animating at the same road station.
    clock+=1/60;pedalPhase+=.19;frontTurn+=.23;
    timings.push(sample())
   }
   return {counters,timings,err:gl.getError()}
  },frames);
  assert.equal(samples.err,0);
  const {counters,timings}=samples;
  function percentile(i,p){
   const a=timings.map(t=>t[i]).sort((a,b)=>a-b);
   return Math.round(a[Math.ceil(a.length*p)-1]*100)/100
  }
  const timing={cpuSubmitP50:percentile(0,.50),cpuSubmitP95:percentile(0,.95),readbackP50:percentile(1,.50),readbackP95:percentile(1,.95)};
  metrics.scenes[pose]={...stationary,counters,timing,timings};
  console.log(name,pose,stationary.travel.toFixed(2),'m',counters.uploadBytes,'B',counters.submissions,'draws',timing)
 }
 if(all){
  metrics.stageSwitches=[];
  for(const k of [1,2,3,4,0]){
   await p.evaluate(k=>{stage=k;menu();tick(.3);artWant(k)},k);
   await p.waitForFunction(k=>artStage?.index===k,k,{polling:30,timeout:30000});
   await p.evaluate(()=>{for(let i=0;i<40;i++)artPrepare();render();motionOverlay();syncFrame()});
   await p.screenshot({path:join(out,name+'-menu-'+k+'.png')});
   const item=await p.evaluate(()=>{
    start();let peak=0;
    for(let i=0;i<10;i++){
     travel=tracks[stage].dist*i/10+45;elapsed=clock=5+i*24;v=16;pathAngle=travel/radius;
     for(let j=0;j<64;j++)artPrepare();
     render();syncFrame();peak=Math.max(peak,artStage.cache.size);
     if(!artTransition||!artVisible.includes(artTileIndex(travel)))throw Error('incomplete atlas '+stage+' '+travel)
    }
    return {stage,peak,err:gl.getError()}
   });
   assert.equal(item.err,0);assert(item.peak<=7);
   metrics.stageSwitches.push(item)
  }
 }
 await p.close();assert.deepEqual(errors,[]);
 return {...metrics,errors}
}
(async()=>{
 mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({...process.env.VELO_CHROMIUM?{executablePath:process.env.VELO_CHROMIUM}:{channel:'chrome'},args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-component-update']});
 try{
  const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),chrome:browser.version(),frames,all,
   method:'Fixed road station, moving joints. Game render() measured alone and with one synchronous readPixels. Excludes rAF, HUD and tick. Not FPS.',devices:[]};
  for(const device of deviceList)report.devices.push(await run(browser,device));
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
