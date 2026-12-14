const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--enable-unsafe-swiftshader',...(process.env.SOFTWARE_GPU?['--use-angle=swiftshader']:[])]});
 try {
  const p=await b.newPage({offline:true,viewport:{width:640,height:480}});const errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve('releases/game.html')).href);
  const result=await p.evaluate(()=>{
   muted=true;
   const clean=(formId=0)=>{
    stage=0;defaultForm=formId;start();travel=80;elapsed=clock=6;v=13;lane=to=0;
    rows=[];safeLine=[];diversions=[];bends=[];nextRow=nextTurn=Infinity;activeRide=null;
   };
   const tube=['boost','wind','cool'].map(k=>[k,[false,true].map(roof=>{
    clean();
    if(roof){activeRide={kind:'tube',roof:true,entered:true,x:52,len:100};height=tubeRoof}
    if(k==='wind')boost=windTime=3;
    if(k==='boost')boost=sprintTime=3;
    if(k==='cool'){coreTime=3;cds[1]=10}
    nextBonus[k]=1e6;bonusRoad=[{kind:k,x:travel,z:0,type:'coin',born:0}];
    updateBonusRoad(35,1/144);
    return {score:points,stars:coins,cd:cds[1],gone:!!bonusRoad[0]?.gone};
   })]);
   clean();
   const roof={kind:'sky',x:0,len:280,hits:19,goal:20,entered:true,landed:true,decided:true,roofHazards:[],roofBoosts:[]};
   activeRide=roof;diversions=[roof];
   collectRide({ride:roof,type:'guard',x:travel,z:0,pickup:true,roofPickup:true},0,0);
   const afterGuard=[roof.hits,shield,rideCompleted(roof)];
   collectRide({ride:roof,type:'coin',x:travel,z:0,pickup:true},0,0);
   const afterCoin=[roof.hits,coins,rideCompleted(roof)];
   takeActivity('flight');travel=roof.x+roof.len+90;rideTick();rideTick();
   const afterFlight=[routeCredit,points];
   clean(1);takeActivity('flight');useSkill();
   const glideInCruise=[glide,jumping,cds[1]];
   clean();const g={x:travel+.25,dir:1};bends=[g];combo=8;turnStreak=3;finishCruise();
   travel+=.3;cornerTick();const landing=[combo,turnStreak,points,v,!!g.done];
   clean();const missed={x:travel+.25,dir:1};bends=[missed];combo=8;turnStreak=3;
   travel+=.3;cornerTick();const normalMiss=[combo,turnStreak,points,v,!!missed.done];
   clean();
   const relay={kind:'relay',x:travel+12,len:144,track:1,hits:0,entered:false};
   planScene(relay);diversions=[relay];notice='';rideTick();
   const relayCue=[relay.track,(relay.gates[0].k||0),notice];
   return {tube,afterGuard,afterCoin,afterFlight,glideInCruise,landing,normalMiss,relayCue};
  });
  console.log(result);
  for(const [k,[ground,roof]] of result.tube){assert.deepEqual(roof,ground,k+' should behave the same at either stable surface level');assert(ground.gone)}
  assert.deepEqual(result.afterGuard,[19,true,false]);assert.deepEqual(result.afterCoin,[20,1,true]);
  assert.equal(result.afterFlight[0],2,'earned roof reward exactly once after takeoff and cleanup');
  assert.deepEqual(result.glideInCruise,[0,0,0]);
  assert.deepEqual(result.landing,[8,3,0,13,true],'landing immediately before a junction should not penalize the rider');
  assert.deepEqual(result.normalMiss,[0,0,0,13*.73,true],'ordinary missed turns should still penalize the rider');
  assert.deepEqual(result.relayCue,[1,0,'霓虹接力 · 保持直行']);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
