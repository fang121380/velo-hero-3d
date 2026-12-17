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
 pilotBody(parts,torso);
 for(let j=0;j<2;j++){
  const s=sides[j],hip=tf(torso,[.012,.135,.206*s]);
  const ankle=add(hip,[-.21-.445*stretch,-.58+.43*stretch+.043*s,.025*s]);
  const footPose=M(tr(...ankle),rz(-1.77*stretch),tr(0,-.079,0));
  pilotLimb(parts,s,'leg',hip,ik(hip,ankle,.355,.342,[1,-1,.32*s]),ankle,tf(footPose,[.16,.079,0]),footPose,foot);
  const shoulder=tf(torso,[.052,.622,s*.231]);
  const wrist=add(shoulder,[.42+.09*stretch,.19-.015*stretch,.19*s]);
  const handPose=M(tr(...wrist),tr(.048,-.038,0));
  pilotLimb(parts,s,'arm',shoulder,ik(shoulder,wrist,.295,.284,[0,-1,.42*s]),wrist,tf(handPose,[.074,.032,0]),handPose,hands[j])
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
  r.roofHazards.push({d,k,safe,kind:pickOne(['truck','tube','pipe','barrier','cone'])})
 }
 const gaps=path.slice(1).map((p,i)=>{
  // The path changes by at most one lane. If that lane was just blocked,
  // reserve enough road to finish changing lanes before the pickup.
  const d=mix(path[i].d,p.d,mix(.4,.6,randRow()));
  return {d:r.roofHazards[i-1]?.k===p.k?max(d,path[i].d+10):d,k:p.k}
 });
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
// Only the next hazard can ask for a manoeuvre. An earlier barrier may
// still be occupying the escape lane needed for a later one.
function roofCue(r,d){
 if(notice||inv||glory||phase||r.airHazard&&!r.airHazard.checked&&!r.landed)return;
 const h=r.roofHazards.find(h=>!h.gone&&!h.checked&&h.d>d);
 if(!h||h.k!==to)return;
 const eta=(h.d-d)/max(roadSpeed(),1);
 if(eta>.76)return;
 cueClass='laneCue';
 if(r.landed&&h.kind==='pipe'){
  notice=eta<.46?'屋顶横管 · ↓ 现在俯身':'屋顶横管 · 准备俯身';
  if(eta<.46)cueClass='now low'
 }else if(r.landed&&(h.kind==='cone'||h.kind==='barrier')){
  notice=eta<.32?'屋顶路障 · ↑ 现在跳':'屋顶路障 · 准备跳跃';
  if(eta<.32)cueClass='now'
 }else{
  const dir=h.k?-h.k:h.safe;
  notice='屋顶避障 · '+(dir<0?'← 左移':dir>0?'右移 →':'换道')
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
  roofCue(r,d);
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
// Visual-only finishing vocabulary shared by the special routes and temporary wind reward.
// Profiles follow the five maps' palettes; action colours remain invariant across maps.
const routeLiveries=[
 {base:0x355266,coat:0x386774,edge:0xc7d1cc,brace:0x657d85,tread:0x2a4954,code:0xe5ad5d}, // coast enamel / sandstone
 {base:0x344a46,coat:0x426557,edge:0xb9c5ac,brace:0x667565,tread:0x29453e,code:0xc99d58}, // pine green / larch
 {base:0x34485e,coat:0xa95343,edge:0xb9c7d2,brace:0x7a899c,tread:0x314655,code:0xffb257}, // red structural steel
 {base:0x252c49,coat:0x514678,edge:0xaab3cf,brace:0x596888,tread:0x363957,code:0xefa358}, // harbour indigo / violet
 {base:0x344c6c,coat:0x4a6188,edge:0xd5e8ed,brace:0x7295ab,tread:0x425570,code:0xefb85f}  // snow zinc / frost
];
const routeSignals={air:0x5bd7ef,wind:0x67edc8,spring:0xbf83e7,relay:0x72e7d9,cream:0xffe4ab,power:0xffc561};
// Move top-only markings into one contiguous batch, keeping normals face-up.
function routePanelMark(ps,y,c,k=0){
 const winding=ps.reduce((t,p,i)=>{const q=ps[(i+1)%ps.length];return t+p[0]*q[1]-p[1]*q[0]},0);
 const a=(winding>0?ps.slice().reverse():ps).map(([x,z])=>[x,y,z]);
 face(a[0],a[1],a[2],a[3],c,k)
}
function routeChevron(x,y,w,l,c,k=0){
 for(const side of sides)routePanelMark([[x-l,.98*w*side],[x-l*.65,w*side],[x+l*.51,0],[x+l*.16,0]],y,c,k)
}
function routeBolt(x,y,z,c){
 // Recessed hardware at the facing surface, never an additional obstacle.
 box([x,y,z],[.075,.026,.075],c,1)
}
const routeKit=routeLiveries.map(m=>{
 const S=routeSignals;
 return {
  roof:batch(()=>{
   // Original 4.12 m deck, +Y normal, and lane marks/rails. Flush seams only.
   box([0,-.28,0],[4.12,.55,8.24],m.base);
   for(const k of [-1,0,1]){
    const z=k*2.7;box([0,-.018,z],[4.12,.036,2.7],k===0?m.brace:m.tread);
    box([-1.985,.003,z],[.065,.005,2.6],m.base);
    for(const s of sides)box([.13,.001,z+.99*s],[3.12,.002,.042],m.base)
   }
   for(const s of sides){
    box([0,.008,s*1.35],[2.2,.016,.07],0xc5d5e0);
    box([0,.24,s*4.09],[4.12,.48,.12],m.coat);
    box([0,.49,s*4.09],[4.12,.06,.15],m.edge,1);
    box([0,.366,s*4.021],[1.82,.057,.019],s<0?S.air:S.cream,15);
    box([0,-.121,s*4.102],[4.12,.07,.026],m.edge,1);
    for(const x of [-1.5,1.5]){
     box([x,.282,s*4.011],[.16,.21,.019],m.brace,1);
     routeBolt(x,.464,s*4.055,m.base)
    }
   }
  }),
  support:batch(()=>{
   for(const s of sides){
    box([0,3.3,s*4.35],[1.05,6.6,.45],m.base);
    box([0,3.25,s*4.58],[.34,5.8,.04],m.edge,17);
    box([0,6.37,s*3.97],[1.45,.5,1.14],m.coat);
    for(const y of [.12,2.16,4.24,6.19]){
     box([0,y,s*4.357],[.95,.15,.429],m.brace,1);
     for(const x of [-.32,.32])box([x,y,s*4.575],[.089,.089,.039],m.edge,1)
    }
    for(const y of [1.16,1.38,1.60]){
     under(M(tr(0,y,s*4.115),rz(-.56)),()=>box(O,[.80,.072,.045],m.code))
    }
    cyl([.325,5.03,s*4.332],[-.32,6.35,s*4.02],.062,m.edge,1,6)
   }
  }),
  roofDrive:batch(()=>{
   // Dedicated roof traction strip in the original pickup pad's visual envelope.
   box([0,.026,0],[4.32,.064,2.22],m.base);
   box([0,.059,0],[4.14,.038,1.98],m.tread);
   for(const s of sides){
    box([0,.095,1.039*s],[4.27,.076,.119],m.brace,1);
    box([0,.129,1.027*s],[4.01,.018,.049],S.wind,15);
    for(const x of [-1.68,1.68])routeBolt(x,.117,1.075*s,m.edge);
    box([.4,.225,1.04*s],[.30,.235,.141],m.coat);
    box([.4,.343,1.039*s],[.16,.02,.095],S.wind,15)
   }
   for(const x of [-1.27,0,1.27])routeChevron(x,.098,.78,.64,S.wind,15);
   // The vertical sign is a visual beacon, not a gate or a solid. Existing pad bounds are retained.
   for(const j of [-1,1])for(const s of sides){
    cyl([.39,1.05+j*.206,.38*s],[.39,1.24+j*.206,0],.073,m.base,1,6);
    cyl([.304,1.05+j*.206,.38*s],[.304,1.24+j*.206,0],.041,j===1?S.wind:S.cream,15,6)
   }
  }),
  launch:batch(()=>{
   box([0,.04,0],[5,.08,2.36],m.base);
   box([0,.078,0],[4.84,.018,2.14],m.tread);
   for(const s of sides){
    box([0,.1,1.13*s],[5,.10,.08],m.coat);
    box([0,.137,1.12*s],[4.92,.026,.043],S.air,15);
    for(const x of [-2.19,-1.39,1.39,2.19])routeBolt(x,.095,s*1.01,m.edge);
    for(const y of [1.23,1.62]){
     cyl([-.04,y,.47*s],[.18,y+.17,.09*s],.037,S.cream,15,6)
    }
    for(let j=0;j<3;j++)box([-2.19+j*.18,.081,.56*s],[.08,.014,.25],m.code);
   }
   for(let i=-1;i<=1;i++)routeChevron(i*1.41,.103,.74,.72,S.air,15);
   box([2.18,.094,0],[.095,.016,1.66],m.edge,1)
  }),
  spring:batch(()=>{
   box([0,.04,0],[3.7,.1,2.35],m.base);
   box([0,.094,0],[3.47,.018,1.99],0x503968);
   for(const s of sides){
    box([0,.13,1.09*s],[3.7,.12,.10],m.brace,1);
    box([0,.175,1.09*s],[3.5,.025,.048],S.power,15);
    for(const x of [-1.53,1.53]){
     box([x,.119,.79*s],[.31,.026,.24],m.coat);
     routeBolt(x,.141,.79*s,m.edge)
    }
    for(const x of [-.95,0,.95])box([x,.091,.58*s],[.4,.019,.48],m.brace)
   }
   for(const x of [-1.,0,1.])routeChevron(x,.128,.78,.84,S.spring,15)
  }),
  windGate:batch(()=>{
   // The original open cross section is unchanged; teal edges distinguish crouch entry.
   for(const s of sides){
    box([0,1.52,1.21*s],[.24,3.04,.15],m.coat);
    box([-.13,1.52,1.21*s],[.05,2.97,.07],m.edge,1);
    box([-.158,1.54,1.21*s],[.006,2.82,.044],S.wind,15);
    for(const h of [.22,1.07,2.37,2.86])box([0,h,1.21*s],[.24,.078,.15],m.base);
    for(const x of [-.089,.089])box([x,.183,1.21*s],[.059,.076,.15],m.code);
    for(let j=0;j<2;j++)cyl([-.175,1.66+j*.42,0],[-.175,1.96+j*.42,s*.55],.047,S.wind,15,7)
   }
   box([0,2.96,0],[.43,.15,2.56],m.base);
   box([-.20,2.966,0],[.028,.094,1.70],m.brace,1);
   for(const s of sides)box([-.218,2.967,s*.73],[.008,.053,.16],m.code,15)
  }),
  rotor:batch(()=>{
   // Airfoil blades with compact hub and fixed glow; no change to rotation or its safety cue.
   ball(O,.15,m.base,1,8,5);
   cyl([-.079,0,0],[.079,0,0],.102,m.edge,1,10,.089);
   for(let i=0;i<5;i++)under(rx(i*T/5),()=>{
    box([0,.235,0],[.074,.30,.096],m.coat);
    under(rz(.145),()=>box([0,.398,-.042],[.063,.278,.099],S.wind,15))
   })
  }),
  relayRing:batch(()=>{
   // Clear opening; the previous route cue is a hoop of radius 1.17 m. Stay inside it.
   under(ry(P/2),()=>{
    ring(O,1.124,.075,m.base,1,34,5,.70);
    for(let i=0;i<6;i++){
     const t=i*T/6;
     ring(O,1.172,.031,S.relay,15,7,4,.68,t+.07,t+.86);
     const x=cos(t)*1.143,y=sin(t)*1.143;
     ball([x,y,.014],[.068,.068,.059],i%3===0?S.cream:m.edge,i%3===0?15:1,8,5)
    }
   })
  })
 }
});
const currentRouteKit=()=>routeKit[stage]||routeKit[0];
function drawScene(r,shadow){
 const d=travel-r.x,z=r.track*2.7,kit=currentRouteKit();
 const at=(x,h=0,k=z)=>M(onRoad(r.x+x,k),tr(0,h,0));
 if(r.kind==='sky'){
  if(r.bypassed)return;
  if(r.airHazard&&!r.landed&&!flightActive()&&(!r.decided||r.entered))drawAirHazard(r.airHazard);
  if(d<0)draw(kit.launch,M(at(0),rz(Math.atan(incline(r.x)))));
  for(let start=roofLanding;start<r.len;start+=4){
   const width=min(4,r.len-start),x=start+width/2;
   if(x<d-12||x>d+(shadow?14:102))continue;
   const slope=incline(r.x+x),stretch=width<4?width/4.12:1;
   // Fit the final partial tile to the deck exit instead of leaving it unsupported.
   draw(kit.roof,M(at(x,roofHeight,0),rz(Math.atan(slope)),scale(Math.hypot(1,slope)*stretch,1,1)));
   if((start-roofLanding)%16===0)draw(kit.support,at(x,0,0))
  }
  for(const h of r.roofHazards)if(!h.gone&&h.d>d-3&&h.d<d+100){
   const p=at(h.d,roofHeight,h.k*2.7);
   if(h.kind==='truck')draw(trafficSkins.mesh(4,stage),M(p,scale(.42,.56,.5)));
   else if(h.kind==='tube'){
    for(let j=-1;j<=1;j++)draw(tubeSlice,M(at(h.d+j*.92,roofHeight,h.k*2.7),scale(.54,.62,.54)))
   }else if(h.kind==='pipe')draw(tubeSlice,M(p,tr(0,.68,0),scale(.6,.58,.6)));
   else if(h.kind==='cone')draw(coneMesh,p);
   else draw(barrier,p)
  }
  for(const pad of r.roofBoosts)if(pad.d>d-3&&pad.d<d+100)draw(kit.roofDrive,at(pad.d,roofHeight,pad.k*2.7))
 }else if(r.kind==='spring'){
  for(const x of [0,56])draw(kit.spring,M(at(x),rz(Math.atan(incline(r.x+x)))));
  if(d<28)draw(kit.relayRing,at(28,3.45));
  if(d<84&&r.bounced!==false)draw(kit.relayRing,at(84,5))
 }else for(const g of r.gates){
  if(g.d<d-1||g.d>d+98)continue;
  const p=at(g.d,0,g.k*2.7);
  if(r.kind==='relay')draw(kit.relayRing,M(p,tr(0,1.15,0)));
  else{
   draw(kit.windGate,p);
   draw(kit.rotor,M(p,tr(0,2.77,0),rx(clock*11)))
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
const airMarks=[0x64dff9,0xe3a0fc].map((tint,level)=>({
 marker:batch(()=>{
  under(ry(P/2),()=>{
   ring(O,.427,.040,0x2c4862,1,22,5,.76);
   for(let j=0;j<4;j++)ring([0,0,.011],.446,.024,tint,15,5,4,.68,j*P/2+.06,j*P/2+1.26)
  });
  for(let j=0;j<=level;j++)for(const s of sides){
   const a=[.002,.520+j*.19,.233*s],b=[.002,.684+j*.19,0];
   cyl(a,b,.042,0x4a5273,1,6);
   cyl([-.033,a[1],a[2]],[-.033,b[1],b[2]],.018,tint,15,6)
  }
 }),
 foot:batch(()=>{
  under(rx(P/2),()=>{
   ring(O,.27,.032,0x3c5165,1,16,5);
   for(let j=0;j<4;j++)ring(O,.288,.020,tint,15,4,4,.66,j*P/2+.06,j*P/2+1.12)
  });
  for(let j=0;j<3;j++){
   box([0,.14+j*.28,0],[.044,.105,.044],0x40536b,1);
   box([-.025,.14+j*.28,0],[.006,.059,.029],tint,15)
  }
 }),
 dash:batch(()=>{
  for(const x of [-.35,0,.35]){
   box([x,0,0],[.21,.055,.065],0x456078,1);
   box([x,.027,0],[.153,.001,.042],tint,15)
  }
 }),
 takeoff:batch(()=>{
  for(let i=0;i<=level;i++){
   const x=-.08-i*1.30;
   routeChevron(x,.083,.84,.90,0x314f69);
   routeChevron(x+.02,.089,.71,.78,tint,15);
   for(const s of sides)box([x-.227,.066,.839*s],[.14,.038,.085],tint,15)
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
