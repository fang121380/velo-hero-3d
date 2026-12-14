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
  const p=await b.newPage({offline:true,viewport:{width:390,height:844}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href);
  const result=await p.evaluate(()=>{
   muted=true;
   const check=(ok,label)=>{if(!ok)throw Error(label)};
   const reset=(f=0)=>{
    stage=0;defaultForm=f;start();
    elapsed=clock=4;v=13;travel=107;
    rows=[];safeLine=[];bends=[];resetRides();nextRow=nextTurn=Infinity;
   };
   const deck=()=>{
    const r={kind:'sky',x:0,len:280,track:0,hits:0,goal:20,entered:true,landed:true,
     decided:true,scene:true,gates:[],roofHazards:[],roofBoosts:[],roofPickups:[]};
    activeRide=r;diversions=[r];return r
   };
   const place=(r,type,x,k)=>{
    const e=put(x,k*mirror,type);
    e.ride=r;e.roofPickup=true;e.lift=roofHeight-.12;
    return e
   };
   const pass=(s)=>{for(let i=0;i<Math.round(s*144);i++)tick(1/144)};
   reset();
   const r=deck(),speed=roadSpeed(),preferred=activitySlot('shoes',speed,5);
   r.roofHazards.push({d:preferred.x,k:0,kind:'truck'});
   r.roofBoosts.push({d:preferred.x,k:1});
   const nearby=place(r,'guard',preferred.x-8,-1);
   const reserved=activitySlot('shoes',speed,5);
   check(reserved&&reserved.deck===r&&(reserved.x!==preferred.x||reserved.z!==preferred.z),'roof obstacles must influence the line');
   collect({type:'shoes'});updateActivities(.01,speed);
   check(activityItems.length===13&&activityItems.every(e=>e.deck===r&&e.x>roofLanding+6&&e.x<r.len-6),'complete line sits on the roof');
   for(const e of activityItems){
    check(e.z!==0||abs(e.x-r.roofHazards[0].d)>=7,'line avoids roof trucks');
    check(e.z!==2.7||abs(e.x-r.roofBoosts[0].d)>=3.2,'line avoids roof boost pads');
    check(e.z!==nearby.z||abs(e.x-nearby.x)>=3.2,'line avoids roof pickups');
   }
   prepareRoad();
   const drawn=[],originalDraw=draw;
   draw=(obj,m)=>{if(obj===starMesh)drawn.push(m[13])};
   try{drawActivities(false)}finally{draw=originalDraw}
   check(drawn.length===13&&drawn.every((y,i)=>y-elevation(activityItems[i].x)>roofHeight+2.9),'roof star arc is visible above the deck');
   activeRide=null;updateActivities(.01,speed);
   check(!activityItems.some(e=>e.deck===r),'leaving the deck removes its old arc');
   const collected=[];
   for(const f of [0,1,2,3,4]){
    reset(f);
    const d=deck(),pickup=place(d,'shoes',travel+.45,0);
    pass(.02);
    check(pickup.gone&&activityTime.shoes>4.9&&activityItems.length===13,'actual roof pickup produces arc in form '+f);
    activityHud();
    check(!$('#activityStatus').hidden&&$('#activityStatus').textContent.includes('弹跳鞋'),'shoe status in form '+f);
    const line=activityItems.slice();
    planDelay=999;
    const lead=f===4?.104:.165;
    while(travel<line[0].x-roadSpeed()*lead)tick(1/144);
    input(0);pass(1.2);
    const got=line.filter(e=>e.gone).length;
    check(got>=9,'roof arc jump collection in form '+f+': '+got);
    collected.push(got);
   }
   reset();const short=deck();travel=short.len-10;
   collect({type:'shoes'});updateActivities(.01,roadSpeed());
   check(!activityItems.length,'do not project a phantom arc beyond the roof end');
   reset();const airborne=deck();airborne.landed=false;travel=roofLanding-12;
   collect({type:'shoes'});updateActivities(.01,roadSpeed());
   check(!activityItems.some(e=>e.deck),'do not spawn rooftop arcs while flying to the roof');
   reset();collect({type:'shoes'});updateActivities(.01,roadSpeed());
   check(activityItems.length===13&&activityItems.every(e=>!e.deck),'normal road retains its existing arc');
   return {visibleRoofStars:drawn.length,collected,roofMargin:'passed',ordinaryRoad:'passed'};
  });
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
