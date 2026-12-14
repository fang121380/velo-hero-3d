// Targeted regression checks for input, timing, hazards, and graphics recovery.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const executablePath=process.env.VELO_CHROMIUM;
 const b=await chromium.launch({...executablePath?{executablePath}:{channel:'chrome'},args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:900,height:720}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href);

  await p.locator('#mapButton').focus();
  await p.keyboard.press('Space');
  assert(await p.evaluate(()=>state==='home'&&$('#atlas').open),'Space activates a focused map button');
  await p.evaluate(()=>{$('#atlas').close();start();elapsed=introEnd+.1});
  await p.locator('#skill').focus();
  await p.keyboard.press('Space');
  assert(await p.evaluate(()=>state==='play'&&shield&&!jumping),'Space activates a focused skill button');

  await p.evaluate(()=>{
   const check=(value,message)=>{if(!value)throw Error(message)};
   const reset=()=>{
    muted=true;stage=0;start();rows=[];safeLine=[];bends=[];diversions=[];nextRow=Infinity;
    travel=0;elapsed=clock=introEnd+1;v=13
   };
   const step=(n,callback)=>{for(let i=0;i<n&&state==='play';i++){callback?.(i);tick(1/144)}};

   for(const [kind,j] of [['shutter',43],['blade',47],['hopper',22],['district',40]]){
    for(const jump of [false,true]){
     defaultForm=0;reset();stage=3;v=18;travel=1000;elapsed=clock=50;
     const e=put(travel+11,0,'wall',false,{j,route:1});
     setTraffic(e,kind);
     if(jump)input(0);
     step(75);
     const hit=jump;
     check(!!e.group.hit===hit,'moving obstacle vertical clearance '+kind+'/'+jump)
    }
   }

   for(const [x,success] of [[24,true],[24.6,false],[25,false],[26,false]]){
    defaultForm=1;reset();cds[1]=10;
    const e=put(x,0,'tall',false,{j:1,route:1});
    input(0);step(200,i=>{if(i===10)input(0)});
    check(Boolean(life)===success&&Boolean(e.vaulted)===success&&points===(success?180:0),'wall reward coincides with surviving the whole collision window '+x)
   }

   defaultForm=0;reset();travel=lengthM*7/12;elapsed=clock=255*7/12;v=paceAt(travel)/3.6;chase=0;
   collect({type:'boost'});step(Math.round(2.9*144));
   put(travel+.2,0,'wall',false,{route:1,j:0});step(1);
   check(speedKmh(v)===80&&underPursuit(),'boosted collision fixture');
   step(4*144);
   check(!underPursuit()&&!chase&&state==='play','a collision cannot keep pursuer stuck after the recovery window');

   reset();elapsed=clock=v=0;prev=1000;loop(3500);
   input(1);
   check(elapsed>=.159&&elapsed<=.161&&v>0&&v<1&&travel<1&&to===0,'long frames cap motion and gameplay clock together');

   reset();
   journey.wallet=75;travel=345;points=999;life=0;panel('fail');revive();
   check(journey.wallet===25&&reviveSpent===50,'paid revive fixture');
   const extension=gl.getExtension('WEBGL_lose_context');check(extension,'WebGL loss extension required');
   globalThis.testContextLoss=extension;
   extension.loseContext()
  });

  await p.waitForFunction(()=>graphicsLost&&state==='pause',null,{polling:50});
  assert.deepEqual(await p.evaluate(()=>[journey.wallet,JSON.parse(pref('Journey1','{}')).wallet,travel,points,$('#next').textContent]),[75,75,345,999,'重新加载']);
  await p.keyboard.press('KeyP');
  await p.evaluate(()=>{resume();start();revive();canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));globalThis.testContextLoss.restoreContext()});
  await p.waitForFunction(()=>!gl.isContextLost(),null,{polling:50});
  assert(await p.evaluate(()=>graphicsLost&&state==='pause'&&journey.wallet===75),'graphics restoration neither resumes nor refunds again');
  await p.locator('#next').click();
  await p.waitForFunction(()=>typeof graphicsLost!=='undefined'&&!graphicsLost&&state==='home',null,{polling:50,timeout:15000});
  assert(await p.evaluate(()=>journey.wallet===75),'refund persisted on manual reload');
  await p.evaluate(()=>{
   start();journey.wallet=75;life=0;panel('fail');revive();travel=lengthM-.001;tick(1/144);
   if(journey.wallet!==125||state!=='win'||reviveSpent)throw Error('finish fixture');
   gl.getExtension('WEBGL_lose_context').loseContext()
  });
  await p.waitForFunction(()=>graphicsLost,null,{polling:50});
  assert(await p.evaluate(()=>journey.wallet===125),'completed runs are not refunded after context loss');
  assert.deepEqual(errors,[]);
  console.log('Core audit: controls, timer, moving clearance, tall-wall credit, pursuit, and context loss verified');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
