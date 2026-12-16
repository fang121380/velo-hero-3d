const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
 await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href);
 await p.tap('#start');await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowUp');
 assert(await p.evaluate(()=>{for(let i=0;i<35;i++)tick(1/144);return to===1&&jumping>0}));
 const test=await p.evaluate(async()=>{
  muted=true;
  const tests=[];function ok(v,k){if(!v)throw Error(k);tests.push(k)}
  function step(n){for(let i=0;i<n;i++)tick(1/144)}
  function empty(){
   start();elapsed=clock=5;v=13;nextRow=Infinity;safeLine=[];rows=[];bends=[];diversions=[];travel=110
  }
  function fish(n=10){for(let i=0;i<n;i++)collect({type:'coin'})}
  function turn(air,miss=false){
   bends=[{dir:1,x:travel+8}];if(!miss)input(1);if(air)input(0);step(150)
  }
  empty();fish(12);turn(true);ok(tide.mult===2&&tide.haul===0,'jump hold');
  fish(50);turn(true);ok(tide.mult===4&&tide.fish===5,'cap');
  turn(true);ok(tide.chains===1&&tide.haul===3000&&!tide.fish,'forced payout');
  fish();turn(false);ok(tide.haul===3150,'ground delivery');
  fish();turn(false,true);ok(tide.fish===0&&tide.haul===3150,'miss only loses cargo');
  fish();collect({type:'guard'});collide({group:{},type:'truck',z:0});
  ok(!shield&&tide.fish===1&&life,'shield saves cargo');
  step(120);collect({type:'wind'});collide({group:{},type:'truck',z:0});step(75);
  ok(state==='fail'&&!tide.fish&&!windTime&&!boost,'lethal stop');
  journey.wallet=50;const score=points;revive();revive();ok(!journey.wallet&&points===score&&inv===3&&tide.haul===3150,'single charge revive');
  fish();travel=lengthM-.05;step(2);const balance=journey.wallet;panel('win');ok(state==='win'&&tide.haul===3300&&balance===journey.wallet,'finish and idempotence');
  empty();ok(!tide.fish&&!tide.haul&&!coins&&!combo&&!shield&&!inv&&!magnet&&!jumping,'retry reset');
  let g={j:1,x:travel+6,sign:1,route:1,spec:'.W.'};safeLine=[g];mirror=1;put(g.x,0,'wall',false,g);input(1);step(45);ok(tide.stars===5&&points===125,'late cut');
  empty();g={j:1,x:travel+7,sign:1,route:1,spec:'.V.'};safeLine=[g];put(g.x,0,'car',false,g);lane=2.7;to=1;step(42);ok(!g.scored,'vehicle tail delays credit');step(22);ok(g.scored,'vehicle credit');
  empty();collect({type:'flight'});fish();turn(true);ok(tide.fish===1&&tide.mult===1&&!tide.haul,'air route bypass');
  for(const id of ['cow','titan']){
   menu();ok(await choosePilot(id),'load '+id);empty();fish();useSkill();step(6);
   const frozen=[pilotActive,pilotCD,travel,clock,titanMoveMode].join();
   ok(pilotActive>0,'active '+id);panel('pause');step(144);
   ok(frozen===[pilotActive,pilotCD,travel,clock,titanMoveMode].join(),'freeze '+id);
   resume();step(150);ok(!pilotActive&&pilotCD>0,'resume '+id);turn(true);ok(tide.mult===2,'relay '+id)
  }
  return tests
 });
 console.log(test);
 await p.reload();assert.equal(await p.evaluate(()=>Number(pref('TideHaul1-0',0))),3300);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
