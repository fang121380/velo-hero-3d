// Real-time Chrome input smoke test. No frame stepping or speed overrides.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(require('node:path').resolve('releases/game.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({hasTouch:true,viewport:{width:920,height:530}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const ev=code=>p.evaluate(code),press=code=>p.keyboard.press(code),until=code=>p.waitForFunction(code,null,{timeout:18000});
  const shot=name=>p.screenshot({path:require('path').join(require('os').tmpdir(),'velo-'+name+'.png')});
  await p.goto(url);await p.tap('#start');await until("elapsed>2.5");
  await p.tap('#switcher');
  const before=await ev('elapsed');await p.waitForTimeout(950);
  const slow=await ev('elapsed')-before;
  assert(slow<.12&&slow>0);
  await p.tap('#choices button:nth-child(2)');
  await p.tap('#switcher');await p.tap('#choices button:nth-child(4)');
  await p.tap('#switcher');await p.tap('#choices button:nth-child(2)');
  assert.equal(await ev('form'),1);
  const first=await ev('safeLine[0].route');
  await press(first===1?'ArrowRight':'ArrowLeft');
  await until('travel>54');await press(first===1?'ArrowLeft':'ArrowRight');
  await until("activeRide?.kind==='truck'&&travel-activeRide.x>4");
  await shot('ramp');
  await until('activeRide&&activeRide.x+16-travel<.38*v');
  await press('ArrowUp');
  await until('activeRide&&travel-activeRide.x>22');await shot('down');
  await until('!activeRide');
  console.log('slow seconds',slow,await ev('({travel,elapsed,coins,routeCredit,life,crashes:safeLine.filter(g=>g.failed).length})'));
  assert(await ev('state==="play"&&routeCredit>=2'));
  await until('safeLine.some(g=>g.x>travel&&g.all)');
  const next=await ev('safeLine.find(g=>g.x>travel&&g.all).spec');
  if(next==='JJJ'){
   await until('safeLine.some(g=>g.x>travel&&g.spec==="JJJ"&&(g.x-travel)/v<.335)');
   await press('ArrowUp')
  }
  await until('safeLine.some(g=>g.x>travel&&g.spec==="DDD"&&(g.x-travel)/v<.69)');
  await press('ArrowUp');await p.waitForTimeout(235);await press('ArrowUp');
  await until('second&&height>2.5');await shot('gate');
  await until('safeLine.some(g=>g.spec==="DDD"&&travel-g.x>2)');
  const cleared=await ev('safeLine.find(g=>g.spec==="DDD")');
  console.log('blue gate',cleared,errors);
  assert(!cleared.failed&&cleared.clean);assert.deepEqual(errors,[])
  // Load real generated sections and steer with the keyboard at normal speed.
  for(const which of ['twins','neck']){
   await ev(`(()=>{
    stage=0;start();elapsed=clock=70;v=16;muted=true;
    while(nextRow<lengthM-40&&!safeLine.some(g=>g.${which}&&g.x>1200)){travel=nextRow;extendCourse()}
    const g=safeLine.find(g=>g.${which}&&g.x>1200);
    window.targetRow=g;travel=g.x-25;lane=2.7;to=1;
    rows=rows.filter(e=>e.anchor>=g.x);safeLine=safeLine.filter(a=>a.x>=g.x);
    bends=bends.filter(a=>a.x>g.x);diversions=diversions.filter(r=>r.x>g.x);chase=0
   })()`);
   await until('targetRow.x-travel<19');await shot(which);
   await press('ArrowLeft');await until('travel>targetRow.x+4');
   if(which==='neck'){await press('ArrowDown');await until('travel>targetRow.x+40')}
   console.log(which,await ev('({lane,failed:targetRow.failed,routeCredit})'));
   assert(await ev('!targetRow.failed&&Math.abs(lane)<.05&&life===1'));
   if(which==='neck')assert(await ev('routeCredit>=2'))
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
