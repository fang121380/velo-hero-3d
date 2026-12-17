// Temporary rewards stay separate from the authored course and its scoring groups.
let bonusRoad=[],coreTime=0,windTime=0,sprintTime=0,flightLift=0;
const nextBonus={};
let magnetWait=0,magnetPattern=-1;
function startMagnet(){
 if(!magnet){
  delete nextBonus.magnet;
  magnetWait=mix(.3,.65,randRow());
  magnetPattern=-1
 }
 magnet=magnetDuration
}
// Mix paired streams, three-wide ribbons, staggered diagonals and opening fans.
function magnetTrail(speed){
 if(magnetWait>0)return;
 const end=min(lengthM-2,travel+speed*max(0,magnet-.09));
 let x=nextBonus.magnet??travel+max(13,speed*.44);
 while(x<end&&x<travel+speed*1.05){
  magnetPattern=pickOne([0,1,2,3].filter(i=>i!==magnetPattern));
  const side=randRow()<.5?-1:1,step=clamp(speed*mix(.10,.14,randRow()),3.4,7);
  const count=4+floor(randRow()*3);
  for(let i=0;i<count&&x<end;i++,x+=step){
   const lanes=magnetPattern===0?[0,side]:magnetPattern===1?[-1,0,1]:
    magnetPattern===2?[side*(i%3-1),side*((i+1)%3-1)]:i===0?[0]:i%3===2?[-1,0,1]:[-1,1];
   for(const k of lanes){
    const at=x+(magnetPattern===2?(k+1)*step*.28:0);
    if(at<=end)addBonus('magnet',at,k,.24+.29*sin(i*.8+k*1.25))
   }
  }
  x+=speed*mix(.12,.28,randRow())
 }
 nextBonus.magnet=x
}
function resetBonusRoad(){
 bonusRoad=[];coreTime=windTime=sprintTime=magnetWait=0;magnetPattern=-1;
 for(const key in nextBonus)delete nextBonus[key]
}
function bonusTime(kind){
 return kind==='guard'?shieldTime:kind==='magnet'?magnet:kind==='cool'?coreTime:
        kind==='wind'?windTime:windTime?sprintTime:boost
}
function bonusLane(x){
 const group=safeLine.find(g=>!g.cleared&&g.x>=x-5&&g.x<x+25);
 return group?group.route:to
}
function addBonus(kind,x,k,lift=0){
 const z=k*2.7;
 if(activityItems.some(e=>abs(e.x-x)<1.6&&abs(e.z-z)<1.5))return false;
 if(kind!=='magnet'&&rows.some(e=>!e.gone&&abs(e.x-x)<(e.pickup?1.1:5)&&
    (e.all||abs(e.z-z)<1.5)))return false;
 if(bonusRoad.some(e=>abs(e.x-x)<1.2&&abs(e.z-z)<1))return false;
 bonusRoad.push({kind,x,z,lift,type:'coin',born:clock});
 return true
}
function populateBonus(kind,speed){
 if(kind==='magnet')return magnetTrail(speed);
 const time=bonusTime(kind);

 const step={boost:3.4,wind:11,cool:13,guard:42}[kind];
 const end=min(lengthM-1,travel+min(70,speed*time));
 let x=nextBonus[kind]??travel+min(26,speed*(kind==='guard'?.78:.42));
 while(x<=end){
  const k=bonusLane(x);
  if(kind==='guard'){
   // Leave an open bypass and keep reward crates away from junctions and landings.
   if(diversions.some(r=>x>r.x-7&&x<r.x+r.len+7)||bends.some(b=>abs(x-b.x)<14)||
      rows.some(e=>!e.pickup&&abs(x-e.anchor)<10)||
      !addBonus(kind,x,k===0?(lane>0?1:-1):0)){x+=4;continue}
  }else addBonus(kind,x,k,kind==='boost'?-.13:0);
  x+=step
 }
 nextBonus[kind]=x
}
function updateBonusRoad(speed,dt=0){
 magnetWait=max(0,magnetWait-dt);
 if(flightActive()||droppingFlight||flightLift>.8){
  // A new trail must start ahead of the landing. A stale magnet cursor
  // would instantly award coins for the entire skipped section.
  bonusRoad.length=0;
  for(const k in nextBonus)delete nextBonus[k];
  return
 }
 if(!bonusRoad.length&&!shieldTime&&!coreTime&&!boost&&!magnet){
  if(Object.keys(nextBonus).length)resetBonusRoad();
  return
 }
 bonusRoad=bonusRoad.filter(e=>!e.gone&&e.x>=travel-1&&bonusTime(e.kind)>0);
 for(const kind of ['guard','cool','wind','magnet','boost']){
  if(!bonusTime(kind)){delete nextBonus[kind];continue}
  populateBonus(kind,speed)
 }
 const floorHeight=activeRide?.roof?tubeRoof:0;
 for(const e of bonusRoad){
  const d=e.x-travel;
  if(!bonusTime(e.kind))continue;
  if(e.kind==='magnet'||(magnet&&e.kind==='boost')){
   e.pull=smoothUnit(1-d/22);
   if(d<=.86)collect(e);
   continue
  }
  if(abs(d)>.94||abs(lane-e.z)>1.06||jumping||height-floorHeight>.8)continue;
  if(e.kind==='boost'){collect(e);continue}
  e.gone=true;
  if(e.kind==='guard'){
   shieldTime=0;shield=false;inv=max(inv,.68);points+=500;
   burst(1,30);sfx('break');say('护盾破箱 +500',.8)
  }else if(e.kind==='cool'){
   addLight(5);points+=80;applyClockRelief(.5,'小闹钟');burst(1,6);sfx('perfect')
  }else if(e.kind==='wind'){
   points+=150;burst(3,8);sfx('perfect')
  }
 }
}
// Temporary wind rewards are open-spanning side beacons, deliberately distinct
// from the full windway cage. Guard stars and pickup models remain shared.
const bonusWindKits=routeLiveries.map(m=>batch(()=>{
 for(const s of sides){
  box([0,.84,s*1.14],[.089,1.68,.089],m.coat);
  box([-.047,.85,s*1.14],[.005,1.55,.043],routeSignals.wind,15);
  for(const z of [.38,.96])under(M(tr(0,z,s*1.02),rx(s*.54)),()=>{
   box(O,[.1,.56,.12],m.brace,1);
   box([-.048,.028,0],[.004,.380,.054],routeSignals.wind,15)
  });
  box([0,.1,s*1.14],[.1,.14,.086],m.base);
  box([0,1.627,s*1.14],[.1,.078,.085],m.edge,1);
  box([-.047,1.59,s*1.14],[.005,.052,.055],routeSignals.cream,15)
 }
}));
function drawBonusRoad(shadow){
 for(const e of bonusRoad){
  if(e.gone||!bonusTime(e.kind)||e.x-travel>(shadow?10:75))continue;
  const m=e.pull||0,x=mix(e.x,travel,m);
  const p=M(onRoad(x,mix(e.z,lane,m)),tr(0,rideLift(x)+(activeRide?.roof?tubeRoof:0),0));
  if(e.kind==='guard'){
   draw(crateMesh,p);draw(guardMesh,M(p,tr(-.76,.62,0),ry(-P/2)));
  }else if(e.kind==='wind')draw(bonusWindKits[stage]||bonusWindKits[0],p);
  else{
   const core=e.kind==='cool';
   const size=core?.68:e.kind==='magnet'?smoothUnit((clock-e.born)/.16):1;
   if(!size)continue;
   draw(core?coolToken:starMesh,M(p,tr(0,mix(1+e.lift,.9+height,m),0),ry(-P/2+.34*sin(clock*4+e.x)),scale(size,size,size)))
  }
 }
}
