const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const b=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader',...(process.env.SOFTWARE_GPU?['--use-angle=swiftshader']:[])]
 });
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve('releases/game.html')).href);
  const result=await p.evaluate(()=>{
   muted=true;
   const check=(ok,label)=>{if(!ok)throw Error(label)};
   const reset=(f=0)=>{
    stage=0;defaultForm=f;start();
    elapsed=clock=4;v=13;
    rows=[];safeLine=[];bends=[];resetRides();nextRow=nextTurn=Infinity;
   };
   const pass=seconds=>{for(let i=0;i<Math.round(seconds*144);i++)tick(1/144)};
   const pipe=[];
   for(const kind of ['boost','wind','cool'])for(const floor of ['road','pipe','jump']){
    reset(1);travel=80;
    if(floor!=='road'){
     activeRide={kind:'tube',roof:true,entered:true,x:52,len:60};
     height=tubeRoof;
    }
    if(floor==='jump'){
     input(0);
     action(.25);
    }
    if(kind==='boost')boost=sprintTime=3;
    if(kind==='wind')boost=windTime=3;
    if(kind==='cool'){coreTime=3;cds[1]=10}
    nextBonus[kind]=1e6;
    const e={kind,x:travel,z:0,type:'coin',born:0};
    bonusRoad=[e];
    updateBonusRoad(35,1/144);
    const expected=floor!=='jump';
    check(!!e.gone===expected,kind+' '+floor+' pickup');
    check(points===(expected?{boost:100,wind:150,cool:80}[kind]:0),kind+' '+floor+' points');
    if(kind==='cool')check(cds[1]===(expected?9.5:10),'cooldown fragment '+floor);
    pipe.push({kind,floor,taken:!!e.gone});
   }
   const roof=[];
   for(const kind of ['truck','pipe','cone']){
    reset(3);travel=120;
    const target={d:150,k:0,kind},otherLane={d:156,k:1,kind:'barrier'};
    const r={kind:'sky',x:0,len:280,track:0,hits:0,goal:20,entered:true,landed:true,
     decided:true,scene:true,gates:[],roofHazards:[target,otherLane],roofBoosts:[]};
    activeRide=r;diversions=[r];
    const below=put(151,mirror,'cone',false,{});
    useSkill();pass(.4);
    check(target.gone&&otherLane.gone&&!below.gone&&points===70,'roof fire '+kind);
    const drawn=[];
    const renderPart=draw;
    draw=(obj,...params)=>{drawn.push(obj)};
    try{drawScene(r,false)}finally{draw=renderPart}
    check(!drawn.some(o=>[dumpBed,trafficSkins.mesh(4,stage),tubeSlice,coneMesh,barrier].includes(o)),'destroyed roof obstacles render '+kind);
    pass(.9);
    check(life&&state==='play'&&points===70&&travel>156,'cleared roof is safe and scores once '+kind);
    roof.push(kind);
   }
   const crate=[];
   for(const distance of [1.8,2.2,40]){
    reset(3);travel=10;
    const r={owner:3};
    const box=put(travel+distance,1,'crate',false,{});
    box.challenge=r;
    useSkill();pass(.25);
    check(box.gone&&r.burned&&points===125,'target crate '+distance);
    check(Math.abs(cds[3]-20.25)<1e-6,'crate cooldown does not depend on fireball distance '+distance);
    crate.push(distance);
   }
   reset(1);collect({type:'flight'});planDelay=999;pass(2.5);powerHUD();
   check($('#skill').disabled&&$('#skill i').textContent==='飞行中','cruising skill button');
   useSkill();
   check(!cds[1]&&!glide&&!jumping,'cruising glide has no effect or cooldown');
   const x=travel+25,star={kind:'flight',type:'coin',flight:true,x,z:0,lift:cruiseLevel(x)-.17};
   activityItems=[star];
   pass(.95);
   check(star.gone&&coins===1,'fluently collect the flight star after trying to glide');
   dropFlight();useSkill();
   check(!cds[1]&&!glide&&!jumping,'glide blocked on early flight descent');
   pass(.8);powerHUD();
   check(!$('#skill').disabled,'grounded glide reenabled');
   useSkill();
   check(cds[1]===20&&glide===2&&jumping,'ordinary glide still functions');
   reset(1);input(2);useSkill();
   check(queuedGlide&&cds[1]===20,'crouch can queue the glide normally');
   collect({type:'flight'});pass(.05);
   check(!queuedGlide&&!cds[1]&&!jumping,'flight cancels and refunds a queued glide');
   reset(1);activeRide={kind:'sky',landed:false,x:0,len:280};
   useSkill();
   check(!cds[1]&&!glide&&!jumping,'glide blocked on the flight toward the roof');
   return {pipe,roof,crate,flight:'passed'};
  });
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
