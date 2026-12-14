// Optional routes use road distance so the rider, scenery and pickups stay together.
const bonusRoutes=['sky','relay','spring','windway'];
const sceneLengths={sky:280,relay:144,spring:112,windway:128,form:104,weave:110,tube:60};
Object.assign(rideNames,{sky:'高空飞行',relay:'霓虹接力',spring:'弹簧接力',windway:'风洞蓄力'});
function isFlying(){return state!=='home'&&activeRide?.kind==='sky'&&!activeRide.landed}
// Keep the bike hidden through the descent, without extending pickup effects.
function usesFlightPose(){return isFlying()||flightActive()||flightLift>.08}
function flightPose(parts){
 let stretch=smoothUnit(flightLift/2.4);
 if(isFlying()){
  const d=travel-activeRide.x;
  stretch=smoothUnit(d/11)*smoothUnit((80-d)/13)
 }
 const torso=M(tr(-.19,.8+.08*stretch,0),rz(-.37-.72*stretch),rx(.08*sin(clock*4)));
 parts.length=0;
 parts.push([rider,torso]);
 for(let j=0;j<2;j++){
  const s=sides[j],hip=tf(torso,[.012,.135,.206*s]);
  const ankle=add(hip,[-.21-.445*stretch,-.58+.43*stretch+.043*s,.025*s]);
  limb(hip,ik(hip,ankle,.355,.342,[1,-1,.32*s]),ankle,false,s);
  parts.push([foot,M(tr(...ankle),rz(-1.77*stretch),tr(0,-.079,0))]);
  const shoulder=tf(torso,[.052,.622,s*.231]);
  const wrist=add(shoulder,[.42+.09*stretch,.19-.015*stretch,.19*s]);
  limb(shoulder,ik(shoulder,wrist,.295,.284,[0,-1,.42*s]),wrist,true,s);
  parts.push([hands[j],M(tr(...wrist),tr(.048,-.038,0))])
 }
}
const roofHeight=7,roofLanding=74,skyApproachClearance=32,skyExitClearance=84;
// Cruise, stars and drones share an absolute flight level above the tallest skyline.
function cruiseLevel(x){return freeFlightHeight-elevation(x)}
function aerialLift(r,d,bounced=r.bounced){
 const u=clamp(d/r.len);
 const entry=(r.entryHeight||0)*(1-smoothUnit(d/22));
 if(r.kind==='sky')return entry+9.4*smoothUnit(u/.235)-(9.4-roofHeight)*smoothUnit((u-.235)/(roofLanding/r.len-.235));
 const t=u<.5?u*2:u*2-1;
 return entry+4*t*(1-t)*(u<.5?2.45:bounced?4:0)
}
// Lay out a new walkable line first. Adjacent sections share a lane-change window.
function planRoof(r,star){
 const lanes=[-1,0,1],count=8+floor(randRow()*3);
 const path=[{d:roofLanding,k:pickOne(lanes)}];
 r.roofHazards=[];r.roofBoosts=[];r.roofPickups=[];
 for(let i=0;i<count;i++){
  const d=100+(r.len-118)*i/(count-1)+mix(-2.5,2.5,randRow());
  const prev=path.at(-1).k;
  const safe=i%2===1?pickOne(lanes.filter(k=>abs(k-prev)===1)):prev;
  path.push({d,k:safe});
  const k=pickOne(lanes.filter(k=>k!==safe&&k!==prev));
  r.roofHazards.push({d,k,kind:pickOne(['truck','tube','pipe','barrier','cone'])})
 }
 const gaps=path.slice(1).map((p,i)=>({d:mix(path[i].d,p.d,mix(.4,.6,randRow())),k:p.k}));
 for(let i=0;i<7;i++){
  const [slot]=gaps.splice(floor(randRow()*gaps.length),1);
  if(i<4)r.roofPickups.push(slot);
  else r.roofBoosts.push(slot)
 }
 r.roofPickups.sort((a,b)=>a.d-b.d);
 for(const p of r.roofPickups)p.kind=choosePickup(r.x+p.d,'roof');
 const rewards=[...r.roofPickups,...r.roofBoosts];
 const airX=mix(49,61,randRow());
 r.airHazard={x:r.x+airX,k:pickOne(lanes),lift:aerialLift(r,airX)};
 for(let d=mix(4,7,randRow());d<r.len-2;d+=mix(4.3,6.6,randRow())){
  const h=aerialLift(r,d);
  if(d<roofLanding){
   for(const k of d<25?[r.track]:lanes){
    if(k!==r.airHazard.k||abs(d-airX)>7)star(d,k,h)
   }
   continue
  }
  const k=(path.find(p=>p.d>=d)||path.at(-1)).k;
  for(const side of lanes){
   if(side!==k&&randRow()>.32)continue;
   if(r.roofHazards.some(p=>p.k===side&&abs(p.d-d)<7))continue;
   if(rewards.some(p=>p.k===side&&abs(p.d-d)<3.2))continue;
   star(d,side,h)
  }
 }
 for(const p of r.roofPickups){
  const e=put(r.x+p.d,p.k*mirror,p.kind);e.ride=r;e.lift=roofHeight-.12;e.roofPickup=true
 }
}
function planScene(r){
 r.scene=true;r.gates=[];r.goal=7;
 const star=(d,k,h)=>{
  const e=put(r.x+d,k*mirror,'coin');e.ride=r;e.lift=h-.12;return e
 };
 if(r.kind==='relay'){
  r.goal=4;
  for(let i=0;i<5;i++){
   const k=[0,1,0,-1,0][i]*mirror;
   r.gates.push({d:16+28*i,k});
   for(let j=-1;j<=1;j++)star(16+28*i+4*j,k,0)
  }
 }else if(r.kind==='windway'){
  r.goal=3;
  for(const d of [20,48,76,104]){
   r.gates.push({d,k:r.track});
   for(let j=-1;j<=1;j++)star(d+4*j,r.track,-.36)
  }
 }else if(r.kind==='sky'){
  r.goal=20;
  planRoof(r,star)
 }else{
  const n=13;
  r.goal=9;
  for(let i=1;i<=n;i++){
   const d=r.len*i/(n+1);
   const h=aerialLift(r,d,true);
   const e=star(d,r.track,h);
   if(d>r.len/2)e.reboundStar=true;
  }
 }
}
function stepScene(r,d){
 if(!r.decided){
  r.decided=true;
  r.entered=r.kind==='relay'||r.kind==='windway'||to===r.track;
  if(r.entered&&!r.gates.length){
   activeRide=r;
   r.entryHeight=height;
   height=jumping=drop=jumpBase=crouching=buffer=pitchJump=roofFall=0;
   second=airReady=false;
   burst(1,14);sfx('jump')
  }
 }
 if(!r.entered)return;
 if(r.kind==='sky'){
  if(d>=roofLanding&&!r.landed){r.landed=true;r.name='屋顶骑行';sfx('land');burst(3,8)}
  if(!r.landed&&r.airHazard)checkAirHazard(r.airHazard);
  for(const h of r.roofHazards){
   if(h.gone||h.checked||d<h.d)continue;h.checked=true;
   if(abs(lane-h.k*2.7)<1.2){
    const duckSafe=h.kind==='pipe'&&duck>.66&&!jumping;
    const jumpSafe=height+flightLift>=({truck:1.54,tube:1.46,pipe:2.05,barrier:clearance.wall,cone:clearance.cone}[h.kind]);
    if(duckSafe||jumpSafe){points+=180;sfx('perfect');say('屋顶险段 +180',.75)}
    else if(!phase&&!glory&&!inv){
     const type=h.kind==='truck'?'truck':h.kind==='pipe'?'pipe':h.kind==='cone'?'cone':'wall';
     collide({type,group:{},z:h.k*2.7});
     if(!life)return
    }
   }
  }
  for(const pad of r.roofBoosts){
   if(pad.checked||d<pad.d)continue;pad.checked=true;
   if(abs(lane-pad.k*2.7)<1.1&&!jumping){boost=max(boost,3);points+=100;sfx('boost');say('屋顶加速 +100',.7)}
  }
 }else if(r.kind==='spring'){
  if(d>=r.len/2&&!r.decidedBounce){
   r.decidedBounce=true;r.bounced=!!r.armed;
   if(r.bounced){sfx('double');burst(3,14);points+=200;say('二次弹射 +200',.8)}
   else{
    activeRide=null;r.entered=false;sfx('land');
    for(const e of rows)if(e.ride===r&&e.reboundStar){
     e.reboundStar=false;e.fallback=true;e.lift=-.12
    }
   }
  }
 }else for(const g of r.gates){
  if(g.checked||d<g.d)continue;
  g.checked=true;
  if(abs(lane-g.k*2.7)<1.1&&(r.kind==='relay'||duck>.64&&!jumping)){
   g.lit=true;r.hits++;points+=60;addLight(5);sfx('perfect');burst(1,7)
  }
 }
}
function finishScene(r){
 if(!rideCompleted(r))return;
 if(r.kind==='windway'){boost=max(boost,3.5);sfx('boost')}
 if(r.kind==='relay'){startMagnet();sfx('magnet')}
}
const roofModule=batch(()=>{
 box([0,-.28,0],[4.12,.55,8.24],0x263b54);
 for(const k of [-1,0,1]){
  box([0,-.018,k*2.7],[4.12,.036,2.7],k===0?0x435c79:0x384e6a);
 }
 for(const s of sides){
  box([0,.008,s*1.35],[2.2,.016,.07],0xa8c3d5);
  box([0,.24,s*4.09],[4.12,.48,.12],0x36536e);
  box([0,.49,s*4.09],[4.12,.06,.15],0x73cedc,15)
 }
});
const roofSupport=batch(()=>{
 for(const s of sides){
  box([0,3.3,s*4.35],[1.05,6.6,.45],0x354b65);
  box([0,3.25,s*4.58],[.34,5.8,.04],0x6689ac,17);
  box([0,6.37,s*3.97],[1.45,.5,1.14],0x36536e)
 }
});
const roofVent=batch(()=>{
 box([0,.33,0],[1.75,.66,2.03],0xe76429);
 for(let i=-3;i<=3;i++)box([-.89,.34,i*.27],[.04,.48,.13],0xffe19b,15);
 box([0,.67,0],[1.8,.04,2.1],0x273c56)
});
const flightPad=batch(()=>{
 box([0,.04,0],[5,.08,2.36],0x11418a);
 for(const s of sides){
  box([0,.1,1.13*s],[5,.1,.08],0x57ffff,15);
  for(let i=-1;i<=1;i++){
   cyl([i*1.49-.5,.112,.86*s],[i*1.49+.38,.112,0],.106,0x6cffff,15,7);
   cyl([0,1.18+i*.39,.51*s],[0,1.5+i*.39,0],.065,0xffee76,15,7)
  }
 }
});
const springPlate=batch(()=>{
 box([0,.04,0],[3.7,.1,2.35],0x49206a);
 for(const s of sides){
  for(let j=-1;j<=1;j++)under(M(tr(j,.14,.41*s),ry(-s*.58)),()=>box(O,[.22,.07,1],0xff80ef,15));
  box([0,.13,1.09*s],[3.7,.12,.1],0xffd727,15)
 }
});
const windRotor=batch(()=>{
 for(let i=0;i<5;i++)under(rx(i*T/5),()=>box([0,.31,0],[.1,.5,.15],0x87ffed,15));
 ball(O,.15,cream,1,8,5)
});
const airGate=batch(()=>{
 for(const s of sides){
  box([0,1.52,1.21*s],[.24,3.04,.15],0x164e72);
  box([-.13,1.52,1.21*s],[.05,2.97,.07],0x2effd2,15);
  for(let j=0;j<2;j++)cyl([-.18,1.66+j*.42,0],[-.18,1.96+j*.42,s*.55],.065,0x62ffea,15,7)
 }
 box([0,2.96,0],[.43,.15,2.56],0x346693)
});
function drawScene(r,shadow){
 const d=travel-r.x,z=r.track*2.7;
 const at=(x,h=0,k=z)=>M(onRoad(r.x+x,k),tr(0,h,0));
 if(r.kind==='sky'){
  if(r.bypassed)return;
  if(r.airHazard&&!r.landed&&!flightActive()&&(!r.decided||r.entered))drawAirHazard(r.airHazard);
  if(d<0)draw(flightPad,M(at(0),rz(Math.atan(incline(r.x)))));
  for(let start=roofLanding;start<r.len;start+=4){
   const width=min(4,r.len-start),x=start+width/2;
   if(x<d-12||x>d+(shadow?14:102))continue;
   const slope=incline(r.x+x),stretch=width<4?width/4.12:1;
   // Fit the final partial tile to the deck exit instead of leaving it unsupported.
   draw(roofModule,M(at(x,roofHeight,0),rz(Math.atan(slope)),scale(Math.hypot(1,slope)*stretch,1,1)));
   if((start-roofLanding)%16===0)draw(roofSupport,at(x,0,0))
  }
  for(const h of r.roofHazards)if(!h.gone&&h.d>d-3&&h.d<d+100){
   const p=at(h.d,roofHeight,h.k*2.7);
   if(h.kind==='truck')draw(dumpBed,M(p,scale(.42,.56,.5)));
   else if(h.kind==='tube'){
    for(let j=-1;j<=1;j++)draw(tubeSlice,M(at(h.d+j*.92,roofHeight,h.k*2.7),scale(.54,.62,.54)))
   }else if(h.kind==='pipe')draw(tubeSlice,M(p,tr(0,.68,0),scale(.6,.58,.6)));
   else if(h.kind==='cone')draw(coneMesh,p);
   else draw(barrier,p)
  }
  for(const pad of r.roofBoosts)if(pad.d>d-3&&pad.d<d+100)draw(windPad,at(pad.d,roofHeight,pad.k*2.7))
 }else if(r.kind==='spring'){
  for(const x of [0,56])draw(springPlate,M(at(x),rz(Math.atan(incline(r.x+x)))));
  if(d<28)draw(turnRing,at(28,3.45));
  if(d<84&&r.bounced!==false)draw(turnRing,at(84,5))
 }else for(const g of r.gates){
  if(g.d<d-1||g.d>d+98)continue;
  const p=at(g.d,0,g.k*2.7);
  if(r.kind==='relay')draw(turnRing,M(p,tr(0,1.15,0)));
  else{
   draw(airGate,p);
   draw(windRotor,M(p,tr(0,2.77,0),rx(clock*11)))
  }
 }
}
function skySection(x){
 return diversions.some(r=>{
  if(r.kind!=='sky'||x<r.x-skyApproachClearance)return false;
  const end=r.x+r.len+skyExitClearance;
  return x<=(roofFall&&r===fallJumpRoof?max(end,travel+38):end)
 })
}
const airMarks=[0x3affff,0xea81ff].map((tint,level)=>({
 marker:batch(()=>{
  under(ry(P/2),()=>ring(O,.44,.032,tint,15,24,5));
  for(let j=0;j<=level;j++)for(const s of sides)
   cyl([0,.52+j*.19,.23*s],[0,.69+j*.19,0],.045,tint,15,6)
 }),
 foot:batch(()=>{
  under(rx(P/2),()=>ring(O,.28,.034,tint,15,16,4));
  for(let j=0;j<3;j++)box([0,.14+j*.28,0],[.045,.105,.045],tint,15)
 }),
 dash:batch(()=>{for(const x of [-.35,0,.35])box([x,0,0],[.21,.055,.065],tint,15)}),
 takeoff:batch(()=>{
  for(let i=0;i<=level;i++)for(const s of sides){
   cyl([-i*1.3,.065,.82*s],[.88-i*1.3,.065,0],.105,tint,15,7)
  }
 })
}));
function drawAirPath(e,p){
 const marks=airMarks[+!!e.high],h=1+e.lift;
 const floorY=e.ride&&!e.reboundStar?surface(e.ride,e.x-e.ride.x):0;
 draw(marks.marker,M(p,tr(0,h,0)));
 draw(marks.foot,M(p,tr(0,floorY+.055,0),rz(Math.atan(incline(e.x))),scale(1,max(.1,h-floorY-.48),1)));
 const last=e.arcPrev;
 if(!last){
  const x=e.reboundStar?e.ride.x+56:e.x-roadPaceAt(e.x)/3.6*(e.high?.5:.09);
  if(x>travel-1)draw(marks.takeoff,M(onRoad(x,e.z),tr(0,e.ride?surface(e.ride,x-e.ride.x):0,0),rz(Math.atan(incline(x)))));
  return
 }
 if(last.magnetRange||last.x<travel-.8)return;
 const span=e.x-last.x;
 const dy=e.lift-last.lift+elevation(e.x)-elevation(last.x);
 draw(marks.dash,M(onRoad((e.x+last.x)/2,e.z),tr(0,h-(e.lift-last.lift)/2,0),
  rz(Math.atan2(dy,span)),scale(Math.hypot(span,dy)*.84,1,1)))
}
function linkArcs(first){
 const last=new Map();
 for(let i=first;i<rows.length;i++){
  const e=rows[i];
  if(!e.air&&!e.deckJump&&!e.reboundStar)continue;
  const key=e.z+'/'+!!e.high;
  const prev=last.get(key);
  if(prev&&e.x>prev.x&&e.x-prev.x<15)e.arcPrev=prev;
  last.set(key,e)
 }
}
