const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader',...(process.env.SOFTWARE_GPU?['--use-angle=swiftshader']:[])]
 });
 try{
  const p=await b.newPage({offline:true,viewport:{width:640,height:480}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve('releases/game.html')).href);
  const scenarios=await p.evaluate(()=>{
   muted=true;
   const step=seconds=>{for(let i=0;i<Math.ceil(144*seconds)&&state==='play';i++)tick(1/144)};
   const fixture=()=>{
    stage=0;defaultForm=1;start();elapsed=clock=16;v=14;travel=480;lane=to=0;
    rows=[];safeLine=[];nextRow=nextTurn=Infinity;bends=[];diversions=[];
    activeRide={kind:'sky',x:200,len:280,landed:true,entered:true};height=0;
    leaveDeck(7);activeRide=null;
    input(0);beginGlide();step(.06);
   };
   fixture();const before={height,glide,roofFall};
   input(2);const pressed={drop,glide,roofFall};input(0);step(.15);
   const after={height,crouching,duck,roofFall,glide,living:life};
   fixture();step(.15);const normal={height,roofFall,glide};
   return {before,pressed,after,normal};
  });
  console.log(scenarios);
  assert(scenarios.before.height>0&&scenarios.before.roofFall&&scenarios.before.glide);
  assert(scenarios.pressed.drop>0&&scenarios.pressed.glide===0);
  assert(scenarios.after.height===0&&scenarios.after.roofFall===0&&scenarios.after.crouching>0&&scenarios.after.duck>.25&&scenarios.after.living===1);
  assert(scenarios.normal.height>scenarios.after.height&&scenarios.normal.roofFall>0,'Without down, the normal rooftop fall remains available');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
