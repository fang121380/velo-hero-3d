const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href+'?lab=1');
 const result=await p.evaluate(()=>{
  const check=(v,m)=>{if(!v)throw Error(m)};
  const resetJump=()=>{
   activeRide=null;roofFall=fallOrigin=fallLaunch=fallLift=fallJumpCount=0;
   fallJumpRoof=null;height=pitchJump=jumping=drop=buffer=second=airReady=false;
   jumpBase=0;jumpPower=jumpTimeScale=1;glide=crouching=rebound=0
  };
  const runJump=(testForm,boosted,double)=>{
   resetActivities();if(boosted)activityTime.shoes=5;
   resetJump();form=testForm;launch(true);
   let peak=height,time=0,switched=false;
   const switchAt=jumpDuration()*.4;
   for(let i=0;i<2600;i++){
    if(double&&!switched&&time>=switchAt){
     switched=true;jumpBase=height;second=true;airReady=false;jumping=.001;activityTime.shoes=boosted?5:0
    }
    action(.005);time+=.005;peak=Math.max(peak,height);
    if(time>.02&&!jumping)break
   }
   return {peak,time,duration:jumpDuration()}
  };
  const runRoofJump=(boosted,double)=>{
   resetActivities();if(boosted)activityTime.shoes=5;
   resetJump();form=1;height=roofHeight;jumping=.001;roofFall=.001;
   fallOrigin=height;fallJumpRoof={};fallJumpCount=0;state='play';elapsed=introEnd+1;
   input(0);
   let peak=height,time=0,switched=false;
   for(let i=0;i<3000;i++){
    if(double&&!switched&&time>.16){
     switched=true;input(0)
    }
    action(.005);time+=.005;peak=Math.max(peak,height);
    if(time>.02&&!roofFall)break
   }
   return {peak,time}
  };

  check(Object.keys(activityNames).sort().join()==='flight,shoes','activity roster');
  const rewardMaps=[];
  for(stage=0;stage<5;stage++){
   start();v=17;
   for(travel=0;travel<lengthM-60;travel+=60)extendCourse();
   let removed=0;
   const counts=Object.fromEntries(pickupKinds.map(k=>[k,0]));
   counts.mystery=0;
   for(const e of rows){
    if(['hammer','key','trail','radar'].includes(e.type))removed++;
    if(e.ride)continue;
    if(Object.hasOwn(counts,e.type))counts[e.type]++
   }
   check(!removed,'removed activity generated on map '+(stage+1));
   check(Object.values(counts).reduce((a,b)=>a+b,0)>20,'too few pickups');
   rewardMaps.push({stage:stage+1,counts})
  }

  stage=0;
  start();rows=[];safeLine=[];diversions=[];bends=[];bonusRoad=[];nextRow=500;v=17;
  check(activitySlot('shoes',35,5),'shoe scene placement');
  for(let i=0;i<30;i++)check(pickupKinds.includes(nextMysteryReward()),'invalid mystery pickup');
  const durations={};
  resetActivities();magnet=0;collect({type:'magnet'});durations.magnet=magnet;
  shieldTime=0;collect({type:'guard'});durations.guard=shieldTime;
  boost=0;collect({type:'boost'});durations.boost=boost;
  boost=windTime=sprintTime=0;collect({type:'wind'});durations.wind=windTime;
  coreTime=0;collect({type:'cool'});durations.cool=coreTime;
  resetActivities();collect({type:'shoes'});durations.shoes=activityTime.shoes;
  check(Object.values(durations).every(v=>v>=3&&v<=5),'pickup durations '+JSON.stringify(durations));
  resetActivities();collect({type:'flight'});
  check(activityTime.flight===10,'flight duration');
  resetActivities();collect({type:'shoes'});
  check(activityTime.shoes===5,'shoe duration');
  updateActivities(.01,35);
  check(activityItems.length===13,'dense shoe coin line');
  check(activityItems.every(e=>e.kind==='shoes'&&e.type==='coin'),'shoe line types');
  check(new Set(activityItems.map(e=>e.z)).size===1,'shoe line lane');
  check(Math.min(...activityItems.map(e=>e.lift))>1.9&&Math.max(...activityItems.map(e=>e.lift))<3.2,'shoe line reachable in air');
  const collectShoeLine=testForm=>{
   resetActivities();collect({type:'shoes'});updateActivities(.01,30);planDelay=999;
   check(activityItems.length===13,'shoe line missing for form '+testForm);
   const line=activityItems.slice(),first=line[0];let got=0;
   resetJump();form=testForm;travel=first.x-4;lane=first.z;launch(true);
   for(let i=0;i<420&&activityItems.length;i++){action(.005);travel+=.15;updateActivities(.005,30)}
   got=line.filter(e=>e.gone).length;
   return {got,total:line.length}
  };
  const normalShoeLine=collectShoeLine(0),airShoeLine=collectShoeLine(1);
  check(normalShoeLine.got>=9,'normal shoe line '+JSON.stringify(normalShoeLine));
  check(airShoeLine.got>=9,'air shoe line '+JSON.stringify(airShoeLine));

  const jumps=[];
  for(form=0;form<5;form++){
   const plain=runJump(form,false,false),boosted=runJump(form,true,false);
   check(boosted.peak>=plain.peak*1.65,'height form '+form+' '+JSON.stringify({plain,boosted}));
   check(boosted.peak>=clearance.tall,'shoe clears tall wall '+form+' '+JSON.stringify({clearance:clearance.tall,boosted}));
   check(boosted.peak>=clearance.duck,'shoe clears blue gate '+form+' '+JSON.stringify({clearance:clearance.duck,boosted}));
   check(boosted.time>=plain.time*1.4,'airtime form '+form+' '+JSON.stringify({plain,boosted}));
   jumps.push({form,plain,boosted})
  }
  const plainDouble=runJump(1,false,true),boostedDouble=runJump(1,true,true);
  check(boostedDouble.peak>=plainDouble.peak*1.65,'air double height '+JSON.stringify({plainDouble,boostedDouble}));
  check(boostedDouble.peak>=clearance.tall,'shoe double clears tall wall '+JSON.stringify({clearance:clearance.tall,boostedDouble}));
  check(boostedDouble.time>=plainDouble.time*1.4,'air double time '+JSON.stringify({plainDouble,boostedDouble}));

  const plainRoof=runRoofJump(false,false),boostedRoof=runRoofJump(true,false);
  check(boostedRoof.peak-roofHeight>=(plainRoof.peak-roofHeight)*1.65,'roof jump height '+JSON.stringify({plainRoof,boostedRoof}));
  check(boostedRoof.time>=plainRoof.time*1.35,'roof jump time '+JSON.stringify({plainRoof,boostedRoof}));
  const plainRoofDouble=runRoofJump(false,true),boostedRoofDouble=runRoofJump(true,true);
  check(boostedRoofDouble.peak-roofHeight>=(plainRoofDouble.peak-roofHeight)*1.15,'roof double height '+JSON.stringify({plainRoofDouble,boostedRoofDouble}));
  check(boostedRoofDouble.time>=plainRoofDouble.time*1.3,'roof double time '+JSON.stringify({plainRoofDouble,boostedRoofDouble}));

  start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=500;v=17;
  resetActivities();collect({type:'shoes'});updateActivities(.01,35);
  const coin=activityItems[6],coinX=coin.x,coinZ=coin.z,coinLift=coin.lift;
  travel=coinX;lane=coinZ;jumping=1;height=coinLift;activeRide=null;roofFall=0;
  updateActivities(.01,35);check(coin.gone,'air coin requires jump');
  resetActivities();collect({type:'flight'});flightLift=freeFlightHeight;height=0;
  updateActivities(.01,35);
  check(activityItems.length===18&&activityItems.every(e=>e.flight),'flight coin line');
  const flightCoin=activityItems[9],flightX=flightCoin.x,flightZ=flightCoin.z,flightH=flightCoin.lift;
  travel=flightX;lane=flightZ;flightLift=flightH;
  updateActivities(.01,35);check(flightCoin.gone,'flight coin collection');
  resetActivities();collect({type:'flight'});updateActivities(10,35);
  check(!activityTime.flight&&!activityItems.length,'flight expiration resets line');
  resetActivities();collect({type:'shoes'});updateActivities(6,35);
  check(!activityTime.shoes&&!activityItems.length,'shoe expiration resets line');

  start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=500;v=17;
  resetActivities();collect({type:'shoes'});updateActivities(.01,35);
  check(activityItems.every(e=>!bonusRoad.some(b=>Math.abs(e.x-b.x)<1.2&&Math.abs(e.z-b.z)<1)),'bonus overlap');
  journey.wallet=reviveCost;state='fail';const left=activityTime.shoes;revive();
  check(activityTime.shoes===left,'revive retains shoes');
  start();check(!activityItems.length&&!activityTime.shoes&&!activityTime.flight,'start reset');
  // Check the actual mesh list for the rider, including the coast down after expiry.
  const paint=drawPlayer;
  let meshes;
  drawPlayer=(parts,bike)=>{meshes=parts.map(([obj])=>obj);paint(parts,bike)};
  const checkPose=(flying,step)=>{
   meshes=null;render();
   check(meshes.includes(rider)&&meshes.includes(foot)&&hands.every(h=>meshes.includes(h)),step+' rider');
   check([chassis,wheel,crank,pedal,steering,cog].every(m=>meshes.includes(m)===!flying),step+' bike')
  };
  try{
   elapsed=clock=introEnd+1;v=17;
   checkPose(false,'ground');
   collect({type:'flight'});checkPose(true,'takeoff');
   flightLift=freeFlightHeight;
   for(let i=0;i<5;i++){
    changeForm(i);check(form===i,'switch form '+i);checkPose(true,'cruise '+i)
   }
   updateActivities(10,17);flightLift=.6;checkPose(true,'descent');
   flightLift=0;checkPose(false,'landed');
   collect({type:'flight'});start();checkPose(false,'restart')
  }finally{drawPlayer=paint}
  return {rewardMaps,normalShoeLine,airShoeLine,jumps,plainDouble,boostedDouble,plainRoof,boostedRoof,plainRoofDouble,boostedRoofDouble}
 });
 if(errors.length)throw Error(errors.join());
 console.log(JSON.stringify(result));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
