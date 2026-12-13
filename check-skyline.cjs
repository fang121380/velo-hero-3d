const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
require('node:fs').mkdirSync('output/playwright',{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [w,h] of [[390,844],[1100,640]]){
 const p=await browser.newPage({viewport:{width:w,height:h}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(pathToFileURL(process.cwd()+'/releases/game.html').href);
 const result=await p.evaluate(full=>{
  const check=(ok,m)=>{if(!ok)throw Error(m)};
  size();
  const reset=()=>{
   stage=0;start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity;
   v=18;elapsed=clock=6;form=0
  };
  const drive=t=>{for(let i=0;i<Math.round(t*144);i++)tick(1/144)};
  const counts=[],roofCounts=[],sources={road:0,roof:0,box:0};
  if(full)for(let pass=0;pass<100;pass++){
   stage=pass%5;start();v=17;
   const offers=[],roofs=[],boxes=[];let first=0,sceneIndex=0;
   for(travel=0;travel<lengthM;travel+=12){
    extendCourse();
    for(;sceneIndex<diversions.length;sceneIndex++){
     const r=diversions[sceneIndex];if(r.kind==='sky')roofs.push(r.x/lengthM)
    }
    for(;first<rows.length;first++){
     const e=rows[first];
     if(!e.pickup||e.type==='coin')continue;
     if(e.type==='flight'){offers.push(e.x/lengthM);sources[e.ride?'roof':'road']++}
     if(e.type==='shoes')check(e.x>=.1*lengthM,'early shoes');
     if(e.type==='mystery')boxes.push(e)
    }
    // Open the box when reached, after the course ahead has been generated.
    while(boxes.length&&boxes[0].x<=travel){
     boxes.shift();
     const kind=nextMysteryReward();
     if(kind==='flight'){offers.push(travel/lengthM);sources.box++}
     check(travel>=.1*lengthM||basicPickups.includes(kind),'early box')
    }
   }
   offers.sort((a,b)=>a-b);
   check(offers.every((x,i)=>x>=.25&&(!i||x-offers[i-1]>=.26999)),'flight spacing '+offers);
   check(roofs.every((x,i)=>x>=.17&&(!i||x-roofs[i-1]>=.27999)),'roof spacing '+roofs);
   counts.push(offers.length);roofCounts.push(roofs.length)
  }
  const magnets=new Set();
  for(let i=0;i<24;i++){
   reset();collect({type:'magnet'});drive(.25);check(!bonusRoad.length,'instant magnet');
   drive(.45);magnets.add(magnetPattern);check(bonusRoad.length,'no magnet trail');
   drive(2.32);check(!magnet&&!bonusRoad.some(e=>e.kind==='magnet')&&coins>0,'magnet expiry')
  }
  check(magnets.size>=3,'limited magnet patterns');
  for(const kind of pickupKinds){
   reset();collect({type:kind});check(!expiryPulse(),'early pulse '+kind);
   let peak=0,minPulse=1;
   const duration=kind==='flight'?10:kind==='guard'||kind==='shoes'?5:3;
   drive(duration-(kind==='flight'?2.5:1.2)+.01);
   for(let i=0;i<90;i++){tick(1/144);peak=max(peak,expiryPulse());minPulse=min(minPulse,expiryPulse())}
   check(peak>.7&&minPulse<.05,'no pulse '+kind+' '+peak)
  }
  for(const level of [0,1,2,3,4]){
   reset();stage=level;lengthM=tracks[stage].dist;
   const startX=[466,120,230,lengthM*.265,485][level];
   travel=startX;bends=[{x:startX+146,dir:1}];collect({type:'flight'});
   for(let i=0;i<1440;i++){
    tick(1/144);
    if(i===40||i===1395)check(clearOverhead(travel-8)&&clearOverhead(travel+5),'obscured camera');
    if(i>190&&i<1240)check(abs(elevation(travel)+flightLift-freeFlightHeight)<.01,'flight level '+i);
    if(i===1150)check(expiryPulse()>=0&&flightActive(),'early landing');
    if(i===1350)check(flightLift>1&&flightLift<freeFlightHeight*.65,'no descent')
   }
   check(!flightActive()&&!flightLift&&life&&inv>0,'landing')
  }
  reset();
  const deck={x:0,kind:'sky',track:0,entered:true,decided:true,landed:true,hits:0,len:sceneLengths.sky};
  diversions=[deck];planScene(deck);activeRide=deck;travel=154;
  collect({type:'flight'});check(flightLift===roofHeight&&!activeRide,'roof launch');
  drive(2);check(abs(elevation(travel)+flightLift-freeFlightHeight)<.01,'roof ascent');
  drive(8);check(!flightLift&&!flightActive()&&life,'roof return');
  reset();collect({type:'flight'});drive(1.6);input(1);input(1);drive(.48);
  check(!flightActive()&&!flightLift&&inv>0,'manual drop');
  const histogram=a=>a.reduce((m,n)=>(m[n]=(m[n]||0)+1,m),{});
  return {flights:histogram(counts),roofs:histogram(roofCounts),sources,patterns:magnets.size}
 },w===390);
 console.log(w,result);
 for(const pose of ['icons','items','gallery','rail','pulse','landing','tube','magnet']){
  await p.evaluate(pose=>{
   stage=0;start();elapsed=clock=6;rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity;v=17;to=lane=0;travel=6;mirror=1;
   if(['icons','items'].includes(pose)){
    const items=pose==='icons'?['guard','flight','shoes','boost','cool','mystery']:['boost','cool','mystery','magnet','wind','flight'];
    items.forEach((k,i)=>put(travel+(i<3?3:13),i%3-1,k))
   }else if(pose==='magnet'){
    collect({type:'magnet'});
    for(let i=0;i<152;i++)tick(1/144)
   }else{
    if(pose==='tube'){
     stage=3;lengthM=tracks[stage].dist;travel=lengthM*.27;zone=sector=areaAt(travel);day=zones[zone][1];tColor=lighting[day].slice()
    }else travel=pose==='rail'?391:502;
    collect({type:'flight'});tip='';until=0;flightLift=cruiseLevel(travel);
    activityTime.flight=pose==='pulse'?1.9:pose==='landing'?.42:6;
    if(pose==='tube')activityTime.flight=9.68;
    if(pose==='pulse')clock=elapsed=14.5/2.3;
    if(pose==='rail')bends=[{x:450,dir:1}];
    updateFlightHeight(0);updateActivities(0,38);
    if(flightHazards.length){flightHazards[0].x=travel+18;flightHazards[0].k=-1;flightHazards[0].lift=cruiseLevel(travel+18)}
   }
   pathAngle=travel/radius;hud();render();motionOverlay();
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL '+pose)
  },pose);
  await p.screenshot({path:'output/playwright/'+pose+'-'+w+'.png'})
 }
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
