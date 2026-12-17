let graphicsLost=false,reviveSpent=0,cowLabPoolX=0;
let state='home',stage=0,height=0,pitchJump=0,jumping=0,life=1,shield=false,charge=0,coins=0,points=0,inv=0,to=0,rows=[],lengthM=0,until=0,tip='',best=[];
const magnetDuration=3;
let combo=0,longest=0,boost=0,magnet=0,shock=0,kick=0,tremor=0,rush=0,sideHit=1,damage=0,elapsed=0,totalCoins=0,safeLine=[];
let duck=0,crouching=0,drop=0,dropFrom=0,buffer=0,rebound=0,speedFx=0,zone=0,sector=0,perfect=0,notice='',newRecord=false,topSpeed=0;
let teaching=false,displayLife=-1;
const swipes=new Map();
let homeDrag=null,homeTilt=.13,homeManual=false;
const levels=['海岸小镇','青松山谷','跨海大桥','霓虹港湾','云上雪岭'];
const stageSeconds=255;
// v stays in dashboard m/s for scoring, damage and recovery.
const warmupSeconds=60,startPace=72,minutePace=105,finishPace=115;
function extraPace(seconds){
 return seconds<warmupSeconds
  ?mix(startPace,minutePace,smoothUnit(seconds/warmupSeconds))
  :mix(minutePace,finishPace,smoothUnit((seconds-warmupSeconds)/(stageSeconds-warmupSeconds)))
}
function roadSpeed(speed=v){
 return speed+extraPace(elapsed)/3.6*clamp(speed/threshold)
}
function roadPaceAt(x){
 const base=paceAt(x);
 const ahead=max(0,x-travel)*3.6/(base+extraPace(elapsed));
 return base+extraPace(elapsed+ahead)
}
const tracks=[
 {from:48,cap:76,offset:0},
 {from:55,cap:91,offset:1},
 {from:62,cap:105,offset:2},
 {from:68,cap:118,offset:3},
 {from:75,cap:134,offset:6}
].map(t=>{
 // Both smooth ramps average their endpoint values over their duration.
 const bonus=((startPace+minutePace)*warmupSeconds+(minutePace+finishPace)*(stageSeconds-warmupSeconds))/(2*stageSeconds);
 const mean=(t.cap-t.from)/Math.log((t.cap+bonus)/(t.from+bonus));
 return {...t,dist:Math.round(mean*(stageSeconds-1.5)/3.6/10)*10}
});
function paceAt(x){let t=tracks[stage];return mix(t.from,t.cap,clamp(x/t.dist))}
function areaAt(x){
 if(stage!==3)return tracks[stage].offset;
 const progress=x/tracks[stage].dist;
 return progress<.215?3:progress<.36?4:5
}
const tierKmh=10,threshold=30/3.6;
const speedKmh=speed=>Math.ceil(speed*3.6-1e-8);
function impactSpeed(speed){
 // The upper endpoint belongs to the lower band, so 60 drops to 50.
 if(speed<=threshold)return max(0,speed*.58);
 const lower=floor((speedKmh(speed)-1)/tierKmh)*tierKmh;
 return lower/3.6
}
function underPursuit(){return v<=threshold||impactFloor>0||recovery>0||closeChase>0}
const introEnd=.18;
let openingMove=null,openingAction=null;
let pedalPhase=0,runPhase=0;
function pulse(t,start,peak,end){
 return smoothUnit((t-start)/(peak-start))*(1-smoothUnit((t-peak)/(end-peak)))
}
function glance(){return state==='home'?0:pulse(elapsed,0,.51,1.08)}
function drive(){
 if(state==='home'||state==='fall')return 0;
 return max(pulse(elapsed,.56,1.1,2.42),smoothUnit(recovery/.6)*(1-shock/.46))
}
let impactFloor=0,chase=1,closeChase=0,recovery=0,cleanRun=0,maxClean=0;
const pickupRewards={...activityNames,guard:'护盾',magnet:'磁铁',boost:'冲刺',wind:'疾风带',cool:'能量芯'};
const objects={W:'wall',B:'crate',P:'pool',C:'cone',V:'car',J:'jump',D:'duck',L:'log',T:'tire',H:'tall',R:'rail',U:'truck',G:'gap',F:'flag',Q:'pipe',S:'stone',Y:'leaves',X:'bump'};
const meshes={...activityIcons,mystery:mysteryBox,cool:coolToken,wind:windPad,guard:guardMesh,coin:starMesh,bump:bumpMesh,wall:barrier,crate:crateMesh,cone:coneMesh,pool:poolMesh,car:carMesh,jump:hurdle,end:finish,boost:boostMesh,magnet:magnetMesh,duck:lowGate,log:logMesh,tire:tireMesh,tall:crest,rail:roller,truck:truckMesh,gap:crack,flag:overhead[0],pipe:overhead[1],stone:debris[0],leaves:debris[1]};
let nextTurn=firstTurn,nextRow,rowIndex,routeLane,mirror,lastAction,lastGap,nextPickupX;
const pickupKinds=['guard','shoes','flight','magnet','boost','cool','wind'];
const basicPickups=['guard','magnet','boost','wind','cool'];
let nextFlightX,nextRoofX,nextShoesX;
let lastRoadPickup='',roadPickupStreak=0;
// All sources share distance limits, including roof drops and mystery boxes.
function choosePickup(x,source,allowShoes=true){
 const progress=difficultyAt(x);
 const basic=source==='road'?[...basicPickups,'mystery'].filter(k=>roadPickupStreak<2||k!==lastRoadPickup):source==='roof'?['guard','magnet','boost','cool']:basicPickups;
 const canFly=x>=nextFlightX&&x<nextRoofX-820&&x<lengthM-900&&
  (source!=='box'||canOfferActivity('flight'));
 if(canFly&&randRow()<.12+.16*progress){
  nextFlightX=x+lengthM*mix(.27,.35,randRow());
  return 'flight'
 }
 if(allowShoes&&x>=nextShoesX&&randRow()<mix(.055,.16,progress)&&(source!=='box'||canOfferActivity('shoes'))){
  nextShoesX=x+lengthM*.065;
  return 'shoes'
 }
 return pickOne(basic)
}
const entropy=new Uint32Array(128);
let available=0;
function randRow(){
 if(expedition.active){
  expedition.runSeed=(Math.imul(expedition.runSeed,1664525)+1013904223)>>>0;
  return expedition.runSeed/4294967296
 }
 if(pilotLabSeed){
  let n=pilotLabSeed;n^=n<<13;n^=n>>>17;n^=n<<5;pilotLabSeed=n>>>0;
  return pilotLabSeed/4294967296
 }
 if(!available){
  if(!globalThis.crypto?.getRandomValues)return Math.random();
  crypto.getRandomValues(entropy);available=entropy.length
 }
 return entropy[--available]/4294967296
}
function pickOne(list){return list[floor(randRow()*list.length)]}
function placePickup(x,k,kind){
 put(x,k,kind);
 roadPickupStreak=kind===lastRoadPickup?roadPickupStreak+1:1;
 lastRoadPickup=kind;
 // This is an earliest allowed position, not a fixed spawn point.
 nextPickupX=x+mix(64,132,randRow())+12*difficultyAt(x)
}
function put(x,i,type,all=false,group=-1){
 let e={x,anchor:x,z:i*2.7*mirror,type,all,group,pickup:type==='coin'||type==='mystery'||Object.hasOwn(pickupRewards,type)};
 if(type==='coin')totalCoins++;
 e.baseZ=e.z;if(type==='car')e.motion=.23;if(type==='tire')e.motion=-.115;
 rows.push(e);return e
}
function generate(){
 movingIndex=movingBudget=0;
 resetRides();
 rows=[];safeLine=[];
 if(expedition.active)return planDispatch();
 nextRow=stage===0?113:122;rowIndex=totalCoins=routeLane=0;lastAction='';lastGap=5;
 mirror=randRow()<.5?-1:1;
 lengthM=tracks[stage].dist;
 nextShoesX=.1*lengthM;
 nextRoofX=lengthM*mix(.17,.23,randRow());
 nextFlightX=lengthM*mix(.25,.31,randRow());
 nextTurn=firstTurn;
 lastRoadPickup='';roadPickupStreak=0;
 // Keep the opening on the safe middle lane, but vary the trail and power-up anew.
 for(let d=10;d<=70;d+=5)put(d+mix(-1.6,1.6,randRow()),0,'coin');
 const opening=pickOne(basicPickups),at=mix(74,97,randRow());
 placePickup(at,pickOne([-1,0,1]),opening);
 extendCourse()
}
function starLine(x,track,speed,arc,low=false,compact=false){
 const half=arc?5:5,step=arc ? .052 : compact ? .048 : .068;
 for(let i=-half;i<=half;i++){
  const t=i*step,star=put(x+t*speed/3.6,track,'coin');
  star.air=arc;
  star.lift=arc?1.21*(1-(t/.305)**2):low?-.46:-.18
 }
}
function starFork(x,route,speed,pattern){
 // Keep the exit from the last obstacle rideable without jumping.
 for(const lane of [-1,0,1]){
  const arc=lane!==route&&(pattern===0||(lane-route+3)%3===pattern);
  starLine(x,lane,speed,arc,false,true)
 }
}
function placeStars(group,speed){
 const {x,spec,route,kind,all}=group;
 if(spec==='DDD'){
  for(const t of [-1,0,1]){
   const high=put(x+t*speed*.029,route*mirror,'coin');
   high.air=high.high=true;high.lift=3.02-.18*abs(t)
  }
 }
 if(spec.includes('H')){
  for(let t=-1;t<=1;t++){
   const star=put(x+t*speed/36,spec.indexOf('H')-1,'coin');
   star.air=star.high=true;star.lift=2.48-.22*abs(t)
  }
 }
 const obstacle=all?-1:spec.search(/[JPLGX]/);
 const arc=all?kind!=='duck':obstacle>=0;
 const track=obstacle>=0?obstacle-1:route*mirror;
 starLine(x,track,speed,arc,kind==='duck')
}
function extendCourse(){
 if(expedition.active)return extendDispatch();
 while(nextRow<travel+200&&nextRow<lengthM-39){
  const turnSpeed=roadPaceAt(nextTurn)/3.6;
  if(nextRow>nextTurn-turnSpeed*2.1&&nextTurn<lengthM-52){
   bends.push({x:nextTurn,dir:floor(nextTurn/leg)%2?-1:1});
   nextRow=nextTurn+max(21,turnSpeed*1.29);nextTurn+=leg;lastGap=3;continue
  }
  if(rowIndex>=nextRide&&offerRide())continue;
  let j=rowIndex++,x=nextRow,speed=roadPaceAt(x),hard=difficultyAt(x),tough=clamp(hard*.86+stage*.035);
  let first=['.W.0','J..1','JJJ1','C..2','DDD2','.B.0','PPP0'];
  let spec,route=routeLane;
  if(j===7){spec='.X.';route=routeLane===1?-1:1}
  else if(j<7&&stage===0){spec=first[j];route=+spec[3]-1;spec=spec.slice(0,3)}
  else{
   let action=randRow()<.33+.107*tough;
   if(lastAction&&lastGap<1.14&&randRow()<.76)action=false;
   if(action){
    let items=[['JJJ','DDD','PPP','FFF'],['LLL','GGG','JJJ','DDD'],['GGG','JJJ','FFF','DDD'],['QQQ','DDD','FFF','JJJ'],['LLL','GGG','PPP','FFF']][stage].filter(a=>a!==lastAction);
    spec=items[floor(randRow()*items.length)]
   }else{
    let choices=[-1,0,1].filter(k=>k!==routeLane&&(abs(k-routeLane)<2||lastGap>1.18));
    route=choices[floor(randRow()*choices.length)];
    let lanes=['.','.','.'];
    function hazard(){
     let list=['WCCBPPX','SSYBLXH','CWURTXB','VCVURTX','PXSYGHW'][stage];
     return list[floor(randRow()*list.length)]
    }
    lanes[routeLane+1]=hazard();
    if(randRow()<.36+.61*tough)lanes[1-route-routeLane]=hazard();
    spec=lanes.join('')
   }
  }
  if(j%9===8||form===1&&j%4===3){
   const wall=route===0?(j%2?1:-1):0;
   spec=['.','.','.'].map((_,i)=>i===wall+1?'H':'.').join('')
  }
  const twins=j>=6&&j%7===6;
  const regional=!twins&&j>=5&&j%5===0;
  if(twins){
   route=tough>.45&&j%3!==0?(routeLane===0?(j%2?1:-1):0):0;
   spec=['V','V','V'].map((c,i)=>i===route+1?'.':c).join('')
  }else if(regional){
   route=routeLane===0?(j%2?1:-1):0;
   spec=[-1,0,1].map(k=>k===routeLane?'W':k===route||tough<.36?'.':'B').join('')
  }
  let all=['JJJ','DDD','LLL','PPP','FFF','GGG','QQQ'].includes(spec),kind=all?objects[spec[0]]:'lane';
  if(kind==='flag'||kind==='pipe')kind='duck';
  let group={x,route:route*mirror,all,kind,spec,sign:mirror,j,twins,failed:false,scored:false};
  safeLine.push(group);
  const dynamic=all||twins||regional?null:trafficFor(spec,route,hard*stageSeconds);
  for(let i=0;i<3;i++)if(objects[spec[i]]){
   const e=put(x,i-1,objects[spec[i]],all,group);
   if(twins)setTraffic(e,'counter',(floor(j/7)+i)%3);
   else if(regional&&i===routeLane+1)setTraffic(e,'district');
   else if(dynamic&&dynamic.target===i-1){
    setTraffic(e,dynamic.kind,j%3);
    const symbols=spec.split('');symbols[i]=dynamic.kind==='drum'?'L':'W';
    group.spec=symbols.join('')
   }
  }
  const starStart=rows.length;
  placeStars(group,speed);
  let gap=mix(1.94,1.16,tough)*(.94+randRow()*.11);
  if(j%12===11)gap+=.16;
  if(all)gap=max(gap,1.1);if(spec.includes('H'))gap=max(gap,1.43);
  // Even a boosted rider gets a landing and steering window before the next row.
  const cruise=roadPaceAt(x+48)/3.6;
  lastGap=max(gap,all?1.52:twins||dynamic?mix(1.45,1.30,tough):mix(1.34,1.18,tough));
  nextRow+=max(19,lastGap*cruise);
  // Keep the approach populated without stealing the turn input window.
  const approach=nextTurn-turnSpeed*2.1;
  if(nextRow>approach&&approach-x>1.47*cruise)nextRow=approach;
  const latest=min(1.1,(nextRow-x)/cruise-.55);
  const pickupStart=max(x+.55*cruise,nextPickupX),pickupEnd=x+latest*cruise;
  if(pickupEnd>pickupStart&&pickupEnd<lengthM-12){
   // Draw from the legal part of the gap, not just the row after the random marker.
   const at=mix(pickupStart,pickupEnd,randRow());
   const exit=at+3.2*cruise;
   const allowShoes=exit<=approach&&lengthM-x>=6*cruise;
   const kind=choosePickup(at,'road',allowShoes);
   if(kind==='shoes'){
    nextRow=max(nextRow,exit);lastGap=(nextRow-x)/cruise
   }
   placePickup(at,route,kind);
  }else if(j%3===0&&nextRow<=approach&&nextRow<lengthM-39){
   const center=(x+nextRow)/2;
   // Leave room to land and change lanes before the next hazard.
   if(nextRow-x>=1.33*cruise)starFork(center,route,roadPaceAt(center),(floor(j/3)+stage)%3)
  }
  linkArcs(starStart);
  lastAction=all?spec:'';routeLane=route
 }
}
function course(shadow){
 if(state==='home'){preview(shadow);if(!shadow)homeCourier();return}
 if(!shadow){drawFire();drawCourier();drawTideGate()}
 landscape(shadow);drawBlenderAtlas(shadow);drawRides(shadow);drawBonusRoad(shadow);drawActivities(shadow);drawPursuer();showJunctions();if(!shadow)paintedRoute();
 if(lengthM-travel<100)draw(dynamicRoadArt('finish',finish),M(onRoad(lengthM),rz(Math.atan(incline(lengthM)))));
 for(let e of rows){
  let d=e.x-travel;if((e.pickup&&d<-.95)||e.gone||d< -8||d>(shadow?10:100))continue;
  if(e.all&&['duck','flag','pipe'].includes(e.type)&&d< -1.28)continue;
  let p=onRoad(e.x,e.z),mesh=meshes[e.type];
  if(e.dynamic){drawTraffic(e,p,shadow);continue}
  if(e.type==='car'){mesh=trafficSkins.mesh(0,stage);p=M(p,rz(Math.atan(incline(e.x))),scale(.91,.63,1));}
  if(e.type==='truck')mesh=trafficSkins.mesh(3,stage);
  if(e.type==='crate')p=M(p,rz(Math.atan(incline(e.x))),scale(1,.65,1));
  if(e.group.neck)mesh=roadClosure;
  if(e.type==='wind'){draw(mesh,M(p,rz(Math.atan(incline(e.x)))));continue}
  if(e.pickup&&e.type!=='coin'&&e.type!=='magnet'){
   const y=1.16+(e.lift||0)+.08*sin(clock*3+e.x);
   draw(mesh,M(p,tr(0,y,0),ry(-P/2+.16*sin(clock*3+e.x)),rx(-.17)));
   continue
  }
  if(e.challenge&&e.type==='wall')mesh=challengeDoorsByStage[stage][+(e.challenge.owner===4)];
  if(e.challenge?.owner===1&&e.type==='tall')mesh=challengeJumpWall[stage];
  if(e.pickup){

   if(e.ride?.kind==='tube'&&!e.ride.decided&&!e.magnetRange){
    const roofStar=1+surface(e.ride,e.x-e.ride.x)+tubeRoof-.12;
    draw(mesh,M(p,tr(0,roofStar,0),ry(-P/2+.34*sin(clock*4+e.x))))
   }
   let m=e.pull||0;
   if(m)p=onRoad(e.x-d*m,mix(e.z,lane,m));
   if(e.magnetRange){
    const lift=e.ride?.roof?surface(e.ride,e.x-e.ride.x)+tubeRoof-.12:e.lift||0;
    p=M(p,tr(0,mix(1+lift,.9+rideLift(travel)+height,m),0))
   }else if(e.air)p=M(p,tr(0,1+e.lift,0),scale(.78,.78,.78));
   else{
    const lift=e.ride?.roof?surface(e.ride,e.x-e.ride.x)+tubeRoof-.12:e.lift||0;
    p=M(p,tr(0,1+lift+.045*sin(4*clock),0))
   }
   draw(mesh,M(p,ry(-P/2+.34*sin(clock*4+e.x))));
  }else if(e.toss!=null){
   let t=clock-e.toss;
   if(t<.67)draw(mesh,M(p,tr(5*t,5*t-7*t*t,e.sign*5*t),rx(t*11*e.sign),rz(-7*t)))
  }else if(e.type==='tire')draw(mesh,M(p,tr(0,.8,0),rz((travel-e.anchor)*.115/.8)));
  else if(['duck','flag','pipe'].includes(e.type)){if(e.z===0)draw(mesh,p)}
  else if(d> -2.6||e.type==='pool'||e.type==='jump'||e.type==='log')draw(mesh,p)
 }
 if(!shadow)effects()
}
function say(s,t=1){tip=s;until=clock+t}
let slowUntil=0;
function showSlowdown(text,duration){
 label('#slowdown',text);slowUntil=clock+duration
}
function clearEffects(){
 openingMove=openingAction=null;resetTide();frameCost=frameCount=0;chaseView=null;slowUntil=0;
 crashName='';
 resetBonusRoad();resetActivities();
 closeChase=0;
 roofFall=0;
 homeDrag=null;homeManual=false;homeTilt=.13;
 stopTake();
 boost=magnet=shock=kick=tremor=rush=damage=combo=longest=elapsed=duck=drop=buffer=crouching=perfect=speedFx=rebound=zone=sector=topSpeed=flightLift=0;
 jumpPower=jumpTimeScale=1;
 resetAbilities();pilotReset();bits=[];shield=newRecord=false;warmStart=0;swipes.clear();notice=tip='';until=0;
 $('#duel').hidden=$('#rival').hidden=$('#guide').hidden=$('#tideGauge').hidden=true;$('#hit').getAnimations?.().forEach(x=>x.cancel());applyVolume()
}
function start(){
 if(graphicsLost)return;
 reviveSpent=0;
 clearEffects();prepareDispatch();$('#pause').disabled=false;document.body.className='';$('#menu').hidden=$('#overlay').hidden=true;$('#hud').hidden=$('#meters').hidden=false;
  const cowLesson=pilotLabMode&&pilotLabBridge===3&&stage===0&&pilotId==='cow';
  pilotLabSeed=cowLesson?0x7b291a36:pilotLabMode&&pilotLabBridge&&stage===2?0x52d6316f:0;pilotLabBegin=pilotLabEnd=cowLabPoolX=0;pilotBookLoadout();
 state='play';life=1;coins=points=charge=to=travel=lane=pathAngle=clock=jumping=inv=height=pitchJump=lean=steer=frontTurn=0;v=pedalPhase=runPhase=0;chase=1;impactFloor=recovery=cleanRun=maxClean=0;generate();prev=0;
 zone=sector=tracks[stage].offset;day=zones[zone][1];
  if(cowLesson){
   let g;
   for(let x=25;x<4600&&!g;x+=26){
    travel=x;elapsed=255*x/lengthM;extendCourse();
    g=safeLine.find(h=>h.kind==='pool'&&h.all&&h.x>115&&!inGallery(h.x,44)&&!diversions.some(d=>h.x+18>=d.x&&h.x-60<d.x+d.len)&&!bends.some(b=>abs(b.x-h.x)<65))
   }
   if(!g){g={x:147,route:0,kind:'pool',spec:'PPP',all:true,sign:mirror,j:0};for(const k of [-1,0,1])put(g.x,k,'pool',true,g)}
   const station=max(75,g.x-34);travel=station;elapsed=clock=255*station/lengthM;v=paceAt(station)/3.6;
   rows=rows.filter(e=>e.group===g);safeLine=[g];diversions=[];bends=[];nextRow=nextTurn=Infinity;
   pathAngle=travel/radius;frontTurn=travel/R;pilotLabBegin=station;pilotLabEnd=g.x+26;cowLabPoolX=g.x;chase=0;
   say('海岸掠地练习 · 等技能区提示再按',2.0)
  }else if(pilotLabSeed){
   const station=pilotLabBridge===2?10430:380,stop=pilotLabBridge===2?10980:780;
  // Generate before entering the checkpoint; both loadouts get exactly the same obstacle sequence.
  for(travel=30;travel<380;travel+=30){elapsed=255*travel/lengthM;extendCourse()}
  for(travel=400;travel<stop+30;travel+=30){elapsed=255*travel/lengthM;extendCourse()}
  travel=station;elapsed=clock=255*station/lengthM;v=paceAt(station)/3.6;
  pathAngle=travel/radius;frontTurn=travel/R;pilotLabBegin=station;pilotLabEnd=stop;
  rows=rows.filter(e=>e.anchor>=station-11);safeLine=safeLine.filter(e=>e.x>=station);
  bends=bends.filter(e=>e.x>=station);diversions=diversions.filter(e=>e.x+e.len>=station-12);chase=0;
  say('本地大桥练习 · '+station+'→'+stop+' 米 · 固定样本',2.1)
 }
 teaching=expedition.active||(!pilotLabMode&&!pref('Swipe3',''));
 hud();sfx('start')
}
function menu(){
 if(graphicsLost)return;
 if(expedition.mode==='lesson')expedition.mode='tour';
 expedition.active=expedition.lesson=false;
 rows=[];safeLine=[];resetRides();jumping=inv=0;
 reviveSpent=0; pilotLabSeed=pilotLabBegin=pilotLabEnd=pilotLabBridge=cowLabPoolX=0;
 clearEffects();state='home';zone=areaAt(0);day=zones[zone][1];tColor=lighting[day].slice();document.body.className='home';$('#menu').hidden=false;$('#overlay').hidden=$('#hud').hidden=$('#meters').hidden=true;
 $('#msg').textContent='';lane=1.32;lean=height=pitchJump=steer=0;travel=frontTurn=pathAngle=clock=0;v=5;
 refreshMenu()
}
function panel(mode){
 if(mode==='pause'&&state!=='play'||mode==='win'&&state!=='play')return;
 if(mode==='pause'){titanFinger=null;stopTake();openingMove=openingAction=null}
 else if(pilotId==='titan')titanCancel();
 if(mode==='win')reviveSpent=0;
 closeWheel();$('#deck').hidden=true;state=mode;forcePaint=true;swipes.clear();buffer=0;
 $('#overlay').hidden=false;$('#msg').textContent='';$('#guide').hidden=$('#tideGauge').hidden=true;
 applyVolume();results(mode)
}
function resume(){if(graphicsLost||!['pause','fail'].includes(state))return;state='play';warmStart=.53;$('#overlay').hidden=true;prev=0;applyVolume();sfx('resume')}
function revive(){
 if(graphicsLost||state!=='fail'||journey.wallet<reviveCost)return;
 journey.wallet-=reviveCost;reviveSpent+=reviveCost;persist();pilotReset(true);
 stopTake();life=1;clock=elapsed;inv=3;crashName='';slowUntil=0;chaseView=null;
 v=min(50,paceAt(travel))/3.6;
 shock=kick=tremor=damage=lag=chase=closeChase=impactFloor=recovery=0;
 roofFall=height=jumping=pitchJump=drop=crouching=duck=glide=jumpBase=rebound=0;
 if(activeRide?.roof)height=tubeRoof;
 second=airReady=queuedGlide=false;jumpPower=jumpTimeScale=1;
 notice='';$('#pause').disabled=false;
 resume();say('复活成功 · 保护 3 秒',1.6);hud()
}
function beginGlide(){
 glide=2;
 if(!roofFall&&jumping>jumpDuration()*.5){jumping=jumpDuration()*.5}
}
let quickJump=false,jumpPower=1,jumpTimeScale=1;
const shoeJumpPower=2.6,shoeAirtime=1.55,freeFlightHeight=48;
function captureJumpBoost(){
 const boosted=shoesActive();
 jumpPower=boosted?shoeJumpPower:1;
 jumpTimeScale=boosted?shoeAirtime:1;
 return boosted
}
const firstJumpDuration=(air,quick)=>air?.69:quick?.51:.61;
const firstJumpProgress=(q,quick)=>quick?q+.13*sin(q*T):q;
const firstJumpHeight=(q,air,power)=>(air?5.85:4.84)*power*q*(1-q);
function jumpDuration(){return (second?.86:firstJumpDuration(airy,quickJump))*jumpTimeScale}
function startQuickDrop(){
 buffer=0;
 if(drop)return;
 pilotCancelDrop();glide=0;airReady=false;drop=.001;dropFrom=height;sfx('drop')
}
const quickDropDuration=.109;
function advanceQuickDrop(dt){
 drop+=dt;height=dropFrom*max(0,1-(drop/quickDropDuration)**1.45);
 pitchJump=mix(pitchJump,-.115,1-exp(-33*dt))
}
function updateDuck(dt){
 const down=crouching||drop;
 duck=mix(duck,down?1:0,1-exp(-dt*(down?31:24)))
}
function launch(silent=false){
 pilotBeforeJump(silent);captureJumpBoost();
 quickJump=form===4;airy=airReady=form===1;second=false;jumpBase=0;jumping=.001;drop=crouching=buffer=rebound=0;
 if(!silent)sfx('jump')
}
function input(dir){
 if(state!=='play')return;
 if(elapsed<introEnd){
  if(abs(dir)===1)openingMove=dir;else openingAction=dir;
  return
 }
 titanInput(dir);
 if(roofFall&&(dir===0||dir===2)){
  if(dir===2)startQuickDrop();
  else if(!drop&&fallJumpRoof&&fallJumpCount<(form===1?2:1)){
   const doubleJump=fallJumpCount>0;
   fallJumpCount++;
   fallOrigin=height;
   captureJumpBoost();
   fallLaunch=(doubleJump?10.2:(form===1?8.6:7.9))*Math.sqrt(jumpPower);
   roofFall=.001;
   second=doubleJump;
   sfx(doubleJump?'double':'jump');
   if(doubleJump)burst(5,12,height)
  }
  return
 }
 if(droppingFlight)return;
 if(flightActive()){
  if(abs(dir)===1)steerFlight(dir);
  return
 }
 if(rideInput(dir))return;
 if(dir===0){
  if(!jumping)launch();
  else if(airReady&&form===1&&!drop){
   if(shoesActive()){jumpPower=shoeJumpPower;jumpTimeScale=shoeAirtime}
   jumpBase=height;second=true;airReady=false;jumping=.001;sfx('double');burst(5,12,height)
  }
  else if(drop||jumpDuration()-jumping<=.14)buffer=.15
 }else if(dir===2){
  waveInput();buffer=0;
  if(jumping)startQuickDrop()
  else if(!jumping){if(!crouching)sfx('duck');crouching=.64}
 }else{
  let g=atCorner();if(g&&!g.accepted&&dir===g.dir){g.accepted=true;sfx('resume');return}
  let old=to;to=clamp(to+dir,-1,1);if(old!==to){tide.lastMove=elapsed;tide.from=old;pilotMoved();sfx('move',dir)}
  else hitBoundary(dir*4.1)
 }
}
function action(dt){
 buffer=max(0,buffer-dt);rebound=max(0,rebound-7*dt);crouching=max(0,crouching-dt);
 if(queuedGlide&&glideUnavailable()){queuedGlide=false;cds[1]=0}
 if(queuedGlide&&!crouching&&!drop){
  queuedGlide=false;
  if(!jumping&&!isFlying()&&!roofFall)launch(true);
  beginGlide()
 }
 if(roofFall){
  if(drop)advanceQuickDrop(dt);
  else{
   height=max(0,fallOrigin+fallLaunch*roofFall-13*roofFall*roofFall);
   pitchJump=clamp((fallLaunch-26*roofFall)*.019,-.16,.12);
   roofFall+=dt*(glide>0?.35:1)/jumpTimeScale
  }
  if(!height){
   if(drop)crouching=.62;
   roofFall=jumping=pitchJump=glide=drop=0;fallJumpRoof=null;
   second=false;jumpPower=jumpTimeScale=1;rebound=.55;sfx('land')
  }
  updateDuck(dt);
  return
 }
 if(jumping){
  let duration=jumpDuration();
  jumping=glide?min(duration*.5,jumping+dt):jumping+dt*pilotJumpFactor(dt);
  let q=min(1,jumping/duration);
  if(drop)advanceQuickDrop(dt);
  else{
   // Keep a broad clearance window while speeding up takeoff and landing.
   if(!second)q=firstJumpProgress(q,quickJump);
   const roofBase=activeRide?.roof?tubeRoof:0;
   let arc=second?jumpBase*(1-q)+roofBase*q+10.8*jumpPower*q*(1-q):roofBase+firstJumpHeight(q,airy,jumpPower);
   let floating=glide&&q>=.5;
   height=floating?mix(height,arc+.045*sin(clock*7),1-exp(-dt*14)):arc;
   pitchJump=mix(pitchJump,(second?.32:.16)*sin(q*T),1-exp(-dt*33))
  }
  if(drop?drop>=quickDropDuration:q>=1){
   if(drop)crouching=.62;
   pilotLanded();glide=jumpBase=jumping=drop=0;height=activeRide?.roof?tubeRoof:0;second=airReady=false;jumpPower=jumpTimeScale=1;rebound=pilotRebound(airy?.44:1);sfx('land');burst(3,4,.09);
   if(buffer>0)launch()
  }
 }else pitchJump=mix(pitchJump,-.026*rebound,1-exp(-28*dt));
 updateDuck(dt);
}
function collect(e){
 if(e.gone)return;
 e.gone=true;
 if(e.type==='mystery'){
  const type=nextMysteryReward();
  collect({type});
  burst(4,10);
  say('神秘箱 · '+tip,1.4);
  return
 }
 if(activityNames[e.type])return takeActivity(e.type);
 if(e.type==='coin'){
  coins++;combo++;tideFish(1);addLight(6);if(form===0&&!pilotInfo()&&combo>1)points+=12;if(glory)points+=160;longest=max(longest,combo);points+=(50+min(10,combo-1)*5)*(boost>0?2:1);
  sfx('coin',combo);if(combo%20===0){sfx('combo');points+=250;say(combo+' 连击 +250',.66)}
  burst(3,4);
 }else{
  if(e.type==='cool'){
   coreTime=3;addLight(20);applyClockRelief(5,'大闹钟');burst(1,12);sfx('perfect');return
  }
  if(e.type==='wind'){if(!windTime)sprintTime=boost;windTime=3;boost=max(3,boost);say('疾风带 · 3 秒',.7);burst(3,10);sfx('boost');return}
  if(e.type==='guard'){raiseShield();return}
  if(e.type==='magnet'){startMagnet();say('磁铁 · '+magnetDuration+' 秒');burst(5,14)}
  if(e.type==='boost'){sprintTime=boost=3;say('冲刺 · 双倍分 3 秒');burst(4,16)}
  sfx(e.type)
 }
}
function nextMysteryReward(){
 return choosePickup(travel,'box')
}
function hitBoundary(z){
 if(!inv&&!glory)collide({type:'edge',group:{},z})
}
let crashName='',impactStart=0,impactTint='',impactSize=1,impactCenter=[.5,.64];
const fatalObjects={truck:'土方车',tall:'紫色高墙',duck:'蓝门',pipe:'低矮管道',flag:'横幅'};
// Several moving objects reuse the blue gate's hitbox but have different risks.
function lethalObstacle(e){
 if(e.type==='wall'&&(e.group?.neck||e.challenge))return e.group?.neck?'封路墙':'挑战闸门';
 if(e.type==='car')return e.vehicle===2?vehicleNames[2]:'';
 if(e.dynamic==='district')return stage===2||stage===3?districtNames[stage]:'';
 if(e.dynamic==='blade')return trafficLabels.blade;
 if(e.dynamic==='shutter')return trafficLabels.shutter;
 if(e.dynamic==='drone')return '';
 return fatalObjects[e.type]||''
}
function collide(e){
 pilotCollision();
 e.group.hit=e.group.failed=true;combo=0;sideHit=lane>=e.z?1:-1;
 if(e.type==='cone'||e.type==='crate'){e.toss=clock;e.sign=-sideHit}
 else if(e.type!=='pool')e.gone=true;
 if(e.type==='pool')burst(2,23,.19);
 if(e.all)for(let other of rows)if(e.group===other.group&&!other.pickup&&other.type!=='pool')other.gone=true;
 if(e.type==='crate')burst(0,12,.88)
 const danger=lethalObstacle(e),lethal=expedition.active?'':danger,saved=shield;
 if(!saved)tide.bumps++;
 if(!saved){tideLoss();windTime=sprintTime=0}
 impactStart=clock;impactSize=saved?.78:lethal?1.3:1;
 shock=.46*impactSize;tremor=impactSize;
 impactTint=saved?'#39edff':lethal?'#ff3821':e.type==='pool'?'#35baff':'#ff8b19';
 burst(saved?1:e.type==='pool'?2:lethal?6:0,lethal?36:20,.74+height+flightLift);
 if(saved){
  if(e.challenge?.owner===0&&form===0){e.challenge.triggered=true;points+=180;boost=max(boost,2)}
  inv=.68;shieldTime=0;shield=false;say('护盾碎裂 · 免伤');burst(1,36);
  sfx('break')
 }else if(lethal){
  v=impactFloor=0;life=0;recovery=closeChase=0;
  boost=0;chase=1;cleanRun=0;
  crashName=lethal;
  say('致命碰撞 · '+lethal,1.2);
  sfx('smashHit',e.type)
 }else{
  v=impactSpeed(v);
  impactFloor=v;life=1;
  recovery=(v<=threshold?1.15:.85)*(form===3?.7:1);
  closeChase=recovery+1.35;
  boost=0;chase=1;cleanRun=0;
  if(danger&&expedition.active){
   v=min(v,threshold);impactFloor=v;inv=max(inv,.9);showSlowdown('紧急刹车 · 继续骑',1.1)
  }else showSlowdown('碰撞减速',.85);
  sfx('crash',e.type)
 }
 if(!quietMotion&&!muted&&navigator.vibrate)try{navigator.vibrate(saved?[45,25,35]:lethal?[110,30,80]:[55,25,45])}catch{}
 const tint=impactTint;
 const hitOverlay=$('#hit');
 hitOverlay.getAnimations?.().forEach(animation=>animation.cancel());
 hitOverlay.animate([
  {boxShadow:'inset 0 0 21vmin 6vmin '+tint,background:tint+'44'},
  {boxShadow:'inset 0 0 15vmin 2vmin '+tint,background:tint+'1a',offset:.18},
  {boxShadow:'inset 0 0 12px transparent',background:'transparent'}
 ],{duration:480,easing:'ease-out'});
 if(!life){label('#km',0);state='fall';$('#pause').disabled=true}
}
function tick(dt){
 if(state==='home'){clock+=dt;travel+=5*dt;pathAngle=travel/(radius-lane);frontTurn=travel/R;if(!homeManual)angle=.77+.105*sin(clock*.63);return}
 if(state==='fall'){
  clock+=dt;shock=max(0,shock-dt);tremor=shock/.46;kick=quietMotion?0:sideHit*tremor*.43*sin(25*shock);
  v*=exp(-10*dt);travel+=dt*roadSpeed();pathAngle=travel/radius;frontTurn=travel/R;
  if(clock-elapsed>.42)panel('fail');return
 }
 if(state!=='play')return;
 if(teaching&&!expedition.active&&elapsed<8&&elapsed+dt>=8)save('Swipe3',1);
 elapsed+=dt;clock=elapsed;tideTick();
 if(elapsed>=introEnd&&(openingMove!==null||openingAction!==null)){
  if(openingMove!==null)input(openingMove);
  if(openingAction!==null)input(openingAction);
  openingMove=openingAction=null
 }
 updateAbilities(dt);inv=max(0,inv-dt);shock=max(0,shock-dt);damage=max(0,damage-dt);
 const cruising=flightActive();
 const magnetExpired=magnet>0&&magnet<=dt+1e-9;
 if((boost>0&&boost<=dt)||magnetExpired)sfx('expire');
 if(magnetExpired)for(const e of rows){
  if(e.magnetRange){e.magnetRange=0;e.pull=0}
 }
 sprintTime=max(0,min(boost,sprintTime)-dt);coreTime=max(0,coreTime-dt);windTime=max(0,min(boost,windTime)-dt);
 boost=max(0,boost-dt);magnet=magnetExpired?0:max(0,magnet-dt);
 tremor=shock/.46;kick=quietMotion?0:sideHit*tremor*.43*sin(25*shock);
 if(bits.length){let n=0;for(const b of bits)if(clock-b.t<.57)bits[n++]=b;bits.length=n}
 let baseSpeed=paceAt(travel)/3.6;
 rush=mix(rush,boost?1:glory?.83:lightRush?.48:0,1-exp(-dt*5));
 const grade=incline(travel);
 const terrainFactor=1-clamp(grade,-.38,.38)*(grade>0?(form===3?0:.32):.45);
 let wanted=baseSpeed*terrainFactor*(1+.22*rush)*(1-.12*lag);
 if(recovery>0){
  // Surface hazards can still push the rider below 30.
  if(v<threshold)v=mix(v,threshold,min(1,dt/recovery));
  recovery=max(0,recovery-dt)
 }else{
  const acceleration=v<threshold?threshold/2.3:chase>0?6.8:4.6;
  v=min(wanted,v+dt*acceleration)
 }
 closeChase=max(0,closeChase-dt);
 if(v>impactFloor||(!recovery&&!closeChase))impactFloor=0;
 chase=underPursuit()?1:max(0,chase-dt/1.65);
 const openMotion=roadSpeed(),motion=titanMotion(openMotion,dt);
 const cadence=motion/(R*ratio);
 pedalPhase+=dt*min(14,cadence+drive()*3.5);
 runPhase+=dt*(11+min(10,v*1.23));
 topSpeed=max(topSpeed,v*3.6);
 speedFx=mix(speedFx,.69*smoothUnit(motion/34)+.31*clamp((motion*3.6-135)/120),1-exp(-dt*6));
 let delta=to*2.7-lane,agility=(form===4?2.15:glory?1.45:form===1&&jumping?1.24:form===2?1.16:1)*pilotHandling(),limit=dt*(22+8*speedFx)*agility;
 lane+=clamp(delta*(1-exp(-(26+8*speedFx)*agility*dt)),-limit,limit);
 lean=mix(lean,clamp(delta*.23+(heading(travel+6)-heading(travel-3))*1.25,-.36,.36)*pilotLean(),1-exp(-19*dt));steer=lean*.48+.011;
 action(dt);
 travel+=dt*motion;dispatchTick();updateFlightHeight(dt);frontTurn=travel/R;pathAngle=travel/radius;
 if(pilotLabEnd&&travel>=pilotLabEnd){travel=pilotLabEnd;hud();panel('win');return}
 if(travel>=lengthM){travel=lengthM;tideBank();hud();panel('win');return}
 let nowSector=areaAt(travel);
 if(sector!==nowSector){
  sector=nowSector;zone=areaAt(travel);day=zones[zone][1];
  points+=300;say(zones[zone][0]+'　+300',1.05);sfx('sector')
 }
 extendCourse();
 if(rows.length&&rows[0].x<travel-11){rows=rows.filter(e=>e.anchor>=travel-11);safeLine=safeLine.filter(e=>e.x>=travel-11)}
 notice=cueClass='';while(bends.length&&travel>=bends[0].x+38)bends.shift();cornerTick();rideTick();updateChaseView(dt);
 if(!life)return;
 for(let group of safeLine){
  if(group.cleared)continue;
  let diff=group.x-travel;
  if(group.challenge)continue;
  titanObserve(group,openMotion);
  if(!group.all&&!group.scored&&abs(diff)<.48&&elapsed-tide.lastMove<.24&&abs(lane-2.7*group.route)<.88&&!cruising&&!droppingFlight&&!glory&&!phase&&!inv&&!activeRide&&!jumping&&group.spec?.[1+tide.from*group.sign]&&group.spec[1+tide.from*group.sign]!=='.')group.tideCut=true;
  if(diff< -2.4&&!group.scored&&!rows.some(e=>e.group===group&&!e.gone&&!e.pickup&&e.x+2.47>=travel)){
   group.scored=true;
   if(!group.failed&&!inv){
    if(glory&&abs(lane-2.7*group.route)<1.03){points+=150;burst(3,6,.3)}
    maxClean=max(maxClean,++cleanRun);points+=glory?175:25;addLight(5);
    if(group.tideCut){tide.cuts++;tideFish(5);points+=100;tideSignal('贴浪 +100',[698,932]);burst(5,7)}
    if(group.clean){tideFish(5);points+=75;perfect++;addLight(9);sfx('perfect');if(clock>until)say('完美通过 +100',.48)}
   }
  }
  if(group.all&&!cruising&&!droppingFlight&&!glory&&!phase&&!inv&&abs(diff)<.48&&(group.kind==='duck'?(duck>.91&&!jumping||group.spec==='DDD'&&(second||jumpPower>1)&&height+flightLift>=clearance.duck):cowObstacleHeight({type:'perfect'})+flightLift>1.04))group.clean=true;
  if(cruising||droppingFlight)continue;
  if(group.spec==='DDD'&&(form===1||shoesActive())&&diff>0&&diff/motion<1.55&&diff/motion>.62&&!notice){
   notice=(second||jumpPower>1)?'飞越蓝门':jumping?'↑ 再跳一次':shoesActive()?'↑ 弹跳鞋高跳':'↑ 二段跳或 ↓ 俯身';cueClass='laneCue'
  }
  if(!teaching&&!assist&&!group.all&&group.spec[1+to*group.sign]!=='H'){
   if(form===4&&!group.alert&&diff>0&&diff/motion<1.12&&(group.all||group.spec[1+to*group.sign]!=='.')){
    group.alert=true;sfx(group.kind==='duck'?'warnLow':'warnUp')
   }
   continue
  }
  if(diff>0&&diff/motion<1.72&&!notice&&group.spec[1+to*group.sign]==='H'){
   notice=form===1?(second?'二段跳':jumping?'↑ 再跳一次':diff/motion<.66?'↑ 起跳 · 再上滑':'高墙 · 二段跳或换道'):'紫色高墙 · 换道';cueClass='laneCue';
   if(!group.alert&&diff/motion<.83){sfx('warnUp');group.alert=true}
  }
  if(!teaching&&!assist&&!group.all)continue;
  if(!group.all&&diff>0&&diff/motion<1.23+(form===4?.24:0)&&motion>19&&!notice&&group.spec[1+to*group.sign]!=='.'){
   let dist=group.route-to;
   notice=dist<0?(dist===-2?'← 左移两道':'← 向左换道'):(dist===2?'右移两道 →':'向右换道 →');cueClass='laneCue'
  }
  if(!group.all||diff< -1.4)continue;
  let eta=diff/max(motion,roadSpeed(baseSpeed)*.83),low=group.kind==='duck',ok=low?(duck>.65&&!jumping):height>.42;
  if(!notice&&eta<(teaching?1.38+speedFx*.22:1.04)+(form===4?.23:0)&&eta>.025&&!ok){
   let when=low?.49:.39;
   if(!group.alert&&eta<when+.15){group.alert=true;sfx(low?'warnLow':'warnUp')}
   notice=eta<when?(low?'↓ 现在俯身':'↑ 现在跳'):(low?({F:'横幅',Q:'管道',D:'蓝门'}[group.spec[0]]+' · 准备俯身'):({gap:'裂缝',pool:'积水',jump:'黄栏',log:'木桩'}[group.kind]+' · 准备跳跃'));
   cueClass=(eta<when?'now':'early')+(low?' low':'')
  }
 }
 for(let e of rows){
  if(e.gone||e.type==='end'||e.toss!=null)continue;
  if(e.type==='rail'||e.type==='tire'){
    let origin=e.baseZ,goal=2.7*e.group.route;
    e.z=origin+Math.sign(goal-origin)*min(1.46,abs(goal-origin)*.54)*smoothUnit(((e.anchor-travel)/motion-.25)/1.18)
  }
  if(e.drift)e.z=mix(e.baseZ,e.fromZ,smoothUnit(((e.x-travel)/max(motion,8)-.36)/1.52));
  if(e.dynamic&&!cruising&&!droppingFlight)pilotTraffic(e);
  if(e.motion){
   const approach=travel-e.anchor;
   const span=min(16,roadPaceAt(e.anchor)/3.6*.84);
   e.x=e.anchor+e.motion*(e.dynamic?span*Math.tanh(approach/span):approach)
  }
  if(e.open)continue;
  let d=e.x-travel,across=abs(lane-e.z);
  if(d< -3||d>97)continue;
  if(e.pickup){
   if(droppingFlight||flightActive()||flightLift>.8)continue;
   // Check attraction before lane, jump and route checks.
   if(e.type==='coin'&&(e.magnetRange||magnet&&d>=-.94&&d<=22)){
    e.magnetRange??=22;
    e.pull=smoothUnit(1-d/e.magnetRange);
    if(d<=.86){
     if(e.ride)collectRide(e,d,across);
     if(!e.gone)collect(e)
    }
    continue
   }
   if(e.ride){collectRide(e,d,across);continue}
   if((activityNames[e.type]||e.type==='wind'||e.type==='mystery')&&(jumping||rideLift(travel)+height>.8))continue;
   let reach=glory?16:form===2?7:0;
   if(e.type==='coin'){
    if(e.air){
     if(e.high&&!second&&jumpPower<=1)continue;
     if(abs(d)<.94&&across<1&&jumping&&height>.14&&abs(height-e.lift)<(e.high?1.08:reach?.95:.72))collect(e);
     continue
    }
    if(jumping){e.range=e.pull=0;continue}
    if(reach&&d>=0&&d<reach&&across<(glory?6:3.1))e.range=max(e.range||0,reach);
   }
   if(e.range)e.pull=clamp(1-d/e.range,.001,1);
   if(abs(d)<.94&&(across<1||e.pull))collect(e);
   continue
  }
  let limit=e.type==='car'?[1.6,1.87,2.46][e.vehicle||0]:e.type==='truck'?2.21:e.type==='crate'?1.13:e.type==='pool'?1.08:.79;
  if(d< -limit&&e.vaultCandidate&&!e.group.hit&&!e.phased&&!e.vaulted){
   if(e.challenge)e.challenge.vaulted=true;
   e.vaulted=true;points+=180;cds[1]=max(0,cds[1]-3);say('飞越高墙 · +180 分',.85);sfx('perfect')
  }
  if(flightActive()||e.group.hit||abs(d)>limit||across>(e.all?1.4:e.type==='crate'?1.06:e.type==='car'?1.21:1.27)||inv)continue;
  const contactHeight=cowObstacleHeight(e),vertical=movingObstacleRange(e,lane-e.z);
  if(vertical){
   const feet=contactHeight+flightLift+rideLift(travel)+elevation(travel)-elevation(e.x);
   const head=feet+1.96-.59*duck;
   if(head<=vertical[0]||feet>=vertical[1])continue
  }else{
   if(['duck','flag','pipe'].includes(e.type)&&duck>.78&&!jumping)continue;
   if(contactHeight+flightLift>=roadClearance(e,d)){
    if(e.type==='tall'&&second&&abs(d)<.4)e.vaultCandidate=true;
    continue
   }
  }
  if(phaseThrough(e))continue;
  if(['stone','leaves','bump'].includes(e.type)){
   if(!glory&&contactHeight<.18){
    if(form===3&&e.challenge?.owner===3)e.challenge.gravel=(e.challenge.gravel||0)+1;
    combo=cleanRun=0;e.group.failed=true;
    const slow={loss:form===3?1:2.6,lag:.55};v=max(v*.42,v-slow.loss);if(v<=threshold){chase=1;recovery=max(recovery,1)}
    lag=slow.lag;burst(0,8,.1);sfx('skid');showSlowdown('路面减速',.6)
   }
   e.gone=true;continue
  }
  if(tryPower(e))continue;
  collide(e);if(!life)return
 }
 sprintTime=min(sprintTime,boost);windTime=min(windTime,boost);updateActivities(dt,openMotion);updateBonusRoad(openMotion,dt);titanAccount();
}
let cueClass='';
function hud(){powerHUD();
 const special=!flightActive()&&diversions.find(r=>!r.done&&travel>=r.x&&(r.entered||r.kind==='form'));
 show('#routeStatus',!!special);
 if(special)label('#routeStatus',(special.roof?'管顶骑行':special.name||rideNames[special.kind])+(special.gates?.length?' ◆ ':' ★ ')+special.hits+'/'+rideGoal(special));
 label('#hearts',underPursuit()?'追赶中':chase?'甩开中':'');
 label('#coins','★ '+coins+'/'+goalStars());label('#shield',shield?'盾 '+Math.ceil(shieldTime)+'s':'');
 el('#stats').classList.toggle('ready',shield);
 label('#stage',levels[stage]);label('#distance',Math.ceil(max(0,lengthM-travel))+' m');
 el('#fill').style.transform='scaleX('+clamp(travel/lengthM).toFixed(5)+')';
 // Keep each airborne notification beside the speedometer until it expires.
 const msg=el('#msg'),notes=el('#paceNotes'),cue=tideHud();
 const elevated=flightActive()||flightLift>.08||activeRide?.kind==='sky'||activeRide?.roof||roofFall||height>1.8;
 if(elevated&&!cue&&msg.parentNode!==notes)notes.append(msg);
 else if((cue||!elevated&&clock>=until)&&msg.parentNode===notes)el('#meters').after(msg);
 const onRamp=activeRide?.kind==='truck'||activeRide?.kind==='trestle';
 const rampCue=onRamp&&(notice==='↑ 现在跳'||notice==='↓ 现在落地')?notice:'';
 label('#msg',cue||(clock<until?tip:''));
 msg.classList.toggle('laneCue',!!cue);
 msg.classList.toggle('now',!!cue&&(cueClass.startsWith('now')||cue.includes('现在')));
 msg.classList.toggle('low',rampCue==='↓ 现在落地'||cueClass.includes('low'));
 msg.classList.toggle('early',!!cue&&cueClass.startsWith('early'));
 show('#slowdown',!!life&&clock<slowUntil);
 label('#km',speedKmh(pilotId==='titan'?v*(1-titanDisplayedBrake):v));
 label('#score',points+' 分');label('#combo',combo>1?combo+' 连击':'');
 activityHud();dispatchHud();
 for(let [name,remaining,label] of [['coreRoad',coreTime,'充能'],['mag',magnet,'磁铁'],['turbo',boost,windTime?'疾风 ×2':'冲刺 ×2'],['protect',inv,'保护']]){
  let id='#'+name;show(id,remaining>0);if(remaining>0){let s=label+' '+(Math.ceil(remaining*10)/10).toFixed(1)+'s';if(el(id).textContent!==s)el(id).textContent=s}
 }
}
const formDetails=[
 ['连击加分，专线收集 7 星可缩短护盾冷却 4 秒。','能量护罩，生成前方护盾，持续 5 秒或抵挡一次碰撞，冷却 24 秒。'],
 ['二段跳越过紫墙加 180 分，滑翔冷却缩短 3 秒。穿环星章额外加分。','滞空滑翔，延长滞空 2 秒，下滑可快速落地，冷却 20 秒。'],
 ['自动吸引附近地面星章，空中星章需同道跳跃收集。专线收集 7 星额外蓄能 20%。','闪耀领域，光能满后开启 7 秒无敌、全车道地面吸附和额外得分，冷却 22 秒。'],
 ['爬坡不减速，碰撞恢复快，减速带影响较小。','烈焰火球，快速清除前方约 100 米全车道障碍，冷却 25 秒。'],
 ['极速换道、快速起落、提前预警，专线收集 7 星获 3 秒虚化。','暗影虚化，5 秒内连续穿过车辆和实体路障。压过裂缝只减速，冷却 27 秒。']
];
function style(){
 if(pilotMenuDescription())return;
 let info=$('#identity');info.innerHTML='<div><strong>被动</strong> '+formDetails[form][0]+'</div><div><strong>主动</strong> '+formDetails[form][1]+'</div><small>切换形态时进入慢动作 · 技能独立冷却</small>';
 $('#style span').textContent=palettes[form][0];$('#chip').style.background='#'+palettes[form][1].toString(16);if(state==='home'){defaultForm=form;save('Form',form)}
}
initJourney();initPilots();setupHarbor();
$('#start').onclick=$('#again').onclick=start;pressNow($('#pause'),()=>panel('pause'));$('#back').onclick=menu;
$('#next').onclick=()=>{if(graphicsLost)return location.reload();if(state==='pause')return resume();if(state==='win'){if(expedition.active){if(expedition.lesson){expedition.mode='daily';return start()}return start()}if(pilotLabBridge){menu();return}if(stage===4){menu();return openBook(true)};stage++}start()};
canvas.onpointerdown=e=>{
 if(state==='home'&&e.button===0&&!homeDrag){
  homeDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);return
 }
 if(state!=='play'||e.button!==0)return;
 swipes.set(e.pointerId,{x:e.clientX,y:e.clientY,dir:null,lim:clamp(min(innerWidth,innerHeight)*.029,10,15)});
 canvas.setPointerCapture(e.pointerId)
};
function swipe(e){
 if(state==='home'&&homeDrag?.id===e.pointerId){
  const dx=e.clientX-homeDrag.x,dy=e.clientY-homeDrag.y;
  if(!dx&&!dy)return;
  homeManual=true;
  angle+=dx*T/clamp(innerWidth,420,960);
  homeTilt=clamp(homeTilt+dy*2.6/innerHeight,-.09,1.38);
  homeDrag.x=e.clientX;homeDrag.y=e.clientY;return
 }
 let g=swipes.get(e.pointerId);if(!g||state!=='play')return;
 let x=e.clientX-g.x,y=e.clientY-g.y,dx=abs(x),dy=abs(y),lim=g.lim*(g.dir===null?1:1.38);
 if(max(dx,dy)<lim||max(dx,dy)<min(dx,dy)*1.16&&max(dx,dy)<lim*1.65)return;
 let dir=dx>dy?Math.sign(x):(y<0?0:2);
 if(dir!==g.dir)input(dir);
 g.x=e.clientX;g.y=e.clientY;g.dir=dir
}
canvas.onpointermove=e=>{
 const points=e.getCoalescedEvents?.();
 if(points?.length)for(const p of points)swipe(p);else swipe(e)
};
function endPointer(e){
 if(homeDrag?.id===e.pointerId)homeDrag=null;
 swipes.delete(e.pointerId)
}
canvas.onpointerup=e=>{swipe(e);endPointer(e)};
canvas.onlostpointercapture=canvas.onpointercancel=endPointer;
canvas.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||graphicsLost||$('dialog[open]'))return;
 const control=e.target instanceof Element&&e.target.closest('button,input,textarea,select,summary,a[href],[contenteditable]:not([contenteditable="false"])');
 if(control&&(e.code==='Space'||control.matches('input,textarea,select,[contenteditable]')))return;
 if(e.code==='KeyQ'&&state==='play'&&pilotId==='titan'){e.preventDefault();titanCycle();return}
 if(e.code==='KeyE'&&state==='play'){e.preventDefault();useSkill();return}
 if(e.code==='KeyM'){$('#mute').click();return}
 let d={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,Space:0,ArrowUp:0,KeyW:0,KeyS:2,ArrowDown:2}[e.code];
 if(d!=null&&state!=='pause'){e.preventDefault();if(state==='home'&&e.code==='Space')start();else input(d)}
 if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')panel('pause');else if(state==='pause')resume()}
 if(e.code==='KeyR'&&state!=='fall')start()
});
document.onvisibilitychange=()=>{
 if(document.hidden&&state==='play')panel('pause');
 applyVolume();if(document.hidden&&audio)audio.suspend().catch(()=>{})
};
addEventListener('blur',()=>{if(state==='play')panel('pause')});
let prev=0,warmStart=0,frameCost=0,frameCount=0,lastOrientation=innerWidth>innerHeight;
addEventListener('resize',()=>{
 let orientation=innerWidth>innerHeight;
 if(lastOrientation!==orientation&&state==='play')panel('pause');
 lastOrientation=orientation
});
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 if(graphicsLost)return;
 graphicsLost=true;
 const refund=reviveSpent;
 reviveSpent=0;
 if(refund&&['play','pause','fall','fail'].includes(state)){journey.wallet+=refund;persist()}
 state='pause';closeWheel();swipes.clear();stopTake();applyVolume();
 for(const d of $$('dialog[open]'))d.close();$('#receipt').textContent='';$('#tideGauge').hidden=true;
 for(const id of ['#deck','#guide','#mixers','#revive','#back','#again','#pause'])$(id).hidden=true;
 $('#overlay').hidden=false;$('#msg').textContent='';
 $('#stars').textContent='';$('#panel h2').textContent='画面连接中断';
 const saved=pref('Journey1','')===JSON.stringify(journey);
 $('#panel p').textContent='本局已停止。'+(refund?(saved?'已退回本局 '+refund+' 复活积分。':'本次页面已退回 '+refund+' 积分，但浏览器未能保存。'):'')+'请重新加载游戏。';
 $('#next').textContent='重新加载'
});
function loop(now){
 if(graphicsLost){requestAnimationFrame(loop);return}
 const played=prev?max(0,(now-prev)/1000):0;
 let dt=min(played,.16);prev=now;
 if(!forcePaint&&['pause','win','fail'].includes(state)){engineAudio();requestAnimationFrame(loop);return}
 if(state==='play'&&dt>0){
  frameCost+=dt;frameCount++;
  if(frameCount>=36){
   let targetQuality=frameCost>1.12?max(.8,resFactor-.05):frameCost<.69?min(1,resFactor+.035):resFactor;
   if(targetQuality!==resFactor){resFactor=targetQuality;size()}
   frameCost=frameCount=0
  }
  if(warmStart>0){warmStart=max(0,warmStart-dt);dt*=1-.82*warmStart/.53}
 }
 const rate=state!=='play'?1:!$('#choices').hidden?.035:
  expedition.lesson&&(atCorner()||tide.ripple)?.42:1;
 dt*=rate;
 let steps=Math.ceil(dt*144);for(let i=0;i<steps;i++)tick(dt/steps);
 if(state==='play'||state==='fall')hud();
 let blend=1-exp(-(state==='home'?4:.95)*dt);
 tColor=tColor.map((x,i)=>i<5?lerp(x,lighting[day][i],blend):mix(x,lighting[day][i],blend));
 engineAudio();render();motionOverlay();forcePaint=false;requestAnimationFrame(loop)
}
style();menu();requestAnimationFrame(loop)
