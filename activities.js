const activityNames={shoes:'弹跳鞋',flight:'自由飞行'};
const activityDurations={shoes:5,flight:10};
let activityTime={},activityItems=[],activityNext={},planDelay=0;
function shoesActive(){return (activityTime.shoes||0)>0}
function flightActive(){return (activityTime.flight||0)>0}
let flightHazards=[],droppingFlight=false,flightStart=0,dropTime=0;
const riseTime=1.25,landingTime=1.35;
function clearOverhead(x){
 return (flightActive()||droppingFlight||flightLift>.08)&&flightLift<16&&x>travel-19&&x<travel+14
}
function updateFlightHeight(dt){
 if(droppingFlight){
  dropTime+=dt;
  flightLift=flightStart*(1-smoothUnit(dropTime/.42));
  if(!flightLift){droppingFlight=false;protectLandingTurn();rebound=.7;sfx('land');burst(3,9,.1)}
  return
 }
 if(!flightActive()){flightLift=0;return}
 const left=max(0,activityTime.flight-dt),age=activityDurations.flight-left;
 const cruise=cruiseLevel(travel);
 const deck=left<landingTime&&diversions.find(r=>r.kind==='sky'&&travel>=r.x+roofLanding&&travel<r.x+r.len);
 const floorY=deck?roofHeight:0;
 flightLift=mix(floorY,mix(flightStart,cruise,smoothUnit(age/riseTime)),smoothUnit(left/landingTime))
}
function finishCruise(){
 const deck=diversions.find(r=>r.kind==='sky'&&travel>=r.x+roofLanding&&travel<r.x+r.len);
 if(deck){
  activeRide=deck;deck.entered=deck.landed=true;deck.name='屋顶骑行';
  for(const h of [...deck.roofHazards,...deck.roofBoosts])if(h.d<=travel-deck.x)h.checked=true
 }
 protectLandingTurn();flightLift=0;flightHazards=[];rebound=.55;inv=max(inv,.8);sfx('land')
}
function dropFlight(){
 const r=activeRide;
 if(r?.kind==='sky')flightLift+=rideLift(travel);
 flightLift+=height;
 if(r)r.entered=false;
 activeRide=null;
 for(const scene of diversions){
  if(scene.kind!=='sky'||travel<scene.x||travel>=scene.x+scene.len)continue;
  scene.bypassed=scene.decided=true;scene.entered=false;
  for(const e of rows)if(e.ride===scene)e.gone=true
 }
 delete activityTime.flight;delete activityNext.flight;
 flightHazards=[];activityItems=activityItems.filter(e=>!e.flight);
 height=jumping=jumpBase=glide=pitchJump=roofFall=drop=buffer=0;
 second=airReady=queuedGlide=false;
 flightStart=flightLift;dropTime=0;droppingFlight=true;inv=max(inv,.95);
 notice='';sfx('drop');say('飞出边界 · 落回公路',.95)
}
function steerFlight(dir){
 if(abs(to+dir)>1)dropFlight();
 else{to+=dir;sfx('move',dir)}
}
function checkAirHazard(h){
 if(h.checked)return;
 const d=h.x-travel;
 if(d>1.08){
  if(!h.warned&&to===h.k&&d<max(16,roadSpeed()*1.25)){sfx('warnUp');h.warned=true}
  return
 }
 h.checked=true;
 if(d< -1.1||abs(lane-h.k*2.7)>1.23||height>1.6||inv||glory||phase)return;
 collide({type:'airDrone',z:h.k*2.7,group:{}})
}
const airPatrol=batch(()=>{
 // The dark backplate keeps the lights and warning symbol readable against cloud.
 ball(O,[.58,.46,.69],ink,2,20,12);
 ball([-.18,.08,0],[.47,.39,.68],0xe32619,1,20,12);
 ball([-.52,.01,0],[.19,.255,.57],0x1b1020,2,18,10);
 for(const s of sides){
  cyl([0,0,.35*s],[0,.19,.88*s],.115,0xff5925,1,10);
  cyl([-.704,.004,s*.1],[-.637,.10,.42*s],.074,0xff3719,15,10);
  under(M(tr(0,.2,.89*s),rx(P/2)),()=>{
   ring(O,.434,.09,ink,2,20,8);
   ring([0,0,-.054],.435,.053,0xff4a18,15,20,7)
  });
  cyl([0,-.04,s*.89],[0,.29,s*.89],.15,0xff4518,1,12);
  ball([-.047,.31,s*.89],.11,0xffdb49,15,12,6);
  cyl([-.09,-.25,s*.48],[-.09,-.53,s*.58],.05,0xffd422,15,8)
 }
 under(M(tr(0,1.23,0),ry(-P/2)),()=>{
  for(const [size,z,c] of [[1.14,0,ink],[1.04,.07,0xff2711],[.79,.14,0xffcd28]])
   emblem([[0,.91*size],[-.94*size,-.65*size],[.94*size,-.65*size]],z,c);
  box([0,.125,.23],[.17,.55,.11],0x220c11);
  ball([0,-.337,.235],.099,0x220c11,0,12,7)
 })
});
function drawAirHazard(h){
 if(h.checked||h.x-travel>95||h.x<travel-1)return;
 const m=M(onRoad(h.x,h.k*2.7),tr(0,h.lift+.91+.075*sin(clock*6),0));
 draw(airPatrol,m);
 for(const s of sides){
  draw(propeller,M(m,tr(0,.31,.89*s),ry(s*clock*40),scale(1.1,2.6,1.8)));
  draw(particles[0],M(m,tr(-.57,.17,s*.91),scale(4,1.4+.7*sin(clock*10),3)))
 }
}
function resetActivities(){
 flightHazards=[];droppingFlight=false;flightStart=dropTime=0;
 activityTime={};activityItems=[];activityNext={};planDelay=0
}
function takeActivity(k){
 if(!activityNames[k])return;
 if(k==='flight'){
  if(activeRide?.kind==='sky'){
   flightLift=rideLift(travel);activeRide.entered=false;activeRide=null
  }
  flightStart=flightLift;flightHazards=[];droppingFlight=false;activityItems=[]
 }
 if(!activityTime[k])delete activityNext[k];
 activityTime[k]=activityDurations[k];
 planDelay=0;say(activityNames[k]+' · '+activityDurations[k]+' 秒',1.55);sfx('perfect');burst(5,10)
}
function landedShoeRoof(){
 const r=activeRide;
 return r?.kind==='sky'&&r.landed&&!r.bypassed&&travel>=r.x+roofLanding&&travel<r.x+r.len?r:null
}
function roofShoeSlot(r,speed,time){
 const span=speed*.36,hazardMargin=max(7,speed*.17);
 const start=max(r.x+roofLanding+6+span,travel+max(15,speed*.78),activityNext.shoes||0);
 const end=min(r.x+r.len-max(6,speed*.17)-span,lengthM-15,travel+min(155,speed*(time-.18))-span);
 for(let x=start;x<=end;x+=max(1,speed*.045)){
  const d=x-r.x;
  if(activityItems.some(e=>e.deck===r&&abs(e.x-x)<speed*.56+span))continue;
  for(const k of [to,0,-1,1]){
   if(abs(k-to)>1)continue;
   const z=k*2.7;
   if(r.roofHazards.some(h=>!h.gone&&!h.checked&&h.k===k&&abs(h.d-d)<span+hazardMargin)||
      r.roofBoosts.some(h=>!h.checked&&h.k===k&&abs(h.d-d)<span+3.2)||
      rows.some(e=>e.ride===r&&e.roofPickup&&!e.gone&&abs(e.z-z)<1.4&&abs(e.x-x)<span+3.2)||
      bonusRoad.some(e=>!e.gone&&abs(e.z-z)<1.4&&abs(e.x-x)<span+1.4))continue;
   return {kind:'shoes',x,z,deck:r}
  }
 }
 return null
}
// Reserve a complete airborne coin line inside a generated gap.
function activitySlot(k,speed,time){
 if(!activityNames[k])return null;
 const deck=k==='shoes'&&landedShoeRoof();
 if(deck)return roofShoeSlot(deck,speed,time);
 const clearance=max(8,speed*.43),span=speed*(k==='flight'?.44:.36);
 const end=min(lengthM-15,nextRow-clearance-span,travel+min(155,speed*(time-.18))-span);
 const climb=k==='flight'?max(.82,riseTime+.38-(activityDurations.flight-time)):0;
 const start=max(travel+max(15,speed*(k==='flight'?climb:.95)),activityNext[k]||0);
 // Ground traffic and detours are below the flight path.
 if(k==='flight')return start<end&&start+speed*.4<travel+speed*(time-landingTime)?{kind:k,x:start,z:to*2.7}:null;
 for(let x=start;x<end;x+=max(1,speed*.045)){
  if(bends.some(b=>abs(b.x-x)<speed*1.12+span)||
     diversions.some(r=>x>r.x-clearance-span&&x<r.x+r.len+speed*.85+span)||
     rows.some(e=>!e.gone&&abs(e.anchor-x)<span+(e.pickup?(e.type==='coin'?0:3):clearance+(e.dynamic?4:0)))||
     activityItems.some(e=>abs(e.x-x)<speed*.56+span)||
     bonusRoad.some(e=>e.kind!=='magnet'&&abs(e.x-x)<span+3))continue;
  const route=safeLine.find(g=>!g.cleared&&g.x>=x&&g.x<x+speed*.65)?.route??to;
  for(const i of [route,0,-1,1]){
   if(abs(i-route)>1)continue;
   const z=i*2.7;
   if(rows.some(e=>!e.gone&&e.pickup&&abs(e.x-x)<span+1.3&&abs(e.z-z)<1.4)||
      bonusRoad.some(e=>abs(e.x-x)<span+1.4&&abs(e.z-z)<1.4))continue;
   return {kind:k,x,z}
  }
 }
}
function canOfferActivity(k){
 if(!activityNames[k])return true;
 const speed=max(12,roadSpeed());
 return lengthM-travel>speed*5&&!activityTime[k]&&!!activitySlot(k,speed,activityDurations[k])
}
function planActivities(speed){
 for(const k of ['flight','shoes']){
  if(!activityTime[k]||k==='shoes'&&flightActive())continue;
  const slot=activitySlot(k,speed,activityTime[k]);
  if(!slot)continue;
  activityNext[k]=slot.x+speed*(k==='flight'?1.28:1.34);
  if(k==='shoes'){
   const count=13,half=speed*.33;
   for(let i=0;i<count;i++){
    const u=i/(count-1)*2-1,arch=1-u*u;
    activityItems.push({
     ...slot,
     type:'coin',
     x:slot.x+half*u,
     lift:2.05+.72*arch
    });
   }
   continue
  }
  // One blocked lane in the gap between two airborne star lines.
  const x=slot.x+speed*mix(.57,.7,randRow());
  if(x<min(lengthM-10,travel+speed*(activityTime.flight-landingTime-.1))){
   flightHazards.push({x,k:pickOne([-1,0,1]),lift:cruiseLevel(x)})
  }
  const count=18,half=speed*.38,base=slot.z/2.7;
  const direction=base?-base:randRow()<.5?1:-1;
  for(let i=0;i<count;i++){
   const u=i/(count-1)*2-1;
   const x=slot.x+half*u;
   activityItems.push({
    ...slot,
    type:'coin',
    flight:true,
    x,
    z:(base+direction*smoothUnit((u+1)/2))*2.7,
    lift:cruiseLevel(x)-.17+.16*cos(u*T)
   });
  }
 }
}
function hitActivity(e){
 if(!activityTime[e.kind]){e.gone=true;return}
 collect(e)
}
function updateActivities(dt,speed){
 for(const k in activityTime){
  if((activityTime[k]-=dt)<=1e-8){
   delete activityTime[k];
   if(k==='flight')finishCruise()
  }
 }
 if(!flightActive())flightHazards.length=0;
 else if(activityTime.flight<=landingTime){flightHazards=[];activityItems=activityItems.filter(e=>!e.flight)}
 else{
  for(const h of flightHazards)checkAirHazard(h);
  while(flightHazards[0]?.checked)flightHazards.shift()
 }
 if(!Object.keys(activityTime).length){activityItems=[];return}
 if((planDelay-=dt)<=0){planDelay=.14;planActivities(max(12,speed))}
 const deck=landedShoeRoof();
 activityItems=activityItems.filter(e=>{
  if(!activityTime[e.kind]||e.gone||e.deck&&e.deck!==deck)return false;
  const d=e.x-travel;
  if(d<-.98)return false;
  if(e.type==='coin'&&magnet&&e.kind==='shoes'&&d<=22){
   e.pull=smoothUnit(1-d/22);if(d<=.86)hitActivity(e)
  }else if(e.flight){
   e.pull=0;
   if(abs(d)<.97&&abs(lane-e.z)<1.18&&height+flightLift>=2.2&&
      abs(height+flightLift-e.lift)<1.02)hitActivity(e)
  }else{
   e.pull=0;
   // height is the jump above the current riding surface, separate from the roof's rideLift.
   if(abs(d)<.97&&abs(lane-e.z)<1.04&&(!activeRide||e.deck===deck)&&!roofFall&&
      jumping&&abs(height-e.lift)<.92)hitActivity(e)
  }
  return !e.gone
 })
}
function activityHud(){
 const active=Object.keys(activityTime).filter(k=>activityTime[k]);
 show('#activityStatus',active.length>0);
 if(active.length)label('#activityStatus',active.map(k=>activityNames[k]+' '+Math.ceil(activityTime[k])+'s').join(' · '))
}
function drawActivities(shadow){
 for(const h of flightHazards)drawAirHazard(h);
 for(const e of activityItems){
  if(e.x-travel>(shadow?10:85))continue;
  const m=e.pull||0,p=onRoad(mix(e.x,travel,m),mix(e.z,lane,m));
  if(e.type==='coin'){
   const floor=e.deck?roofHeight:0;
   const liveHeight=height+(e.flight?flightLift:floor);
   draw(starMesh,M(p,tr(0,mix(1+e.lift+floor,.9+liveHeight,m),0),ry(-P/2+.32*sin(clock*4+e.x)),scale(e.flight?.92:.82,e.flight?.92:.82,e.flight?.92:.82)));
  }
 }
}
