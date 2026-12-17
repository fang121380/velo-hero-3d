const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const screenshots=process.env.VELO_GAME_EVIDENCE;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Keep the real graphics engine and touch/keyboard handlers, own the clock.
  await p.addInitScript(ci=>{
   window.requestAnimationFrame=()=>0;
   if(ci)for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[fn]=()=>{};
  },!!process.env.CI);
  await p.goto(pathToFileURL(resolve('releases/game.html')).href);
  await p.evaluate(()=>render());
  const shot=async name=>{if(screenshots)await p.screenshot({path:resolve(screenshots,name+'.png'),animations:'disabled'})};
  await shot('手机首页');
  await p.locator('#guideBtn').tap();await shot('玩法与设置');await p.locator('#learnNow').tap();
  await p.evaluate(()=>{if(!expedition.lesson||lengthM!==540)throw Error('lesson did not start');muted=true});
  async function waitForGate(){
   const dir=await p.evaluate(()=>{
    for(let i=0;i<12000;i++){
     const g=atCorner();if(g&&!g.accepted&&tide.fish){hud();render();return g.dir}
     tick(1/144)
    }
    throw Error('No learnable first gate')
   });
   await p.keyboard.press(dir>0?'ArrowRight':'ArrowLeft');
   await p.evaluate(()=>{
    while((atCorner().x-travel)/roadSpeed()>.33)tick(1/144);
    hud();render()
   });
   await shot('锁弯起跳提示');
   await p.keyboard.press('ArrowUp');
   await p.evaluate(()=>{
    for(let i=0;i<170;i++){
     tick(1/144);
     if(tide.ripple&&inGold(clock-tide.ripple.t)){hud();render();return}
    }
    throw Error('No gold window')
   });
   await shot('拍浪金区');
   const cd=await p.context().newCDPSession(p);
   const finger=y=>({x:191,y,id:1});
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger(480)]});
   await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[finger(560)]});
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const gold=await p.evaluate(()=>{
    for(let i=0;i<25;i++)tick(1/144);
    hud();render();
    return {waves:tide.waves,gold:tide.gold,points:tide.wavePoints,sealed:tide.seal,mult:tide.mult}
   });
   assert.deepEqual(gold,{waves:1,gold:1,points:500,sealed:true,mult:2});
   await shot('金浪命中');
  }
  await waitForGate();
  await p.keyboard.press('KeyP');await shot('手机暂停');
  assert.equal(await p.evaluate(()=>state),'pause');
  await p.locator('#next').tap();
  const tutorial=await p.evaluate(()=>{
   const gold=tide.gold;
   for(let i=0;i<1000&&state==='play';i++)tick(1/144);
   return {state,gold,score:expedition.score,hasBook:!!pref(dispatchBookKey,'')};
  });
  assert(tutorial.state==='win'&&tutorial.gold===1&&tutorial.score>=700&&!tutorial.hasBook);
  await shot('拍浪练习回执');
  await p.locator('#next').tap();
  assert(await p.evaluate(()=>expedition.mode==='daily'&&state==='play'&&lengthM===2160));

  const result=await p.evaluate(async()=>{
   menu();muted=true;
   const stats={runs:0,misses:0,collisions:0,min:Infinity,max:0,fast:Infinity,slow:0,full:0,gold:0};
   const original=Date.now;
   const now=Date.UTC(2026,11,17,1),j=JSON.stringify(journey);
   // Determinism is verified before the route is consumed.
   stage=0;expedition.mode='daily';Date.now=()=>now;
   start();const first=JSON.stringify(expedition.route);const entropy=randRow();start();
   if(JSON.stringify(expedition.route)!==first||randRow()!==entropy)throw Error('repeat seed');
   if(dayAtCoast(Date.UTC(2026,11,16,15,59))!=='2026-12-16'||dayAtCoast(Date.UTC(2026,11,16,16))!=='2026-12-17')throw Error('date boundary');
   for(let d=0;d<12;d++){
    Date.now=()=>now+d*86400000;
    for(let m=0;m<5;m++){
     stage=m;start();
     let last=-1;
     for(let t=0;t<16000&&state==='play';t++){
      const g=atCorner(),g2=safeLine.find(g=>g.x>travel-2&&!g.scored&&!g.failed);
      if(tide.ripple&&clock-tide.ripple.t>.31)input(2);
      if(g){
       if(!g.accepted)input(g.dir);
       if(canCarry(g)&&!jumping&&(g.x-travel)/roadSpeed()<.33)input(0)
      }else if(g2){
       const eta=(g2.x-travel)/roadSpeed();
       if(eta<.88&&to!==g2.route)input(Math.sign(g2.route-to));
       if(g2.all&&g2.j!==last&&eta<.31){
        input(g2.kind==='duck'?2:0);last=g2.j
       }
      }
      for(let i=0;i<4;i++)tick(1/144)
     }
     if(state!=='win'||expedition.splits.length!==3)throw Error('unreachable courier dispatch '+[d,m,state,travel,expedition.splits]);
     stats.runs++;stats.misses+=tide.misses;stats.collisions+=tide.bumps;
     stats.min=min(stats.min,expedition.score);stats.max=max(stats.max,expedition.score);
     stats.fast=min(stats.fast,elapsed);stats.slow=max(stats.slow,elapsed);
     stats.full+=Number(tide.big>=3000);stats.gold+=tide.gold;
     if(!dailyBest(stage)||JSON.stringify(journey)!==j)throw Error('career changes in daily mode');
     const saveBefore=pref(dispatchBookKey,null);
     panel('win');if(saveBefore!==pref(dispatchBookKey,null))throw Error('duplicate receipt');
    }
   }
   start();if(!expedition.previous)throw Error('repeat personal record missing');
   const keep=expedition.previous,old=keep.score;
   collide({type:'tall',z:0,group:{}});
   if(state!=='play'||life!==1||inv<=0)throw Error('fatal daily collision');
   travel=lengthM-.01;tick(1/144);
   if(dailyBest(stage).score!==old)throw Error('poorer attempt replaced best');
   menu();expedition.mode='tour';start();if(lengthM!==tracks[stage].dist)throw Error('mode leaks');
   Date.now=original;
   return {stats,book:postbook,career:j}
  });
  console.log(JSON.stringify({tutorial,...result},null,2));
  assert.equal(result.stats.runs,60);
  assert.equal(result.stats.misses+result.stats.collisions,0);
  assert(result.stats.min>=3600&&result.stats.fast>=33&&result.stats.slow<=70&&result.stats.gold===120);
  await p.evaluate(()=>menu());await p.locator('#passportBtn').tap();await shot('航海邮册');
  assert.equal(await p.locator('#stampPages .inked').count(),5);
  await p.locator('#feathers button:nth-child(3)').tap();
  assert.equal(await p.evaluate(()=>postbook.feather),2);
  await p.reload();assert.equal(await p.evaluate(()=>postbook.feather),2);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
