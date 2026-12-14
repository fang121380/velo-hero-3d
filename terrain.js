// Local distance is shared by the surfaces, reward lines and bike suspension.
const rideNames={truck:'土方车飞坡',tube:'爬升管道',trestle:'林间栈桥',sky:'高空屋顶',weave:'追光星线',ice:'冰川滑道'};
const itineraries=[
 ['truck','tube','sky','weave','truck','tube','trestle'],
 ['trestle','truck','tube','weave','sky','tube','truck'],
 ['sky','tube','truck','trestle','tube','weave','truck'],
 ['tube','truck','sky','tube','trestle','truck','weave'],
 ['ice','tube','truck','sky','trestle','truck','tube','weave']
];
let diversions=[],activeRide=null,rideIndex=0,nextRide=2,routeCredit=0;
const tubeRoof=2.36;
let roofFall=0,fallOrigin=0,fallLaunch=0,fallLift=0,fallJumpCount=0,fallJumpRoof=null;
function leaveDeck(lift,impulse=0){
 fallJumpRoof=activeRide?.kind==='sky'||activeRide?.roof?activeRide:null;
 fallJumpCount=0;
 fallOrigin=height=height+lift;fallLaunch=impulse;fallLift=lift;
 roofFall=.001;jumping=.001;second=airReady=queuedGlide=false;
 jumpPower=jumpTimeScale=1;
 drop=buffer=crouching=jumpBase=0
}
function resetRides(){diversions=[];activeRide=null;roofFall=0;rideIndex=0;nextRide=2;routeCredit=0;fallJumpRoof=null;jumpPower=jumpTimeScale=1}
function enterTube(r){
 // Test wheel clearance before consuming the jump. Allow a small lip on ascent.
 const lipTolerance=jumping<.37&&!drop ? .23 : .06;
 r.roof=(second||jumpPower>1)&&height>=tubeRoof-lipTolerance;
 if(r.roof){
  height=max(height,tubeRoof);
  return
 }
 jumping=height=drop=jumpBase=pitchJump=0;airReady=second=false
}
function rideRoof(){
 // Preserve the airborne arc until the wheels actually meet the crown.
 if(!jumping||height>tubeRoof)return;
 height=tubeRoof;
 jumping=drop=jumpBase=pitchJump=buffer=0;
 airReady=second=queuedGlide=false;
 sfx('land')
}
// Alternate regional set pieces with challenges for the equipped form.
const formRoutes=[
 ['护盾破阵','连击星链'],['二段跳越墙','滑翔星廊'],['磁力双线','闪耀三线'],
 ['火球破箱','碎石冲锋'],['暗影穿门','闪转连星']
];
function formChallenge(r){
 r.owner=form;r.variant??=floor(rideIndex/2)%2;
 if(pilotInfo()&&r.owner===0)r.variant=1;
 r.name=formRoutes[form][r.variant];
 const stride=r.len/10,track=r.track*mirror,v0=roadPaceAt(r.x)/3.6;
 const barrier=(x,type)=>{
  const group={x,route:r.bypass,all:false,kind:'lane',spec:'...',sign:mirror,failed:false,scored:false,challenge:r};
  safeLine.push(group);
  const obstacle=put(x,track,type,false,group);obstacle.challenge=r;
 };
 const note=(x,k,lift=-.18)=>{
  const e=put(x,k,'coin');e.ride=r;e.lift=lift;return e
 };
 if(form===1){
  if(!r.variant)barrier(r.x+r.len/2,'tall');
  for(let j=-4;j<=4;j++){
   const t=j*.082;
   const star=note(r.x+r.len/2+t*v0*(r.variant?1.45:1),track,r.variant?1.42:2.84-12*t*t);
   star.air=true;star.high=!r.variant
  }
  return
 }
 if(!r.variant&&form===3){
  // The fireball clears all lanes. Never lead the player into its target.
  barrier(r.x+r.len/2,'crate');
  for(let j=0;j<9;j++)note(r.x+(j+1)*stride,r.bypass*mirror);
  return
 }
 if(!r.variant&&form!==2)barrier(r.x+2*stride,'wall');
 if(form===3)for(let d of [2,5,8])barrier(r.x+d*stride,'stone');
 for(let j=0;j<9;j++){
  const x=r.x+(j+1)*stride;
  if(form===2){
   for(let k of [-1,0,1])if(r.variant||k!==1)note(x,k)
  }else note(x,r.variant&&form===4?[0,-1,-1,0,1,1,0,-1,-1][j]:track)
 }
}
function refreshChallenges(){
 for(const r of diversions){
  if(r.kind!=='form'||r.x-travel<=110||r.owner===form)continue;
  rows=rows.filter(e=>e.challenge!==r&&e.ride!==r);
  safeLine=safeLine.filter(g=>g.challenge!==r);
  totalCoins-=r.owner===2?(r.variant?27:18):9;
  const first=rows.length;
  formChallenge(r);linkArcs(first);
  rows.sort((a,b)=>a.anchor-b.anchor);
  safeLine.sort((a,b)=>a.x-b.x)
 }
}
function formCue(r){
 if(r.owner===3&&!r.variant){
  if(r.burned)return '破箱成功 · 沿星线骑行';
  if(to===r.track)return '木箱 · 跳跃或沿星线绕行';
  return form===3&&!cds[3]?'沿星线骑行 · 火球破箱加分':'沿星线安全通过'
 }
 if(r.owner!==form)return r.name+' · 可绕行';
 const ready=cds[form]<=0;
 const eta=(r.x+r.len/2-travel)/max(1,roadSpeed());
 return [
  r.variant?'连击星链 · 跟随星线':shield?'护盾破阵 · 直行':ready?'开启护盾或绕行':'护盾冷却 · 绕行',
  r.variant?(glide?'滑翔收星':!ready?'滑翔冷却 · 可绕行':eta>1.4?'星廊 · 准备滑翔':'现在开启滑翔'):'紫墙 · 准备二段跳',
  r.variant?(glory?'闪耀三线 · 居中骑行':lightMeter===100&&ready?'三线 · 开启闪耀领域':'三线 · 居中蓄能'):'磁力星线 · 居中骑行',
  '碎石冲锋 · 强力减伤',
  r.variant?'闪转 · 跟随星线':phase?'暗影穿门 · 直行':ready?'开启穿行或绕行':'穿行冷却 · 绕行'
 ][form]
}
function surface(r,d){
 if(r.kind==='sky'||r.kind==='spring')return aerialLift(r,d);
 if(d<=0||d>=r.len)return 0;
 const u=d/r.len;
 if(r.kind==='trestle')return 3.4*sin(P*u)**2;
 if(r.kind==='ice')return 2.4*sin(P*u)**2;
 if(r.kind==='tube')return 1.85*sin(P*u)**2;
 if(r.kind!=='truck')return 0;
 // The bed is one rigid plane even when the road underneath is concave.
 const middle=r.x+r.len/2;
 const deck=elevation(middle)+2.34+(d-r.len/2)*incline(middle);
 return (deck-elevation(r.x+d))*smoothUnit(min(d,r.len-d)/(r.len*.4))
}
function rideLift(x){
 if(!activeRide)return 0;
 const r=activeRide,d=x-r.x;
 if(r.kind==='sky')return aerialLift(r,d);
 if(d<0||d>r.len)return 0;
 if(r.kind!=='truck')return surface(r,d);
 const edge=2*floor(d/2),t=(d-edge)*.5;
 return mix(surface(r,edge),surface(r,edge+2),t)+.078*smoothUnit(min(d,r.len-d)/1.2)
}
function offerRide(){
 const list=itineraries[stage],slot=floor(rideIndex/2);
 const scheduled=rideIndex%2?'form':slot%2?bonusRoutes[(floor(slot/2)+stage)%4]:list[floor(slot/2)%list.length];
 const roofDue=nextRow>=nextRoofX;
 const restricted=scheduled==='sky'||scheduled==='spring'&&difficultyAt(nextRow)<.13;
 const kind=roofDue?'sky':restricted?pickOne(['trestle','weave','tube']):scheduled;
 const len=sceneLengths[kind]||72;
 const speed=roadPaceAt(nextRow)/3.6;
 if(nextRow+len+max(18,1.16*speed)>min(nextTurn-speed*2.15,lengthM-40))return false;
 const narrow=kind==='tube'&&difficultyAt(nextRow)>.19;
 const track=kind==='sky'?routeLane:narrow?0:kind==='form'?(routeLane===0?(rideIndex%4===1?1:-1):0):rideIndex===0?0:((rideIndex+stage)%3)-1;
 const r={x:nextRow,len,kind,narrow,track:track*mirror,bypass:routeLane*mirror,hits:0,entered:false};
 diversions.push(r);
 if(narrow){
  const group={x:r.x-1.8,route:0,all:false,kind:'lane',spec:'W.W',sign:mirror,neck:true};
  safeLine.push(group);
  for(const side of sides)put(group.x,side,'wall',false,group);
  routeLane=0
 }
 if(kind==='sky')nextRoofX=r.x+lengthM*mix(.28,.37,randRow());
 const firstStar=rows.length;
 if(bonusRoutes.includes(kind))planScene(r);
 else if(kind==='form')formChallenge(r);
 else for(let j=0;j<9;j++){
  let d=len*(j+1)/10,k=kind==='weave'?[0,0,-1,-1,0,0,1,1,0][j]:track;
  const e=put(r.x+d,k,'coin');e.ride=r;e.lift=surface(r,d)-.12;
  if(kind==='weave'){e.drift=true;e.fromZ=2.7*mirror*[1,1,0,0,-1,-1,0,0,1][j]}
  if((kind==='tube'||kind==='ice')&&j>=3&&j<=5){e.low=true;e.lift-=.4}
  if((kind==='truck'||kind==='trestle')&&abs(j-4)<=1){
   e.deckJump=true;e.lift+=j===4?1.21:.78
  }
 }
 if(kind==='truck'||kind==='trestle')r.deckStars=rows.slice(firstStar);
 linkArcs(firstStar);
 // Keep the entry and the previous safe lane free even if the rider skips the ramp.
 if(!narrow&&!bonusRoutes.includes(kind)&&!['truck','weave','form'].includes(kind)){
  const flank=[-1,0,1].find(k=>k!==track&&k!==routeLane);
  const x=r.x+len*.5;
  const group={x,route:routeLane*mirror,kind:'lane',spec:'...',sign:mirror,j:rowIndex};
  safeLine.push(group);
  setTraffic(put(x,flank,'wall',false,group),'district')
 }
 if(kind!=='sky')rideIndex++;
 nextRide=rowIndex+(difficultyAt(nextRow)>.62&&rideIndex%3===0?1:2);
 nextRow+=len+max(18,1.16*speed);lastGap=3;lastAction='';
 return true
}
function rideGoal(r){return r.goal??(r.owner===2?(r.variant?21:15):7)}
function rideCompleted(r){
 if(r.hits<rideGoal(r))return false;
 if(r.kind!=='form')return true;
 if(!r.variant&&(r.owner===0||r.owner===4))return !!r.triggered;
 if(r.owner===1)return r.variant?!!r.glided:!!r.vaulted;
 if(r.owner===2)return r.variant?!!r.lit:!!r.magnetic;
 if(r.owner===3)return r.variant?r.gravel===3:!!r.burned;
 return r.matched>=7
}
// Settle an earned route once, including when free flight skips its exit.
function finishRide(r){
 if(r.done)return;
 r.done=true;
 if(r===activeRide){
  if(r.roof)leaveDeck(0);
  if(r.kind==='sky')leaveDeck(aerialLift(r,r.len));
  activeRide=null
 }
 if(r.scene)finishScene(r);
 if(!rideCompleted(r))return;
 routeCredit+=2;points+=300;burst(3,10);sfx('perfect');say('专线完成 · +300 分 · 通关 +2 积分',1.2);
 if(form===0)cds[0]=max(0,cds[0]-4);
 if(form===2)addLight(20);
 if(form===4)phase=max(phase,3);
 if(r.kind==='ice'||r.kind==='tube')boost=max(boost,1.8);
 if(r.kind==='weave'&&r.hits===9){boost=max(boost,3);say('追光全收 · 冲刺 3 秒',1)}
}
// Prefer a broad reachable window for one jump, not a fixed number of seconds
// before the summit. This is a cue only: stars and jump physics are unchanged.
function deckJumpCue(r){
 const speed=max(1,roadSpeed()),shoes=shoesActive(),air=form===1,quick=form===4;
 const old=r.jumpCue;
 if(old&&old.form===form&&old.shoes===shoes&&(travel>=old.x||abs(old.speed-speed)<old.speed*.055))return travel>=old.x;
 const remaining=(r.deckStars||rows.filter(e=>e.ride===r)).filter(e=>!e.gone&&e.x>=travel-.68);
 const duration=firstJumpDuration(air,quick)*(shoes?shoeAirtime:1);
 const power=shoes?shoeJumpPower:1;
 const stars=remaining.map(e=>({x:e.x,high:e.deckJump,h:e.deckJump?e.lift+.12-surface(r,e.x-r.x):0}));
 const score=(launchX,s,dropX)=>{
  let hits=0;
  for(const e of stars){
   const near=(e.x-.68-launchX)/s,far=(e.x+.68-launchX)/s;
   if(!e.high){if(near<=0||far>=min(duration,(dropX-launchX)/s+quickDropDuration))hits++;continue}
   if(far<=0||near>=duration)continue;
   const at=q=>firstJumpHeight(firstJumpProgress(q,quick),air,power);
   const a=clamp(near/duration),b=clamp(far/duration);
   const lo=min(at(a),at(b)),hi=at(clamp(.5,a,b));
   if(lo<=e.h+.64&&hi>=e.h-.64)hits++
  }
  return hits
 };
 const step=.4,limit=r.x+r.len*.62;
 const start=max(travel,r.x+r.len*.1);
 function choose(dropX){
  let best=-1,run=0,longest=0,cue=start;
  for(let x=start;x<=limit&&x<dropX;x+=step){
   const nominal=score(x,speed,dropX);
   const value=10*min(nominal,score(x,speed*.965,dropX),score(x,speed*1.035,dropX))+nominal;
   if(value<best){run=0;continue}
   if(value>best){best=value;run=0;longest=0}
   if(++run>longest){
    longest=run;cue=x-step*(run-1)*.86
   }
  }
  return {cue,best,dropX}
 }
 let plan=choose(Infinity);
 // At high speed a full, long first jump can span too many ground stars.
 // When helpful, explicitly cue the existing quick landing after the high row.
 if(floor(plan.best/10)+r.hits<rideGoal(r)){
  const lastHigh=stars.findLast(e=>e.high);
  if(lastHigh){
   const cut=choose(lastHigh.x+.86);
   if(cut.best>plan.best)plan=cut
  }
 }
 r.jumpCue={x:plan.cue,dropX:plan.dropX,form,speed,shoes};
 return travel>=plan.cue
}
function rideTick(){
 while(diversions.length){
  const first=diversions[0];
  const clearance=first.kind==='sky'?skyExitClearance:12;
  if(travel<=first.x+first.len+clearance||roofFall&&first===fallJumpRoof)break;
  finishRide(first);diversions.shift()
 }
 for(const r of diversions){
  const d=travel-r.x;
  if(d>=r.len){finishRide(r);continue}
  if(r.bypassed)continue;
  if(flightActive()||droppingFlight){
   if(d<0)break;
   r.decided=true;r.entered=false;
   if(activeRide===r)activeRide=null;
   continue
  }
  if(d<0){
   if(-d<max(18,roadSpeed()*1.32)&&!notice){
    const entry=r.kind==='relay'?(r.gates?.[0]?.k??r.track):r.track;
    const dir=r.kind==='weave'?'跟随星线':entry===to?'保持直行':entry<to?'← 向左':'向右 →';
    const target=r.owner===3&&!r.variant?r.bypass:r.track;
    const aim=r.owner===2||r.owner===4&&r.variant||to===target?'':to<target?' →':' ←';
    notice=r.kind==='form'?formCue(r)+aim:rideNames[r.kind]+' · '+dir;cueClass='laneCue'
    if(r.narrow)notice='两侧封闭 · 走中间管道'
   }
   break
  }
  if(r.scene){stepScene(r,d);continue}
  if(r.kind==='form'){
   if(r.owner===3&&!r.variant&&!r.burned&&to===r.track&&d<r.len/2){
    const eta=(r.len/2-d)/max(roadSpeed(),1);
    notice=eta<.4?'↑ 现在跳':'木箱 · 跳跃或沿星线绕行';cueClass=eta<.4?'now':'laneCue'
   }else if(r.owner===1&&!r.variant&&d<r.len/2){
    const eta=(r.len/2-d)/roadSpeed();
    notice=second?'越墙中':jumping?'↑ 再跳一次':eta<.73?'↑ 现在起跳':'高墙 · 准备二段跳';cueClass='laneCue'
   }else if(d<(r.owner===1&&r.variant?20:8)&&!notice){notice=formCue(r);cueClass='laneCue'}
   continue
  }
  if(r.kind==='weave'&&!notice){notice='跟随移动星线 · 全收冲刺';cueClass='laneCue'}
  if(!r.decided){
   r.decided=true;
   if(r.narrow)to=0;
   r.entered=r.kind==='weave'||to===r.track;
   if(r.entered&&r.kind!=='weave'){
    activeRide=r;
    if(r.kind==='tube')enterTube(r)
   }
  }
  if(r.roof){rideRoof();continue}
  if(r.entered&&(r.kind==='tube'||r.kind==='ice')&&d<r.len*.6){
   notice=duck>.4?'俯身穿行':'↓ 俯身收集中段星星';cueClass='now low'
  }
  if(r.entered&&(r.kind==='truck'||r.kind==='trestle')){
   if(jumping&&!drop&&travel>=r.jumpCue?.dropX&&d<r.len*.86){
    notice='↓ 现在落地';cueClass='now low'
   }else if(!jumping&&d<r.len*.64){
    notice=deckJumpCue(r)?'↑ 现在跳':'坡顶星线 · 准备跳跃';cueClass='laneCue'
   }
  }
 }
}
function rideInput(dir){
 for(const r of diversions){
  if(travel<r.x||travel>=r.x+r.len||['weave','form','relay','windway'].includes(r.kind))continue;
  if(r===activeRide){
   if(r.kind==='sky'&&abs(dir)===1){
    if(!r.landed){steerFlight(dir);return true}
    if(abs(to+dir)>1)hitBoundary(dir*4.1);
    else{to+=dir;sfx('move',dir)}
    return true
   }
   if(abs(dir)===1){
    if(abs(to+dir)>1){hitBoundary(dir*4.1);return true}
    if((r.kind==='tube'&&!r.roof)||r.kind==='ice'){
     if(!phase&&!glory)hitBoundary(dir*4.1);
     else say('管壁阻挡',.6);
     return true
    }
    const lift=rideLift(travel);
    leaveDeck(lift,r.kind==='truck'?3.9:1.4);
    to+=dir;r.entered=false;r.roof=false;activeRide=null;sfx('jump');return true
   }
   if(r.kind==='spring'){
    if(dir===0&&abs(travel-r.x-r.len/2)<roadSpeed()*.19)r.armed=true;
    return true
   }
   if(r.kind==='sky')return !r.landed;
   if(r.roof)return dir!==0;
   if(r.kind==='truck'||r.kind==='trestle')return abs(dir)===1;
   if(dir===2&&(r.kind==='tube'||r.kind==='ice')){crouching=max(.64,(r.len*.65-travel+r.x)/max(1,roadSpeed()));sfx('duck')}
   return true
  }
  if(r.kind==='spring'||r.kind==='sky')continue;
  if(abs(dir)===1&&to+dir===r.track){
   if(!phase)hitBoundary(r.track*2.7);
   return true
  }
 }
 return false
}
function collectRide(e,d,across){
 if(e.gone)return;
 const r=e.ride;
 if(e.fallback){if(abs(d)<.87&&across<1&&!jumping)collect(e);return}
 if(r.gates?.length){
  if(abs(d)<.87&&across<1&&!jumping&&(r.kind==='relay'||duck>.64))collect(e);
  return
 }
 if(r.kind==='form'){
  if(e.air){
   if(!jumping||across>=1||abs(d)>.87||e.high&&!second&&jumpPower<=1||abs(height-e.lift)>.85)return
  }else{
   if(jumping){e.pull=0;return}
   const pull=r.owner===2&&(glory||magnet||form===2)&&across<(glory?6:3.3);
   e.pull=pull?clamp(1-d/7):0;
   if(abs(d)>.86||(!pull&&across>=1))return
  }
  if(form===r.owner)r.matched=(r.matched||0)+1;
  if(glide)r.glided=true;
  if(glory)r.lit=true;
  if(form===2)r.magnetic=true;
  collect(e);r.hits++;return
 }
 if(r.roof){
  if(abs(d)<=.86&&across<1&&height<=tubeRoof+.86){collect(e);r.hits++}
  return
 }
 if(!r.entered||abs(d)>.86||across>=1||e.low&&duck<.65)return;
 if(e.deckJump?(!jumping||abs(height+surface(r,e.x-r.x)-e.lift-.12)>.72):jumping)return;
 if(r.kind!=='weave'&&activeRide!==r)return;
 collect(e);
 if(e.type==='coin')r.hits++;
}
const rampTile=batch(()=>{
 box([0,-.098,0],[2.06,.2,2.38],0x423f48);
 for(let s of sides){
  box([0,.026,s*1.11],[2.06,.055,.14],0xffb128,15);
  for(let j of [-.56,.45])under(M(tr(j,.025,.46*s),ry(-s*.49)),()=>box(O,[.16,.045,.93],0xffdc65,15))
 }
});
// Separate signal colour from stage hardware so the native action stays readable.
const formHardware=[
 [0x436179,0x617b8e,0xcda476], // coast · painted marine steel / brass
 [0x343f3c,0x587164,0xc19a6e], // valley · hard anodised posts / timber hue
 [0x343b4b,0x844e40,0xc6a18c], // bridge · painted red steel / galvanized mounts
 [0x303e58,0x536783,0xc69875], // port · navy casting / bronze contacts
 [0x38475c,0x6e899c,0xb6c9d2]  // snow · cold powder coating / brushed aluminium
];
const formSignals=[0x73edff,0xc89cf9,0xffd575,0xff805b,0xcbc6ff];
function formEtch(x,y,z,r,shape,c){
 // Sculpted emblems on front-facing plates, not pickups and not route logic.
 const stroke=(a,b,w=.042)=>cyl([x,y+a[1]*r,z+a[0]*r],[x,y+b[1]*r,z+b[0]*r],w*r,c,15,7,w*r*.8);
 let loops;
 if(shape===0)loops=[[[-.8,.66],[.8,.66],[.76,-.05],[.55,-.42],[0,-.79],[-.55,-.42],[-.76,-.05],[-.8,.66]]];
 else if(shape===1)loops=[[[ -.72,-.45],[0,.16],[.72,-.45]],[[-.72,.2],[0,.81],[.72,.2]]];
 else if(shape===2)loops=[[[0,1],[.25,.26],[.94,0],[.25,-.25],[0,-.95],[-.25,-.25],[-.94,0],[-.25,.26],[0,1]]];
 else if(shape===3)loops=[[[-.57,-.6],[-.79,-.02],[-.55,.30],[-.32,.11],[.04,.91],[.35,.40],[.26,.12],[.66,.40],[.80,-.16],[.42,-.65],[-.14,-.79],[-.57,-.6]],[[.02,-.67],[.27,-.36],[.05,-.03],[-.25,-.46]]];
 else loops=[[[0,.93],[.69,0],[0,-.91],[-.69,0],[0,.93]],[[0,.6],[.39,0],[0,-.59],[-.39,0],[0,.6]]];
 for(const l of loops)for(let j=0;j<l.length-1;j++)stroke(l[j],l[j+1],shape===2?.057:.07);
}
const challengeDoorsByStage=formHardware.map(([body,trim,metal])=>[0,1].map(dark=>batch(()=>{
 const light=dark?0xb79cfc:0x65f0df,glass=dark?0x38334d:0x263e47,blackGate=0x1b2735;
 for(const s of sides){
  box([0,.135,s*1.079],[.665,.27,.36],body,2);
  box([-.019,.247,s*1.079],[.542,.112,.315],metal,2);
  box([0,1.17,s*1.075],[.44,1.98,.258],body,2);
  box([0,1.429,s*1.225],[.277,1.21,.062],trim,1);
  box([-.241,1.34,s*1.067],[.06,1.54,.075],glass,2);
  box([-.288,1.34,s*1.067],[.03,1.25,.054],light,15);
  box([-.244,2.084,s*1.075],[.062,.188,.185],blackGate,2);
  cyl([0,2.162,s*1.079],[0,2.239,s*1.079],.139,metal,2,10,.102);
  ball([0,2.257,s*1.079],[.081,.051,.082],light,15,10,6);
  for(const x of [-.25,.24])cyl([x,.237,s*1.129],[x,.284,s*1.129],.035,blackGate,2,8);
 }
 if(dark){
  // Segmented phase shutter still fills the original opening and reads as a barrier.
  box([.062,1.153,0],[.093,1.785,1.936],glass,2);
  for(let j=0;j<8;j++){
   const y=.29+.235*j;
   box([-.037,y,0],[.09,.118,1.963],j%2?trim:body,2);
   box([-.099,y,0],[.036,.038,1.893],j%2?light:0x765bb1,j%2?15:1);
   for(const s of sides)box([.016,y,s*.961],[.231,.16,.105],metal,2)
  }
  formEtch(-.2,1.03,0,.66,4,white)
 }else{
  for(const h of [.46,1.47]){
   box([0,h,0],[.28,.46,1.98],body,2);
   box([-.159,h,0],[.054,.495,1.99],glass,2);
   for(let j=-3;j<=3;j++){
    under(M(tr(-.196,h,j*.271),rx(.45)),()=>box(O,[.043,.355,.12],j%2?light:trim,j%2?15:2))
   }
   for(const s of sides)cyl([-.201,h,s*.902],[-.232,h,s*.902],.052,metal,2,8,.036)
  }
  const emblemR=.67;
  box([-.198,1.045,0],[.116,.953,1.057],blackGate,2);
  box([-.265,1.045,0],[.041,.818,.926],glass,2);
  formEtch(-.304,1.045,0,emblemR,0,white)
 }
})));
const challengeDoors=challengeDoorsByStage[3];
const challengeJumpWall=formHardware.map(([body,trim,metal])=>batch(()=>{
 const light=0xc68bff,deep=0x463779;
 // Stacked impact foam preserves the apparent 1.84 m purple wall height.
 for(let j=0;j<3;j++){
  const y=.31+.61*j;
  box([0,y,0],[.688,.58,2.083],deep,1);
  box([-.353,y,0],[.073,.45,1.96],j===1?0x7751a8:0x633b98,1);
  for(const s of sides){
   box([-.03,y,s*.993],[.66,.54,.104],body,2);
   box([-.417,y,s*.995],[.055,.406,.101],light,15);
   cyl([-.383,y,s*.843],[-.427,y,s*.843],.048,metal,2,8,.033);
   cyl([-.408,y-.12,s*.38],[-.408,y+.13,0],.04,white,15,7,.035)
  }
 }
 box([0,.066,0],[.702,.132,2.163],body,2);
 for(const s of sides)box([.001,1.782,.677*s],[.54,.078,.612],trim,2);
}));
const formWayPost=formHardware.map(([body,trim,metal])=>batch(()=>{
 box([0,.1,0],[.522,.2,.35],body,2);
 box([0,.26,0],[.31,.206,.263],metal,2);
 box([0,.71,0],[.159,1.12,.182],body,2);
 cyl([.102,.374,.069],[.071,1.17,.069],.033,metal,2,7,.026);
 under(M(tr(0,1.26,0),rz(-.035)),()=>{
  box([0,0,0],[.243,.755,.755],body,2);
  box([-.13,0,0],[.044,.66,.653],trim,2);
  box([-.163,0,0],[.041,.575,.57],0x232b3c,2);
  for(const s of sides)box([-.189,.306,s*.258],[.03,.065,.085],metal,2);
 })
}));
const formWayIcon=formSignals.map((c,i)=>batch(()=>{
 under(M(tr(0,1.26,0),rz(-.035)),()=>formEtch(-.206,.015,0,.278,i,c))
}));
function drawFormWayfinding(r,shadow){
 // Road-edge approach plaques never occupy a viable lane. Do not trigger
 // states, alter badges, or suggest a locked lane after the rider passes.
 if(shadow||r.owner==null||r.x-travel>94||r.x<travel-4)return;
 const z=r.track<0?-4.12:r.track>0?4.12:r.bypass>0?-4.12:4.12;
 const p=M(onRoad(r.x,z),rz(Math.atan(incline(r.x))));
 draw(formWayPost[stage],p);draw(formWayIcon[r.owner],p)
}

const dumpBed=batch(()=>{
 box([0,.88,0],[11,.53,2.18],0x28333d);
 box([1,1.48,0],[7.74,.81,2.32],0xeb7a19);
 box([4.59,1.4,0],[2.48,1.21,2.37],0xffb327);
 box([4.73,1.59,0],[2.31,.61,2.44],0x22496a);
 for(let s of sides){
  box([.08,2.36,s*1.17],[11.78,.78,.13],0xffad14);
  box([.08,2.77,s*1.17],[11.78,.08,.16],0x593b29);
  box([-5.7,2.01,s*1.14],[.28,1.72,.32],0xe96f14);
  for(let y of [1.54,1.91,2.28])box([-5.87,y,s*1.14],[.07,.17,.26],y===1.91?white:0xff3017,15);
  for(let j=-5;j<=4;j++)box([j,2.33,s*1.26],[.14,.69,.11],0xffcb3c);
  box([4.32,2.48,s*1.09],[2.92,1.22,.41],0xe7921a);
  box([4.4,2.87,s*1.09],[2.87,.65,.44],0x194463);
  box([4.36,3.28,s*1.09],[3.1,.18,.57],0xffcb38);
  cyl([3.47,3.34,s*1.1],[3.47,3.59,s*1.1],.12,0xff791d,15,8);
  for(let j=-5;j<4;j++)box([j,1.65,s*1.15],[.13,.98,.18],0xffb91a);
  for(let x of [-4.6,-3.08,2.9,4.65]){
   cyl([x,.68,.78*s],[x,.68,1.24*s],.68,0x18253a,2,16);
   cyl([x,.68,1.24*s],[x,.68,1.27*s],.39,0xb8d4df,1,12);
   cyl([x,.68,1.27*s],[x,.68,1.3*s],.19,0x36425a,2,8)
  }
  box([-5.64,1.6,s*.87],[.22,.34,.44],0xff3926,15)
 }
});
const tubeSkirt=batch(()=>{
 for(let s of sides){
  box([0,.46,s*1.27],[2.07,.92,.13],0x134968);
  box([0,.89,s*1.23],[2.09,.07,.09],0x44ffed,15)
 }
 box([0,.024,0],[2.09,.03,2.47],0x143548)
});
const tubeSlice=batch(()=>{
 for(let s of sides){
  box([0,.53,s*1.24],[2.1,1.18,.13],0x125274);
  box([0,.32,s*1.15],[2.1,.095,.056],0x38fafa,15);
 }
 under(ry(P/2),()=>{
  ring([0,1,0],1.25,.1,0x1c698c,1,24,6,1,0,P);
  ring([0,1,0],1.14,.045,0x30fff4,15,24,5,1,0,P)
 });
 for(let j=0;j<12;j++){
  let a=(j+.5)*P/12;
  under(M(tr(0,1+1.29*sin(a),1.29*cos(a)),rx(-a)),()=>box(O,[2.08,.36,.08],j%3?0x145172:0x197894))
 }
});
const elevatedTiles=[false,true].map(ice=>batch(()=>{
 for(let j=-2;j<=2;j++)box([j*.4,-.085,0],[.39,.18,2.38],ice?(j%2?0x8adaff:0xc0f8ff):(j%2?0xa45732:0xcd8349));
 for(let s of sides){
  box([0,.13,s*1.14],[2.06,.16,.1],ice?0x41cfff:0x79442a);
  box([0,.23,s*1.14],[2.06,.04,.1],ice?white:0xffc958,15)
 }
}));
const bridgePier=batch(()=>{
 for(let s of sides)cyl([0,0,s*.94],[0,-1,s*.94],.14,0x724637,0,7);
 for(let s of sides)cyl([0,0,s*.94],[0,-1,-s*.94],.064,0x9d6a4a,0,6)
});
function drawRides(shadow){
 for(let r of diversions){
  if(r.kind==='form'){drawFormWayfinding(r,shadow);continue}
  if(r.kind==='weave'||r.x-travel>(shadow?12:98))continue;
  if(r.scene){drawScene(r,shadow);continue}
  const z=r.track*2.7;
  const pose=d=>onRoad(r.x+d,z);
  if(r.kind==='truck')draw(trafficSkins.mesh(4,stage),M(pose(r.len/2),rz(Math.atan(incline(r.x+r.len/2))),scale(1,1,.9)));
  for(let d=1;d<r.len;d+=2){
   const x=r.x+d;
   if(x<travel-10||shadow&&x>travel+12)continue;
   if(r.kind==='tube'){
    // Remove roof sections behind the rider so the chase camera can see inside.
    const h=surface(r,d),slope=incline(x)+(surface(r,d+1)-surface(r,d-1))*.5;
    const wall=M(pose(d),tr(0,h,0),rz(Math.atan(slope)),scale(Math.hypot(1,slope),1,1));
    if(h>.28&&d%4===1)draw(bridgePier,M(pose(d),tr(0,h,0),scale(1,h+.1,1)));
    draw(tubeSkirt,wall);
    if(!clearOverhead(x)&&(r.roof||x>travel+(activeRide===r?1.8:-.3)))draw(tubeSlice,wall);
    continue
   }
   const a=surface(r,d-1),b=surface(r,d+1),h=(a+b)*.5;
   const pitch=Math.atan(incline(x)+(b-a)*.5);
   const base=M(pose(d),tr(0,h+(r.kind==='truck'?0:.028),0));
   if(h>.32&&d%4===1&&(r.kind!=='truck'||abs(d-r.len/2)>6))draw(bridgePier,M(base,scale(1,h+.1,1)));
   draw(r.kind==='truck'?trafficSkins.mesh(5,stage):elevatedTiles[+(r.kind==='ice')],M(base,rz(pitch),scale(1.04/cos(pitch),1,r.kind==='truck'?.76:1)))
  }
 }
}
