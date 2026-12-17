// Game-ready Blender models live on a separate, versioned channel from the original five forms.
const PILOT_ART_GZIP=/*PILOT_ART_BANK*/[];
const pilotDefs={
 cow:{name:'牛来',active:'展翼掠地',passive:'稳蹄',description:'地面按技能立即低跃，可掠过普通水坑、裂缝和碎石；黄栏、木桩、车辆和闸门仍需正常应对。普通跳跃中按技能，最后一段下落最多延 0.40 秒或 9 米，不抬高。↓ 收翼。',passiveText:'正常落地后 0.55 秒内首次手动换道：响应 +12%，最长 0.28 秒，不与主动叠加。',color:'#f2b36e',icon:'⌁',cooldown:20,duration:.58},
 titan:{name:'灭爸',color:'#c19cff',icon:'◆',cooldown:24}
};
const pilotKeys=['cow','titan'],pilotModels=new Map(),pilotWaiting=new Map();
let pilotId='',pilotCD=0,pilotActive=0,pilotLanding=0,pilotMove=0,pilotAssist=0,pilotWing=0,pilotSpent=false,cowWingMode=0,pilotChoice=0;
let pilotAirSeconds=0,pilotAirMeters=0,pilotNaturalJump=false,pilotLandingDamp=0,pilotFXTime=0,pilotLabSeed=0,pilotLabBridge=0,pilotLabBegin=0,pilotLabEnd=0;
let cowSkimArc=false;
let titanSkin=0,titanTune=0,titanRunTier=0,titanRunTune=0;
let pilotText=null,pilotButton=null,pilotDialog=null,restoredPilot='';
function pilotInfo(){return pilotDefs[pilotId]||null}
function pilotModel(){return pilotModels.get(pilotId)||null}
const titanIds=[0,1,7];
const titanStages={
 0:['扎啤','压速','短刹 0.60 秒，最多降速 24%、少走 6 米；跳、俯身、变道仍由你操作。',0,0,16],
 1:['进阶扎啤','折线','从已站稳的外道经中道去对侧。全程会撞，任何普通方向键接管。',1,0,16],
 7:['六宝石扎啤','定相','锁住一个自然打开的升降柱或已跃高的货箱 0.75 秒，碰撞保留。',5,12,20]
};
let titanRing=1,titanEarn=0,titanMoveMode=-1,titanBrakeAge=0,titanBrakeMeters=0,titanBrakeRamp=0,titanBrakeStop=false,titanBrakeAmp=.24;
let titanDisplayedBrake=0,titanFoldFrom=0,titanFoldEnd=0,titanFoldSent=false,titanPending=null,titanLock=null,titanFinger=null;
const titanModes=i=>titanIds.filter(k=>k<=i);
function titanProgress(){
 const grades=Array.from({length:5},(_,i)=>Number.isInteger(journey.medals[i])?clamp(journey.medals[i],0,3):0);
 const maps=grades.filter(Boolean).length,stars=grades.reduce((a,b)=>a+b,0);
 const gems=[[1,2],[2,4],[3,6],[4,8],[5,10],[5,12]].filter(([m,s])=>maps>=m&&stars>=s).length;
 return {maps,stars,gems,unlocked:gems===6?7:maps>=1?1:0}
}
const titanUnlocked=()=>pilotLabMode?7:titanProgress().unlocked;
function titanGoal(i){return i===7?'五张地图完赛，累计 12 枚最佳地图章':i===1?'任意一张地图完赛':'默认可用'}
function titanTier(){return pilotId==='titan'?(state==='home'?titanSkin:titanRunTier):0}
function titanSelectedTune(){return state==='home'?titanTune:titanRunTune}
function livePilot(){
 const p=pilotInfo();
 if(pilotId!=='titan')return p;
 const r=titanStages[titanSelectedTune()];
 return {...p,active:r[1],description:r[2],cooldown:r[5],passive:'蓄势环 · 开局一环，干净通过四组普通障碍补一环，最多一环。'}
}
function readTitanSkin(){
 const k=Number(pref('TitanSkin2','0')),q=Number(pref('TitanTune2','-1')),u=titanUnlocked();
 const mapped=Number.isInteger(k)&&(k>=1&&k<=6)?1:titanIds.includes(k)?k:0;
 titanSkin=mapped<=u?mapped:u;
 const mode=Number.isInteger(q)&&q>=2&&q<=6?1:q;
 titanTune=titanModes(titanSkin).includes(mode)?mode:titanSkin
}
function chooseTitanSkin(i){
 if(state!=='home'||!titanIds.includes(i)||i>titanUnlocked())return false;
 titanSkin=titanTune=i;save('TitanSkin2',i);save('TitanTune2',i);paintTitanSkins();if(pilotId==='titan')style();forcePaint=true;return true
}
function chooseTitanTune(i){
 if(state!=='home'||!titanModes(titanSkin).includes(i))return false;
 titanTune=i;save('TitanTune2',i);paintTitanSkins();if(pilotId==='titan')style();return true
}
function paintTitanSkins(){
 const section=$('#titanSkins');if(!section)return;
 const p=titanProgress(),maxTier=titanUnlocked();
 $('#titanGoal').textContent=pilotLabMode?'本地练习 · 三种形态与各自招式可试用，成绩不保存':('宝石收藏 '+p.gems+'/6 · '+p.maps+'/5 张 · '+p.stars+'/15 章 · '+(p.unlocked===7?'三种形态已解锁':'下一档：'+titanGoal(p.unlocked===0?1:7)));
 for(const b of section.querySelectorAll('button')){
  const i=+b.dataset.titanSkin;b.disabled=i>maxTier;b.setAttribute('aria-pressed',String(i===titanSkin))
 }
 const tune=$('#titanTune');
 tune.replaceChildren(...titanModes(titanSkin).map(i=>new Option(titanStages[i][1],String(i))));
 tune.value=String(titanTune);
 $('#titanTuneText').textContent=titanStages[titanTune][2]+' 可赛前设默认，局内按 Q 或滑技能键切换，共用蓄势环和冷却。'
}
function pilotWinNote(before){
 const next=titanProgress().unlocked;
 if(pilotLabMode||next<=before)return '';
 return '<br><small class="pilotReward">解锁：'+titanIds.filter(i=>i>before&&i<=next).map(i=>titanStages[i][0]).join('、')+'</small>'
}
function pilotBookLoadout(){titanRunTier=titanSkin;titanRunTune=titanTune}
function titanProtected(){
 return inv>0||shield||shieldTime>0||boost>0||windTime>0||sprintTime>0||magnet>0||shoesActive()||!pilotOnOpenRoad()||!!atCorner()
}
function titanGround(){return !jumping&&!drop&&height<.12}
function titanOuter(){const k=Math.round(lane/2.7);return abs(k)===1&&to===k&&abs(lane-2.7*k)<=.30?k:0}
function titanCandidate(){
 if(!titanGround()||abs(lane-to*2.7)>.30)return null;
 const look=max(10,roadSpeed()*.85);
 let best=null,nearest=Infinity;
 for(const e of rows){
  if(e.gone||e.titanLocked||e.ride||e.challenge||!e.group||e.group.challenge||e.group.neck||e.group.failed||e.group.hit||
     (e.dynamic!=='piston'&&e.dynamic!=='hopper')||abs(e.z-to*2.7)>.40)continue;
  const d=e.x-travel;if(d<=2.2||d>look||d>=nearest)continue;
  best=e;nearest=d
 }
 return best
}
function titanPassPose(e){
 if(e.dynamic==='piston')return e.open===true;
 const bar=movingObstacleRange(e,lane-e.z);
 const floor=max(elevation(travel),elevation(e.x-.8),elevation(e.x+.8))-elevation(e.x);
 return !!bar&&bar[0]>=1.96+floor+.12
}
function titanCanSkill(){
 if(pilotId!=='titan'||state!=='play'||elapsed<introEnd||pilotCD>0||!titanRing||titanPending||titanMoveMode>=0||titanProtected()||!titanGround())return false;
 return titanRunTune===0||titanRunTune===1&&!!titanOuter()||titanRunTune===7&&!!titanCandidate()
}
function titanCycle(dir=1){
 if(pilotId!=='titan'||state!=='play')return false;
 const a=titanModes(titanRunTier);
 if(a.length<2)return false;
 titanPending=null;
 titanRunTune=a[(a.indexOf(titanRunTune)+dir+a.length)%a.length];powerHUD();return true
}
function titanUse(mode){
 titanRing=0;titanEarn=0;pilotCD=titanStages[mode][5];pilotActive=mode===1?.70:mode===7?.75:.60;
 titanMoveMode=mode;pilotFXTime=.32;
 say(titanStages[mode][1],.8);burst(5,7);sfx('skill',4);powerHUD()
}
function titanLockPose(e){
 if(!titanPassPose(e)||e.gone||e.titanLocked||e.x-travel<=2.2)return false;
 const pose=e.titanPoseAt??max(0,elapsed-(e.titanLag||0));
 titanPending=null;titanLock={e,pose,until:elapsed+.75};e.titanLocked=true;e.group.titanNoRing=true;
 titanUse(7);return true
}
function titanBegin(){
 if(!titanCanSkill())return;
 if(titanRunTune===7){
  const e=titanCandidate();
  if(!titanLockPose(e)){
   titanPending={e,until:elapsed+.55};say('定相 · 等待自然开窗',.58);powerHUD()
  }
  return
 }
 if(titanRunTune===1){
  titanFoldFrom=titanOuter();titanFoldEnd=-titanFoldFrom;titanFoldSent=false;
  to=0;titanUse(1);return
 }
 titanBrakeAge=titanBrakeMeters=titanBrakeRamp=0;titanBrakeStop=false;titanBrakeAmp=min(.24,5.94/((roadSpeed()+3)*.49));titanUse(0)
}
function titanCancel(){
 titanPending=null;
 if(titanLock){
  const {e,pose}=titanLock;e.titanLag=max(0,elapsed-pose);titanLock=null
 }
 titanMoveMode=-1;titanBrakeRamp=0;titanBrakeStop=false;titanFoldSent=false;
 if(pilotId==='titan')pilotActive=0
}
function titanReset(keepCD){
 titanCancel();titanFinger=null;titanBrakeAge=titanBrakeMeters=titanDisplayedBrake=0;
 if(!keepCD){titanRing=1;titanEarn=0}
}
function titanInput(dir){
 if(pilotId!=='titan')return;
 if(titanPending)titanPending=null;
 if(titanMoveMode===1)titanCancel();
 else if(titanMoveMode===0&&(dir===0||dir===2))titanBrakeStop=true
}
function titanTick(dt){
 if(pilotId!=='titan')return;
 if(titanProtected()){
  titanCancel();return
 }
 if(titanPending){
  const {e,until}=titanPending;
  if(elapsed>until||!titanGround()||titanCandidate()!==e)titanPending=null
 }
 if(titanMoveMode===1){
  if(!titanGround()||!pilotActive){titanCancel();return}
  if(!titanFoldSent&&abs(lane)<=.30&&to===0){to=titanFoldEnd;titanFoldSent=true}
  if(titanFoldSent&&abs(lane-2.7*titanFoldEnd)<=.30)titanCancel()
 }else if(titanMoveMode===7&&(elapsed>=titanLock.until||titanLock.e.gone||travel>titanLock.e.x+3)){
  titanCancel()
 }
}
function titanMotion(speed,dt){
 titanDisplayedBrake=0;
 if(pilotId!=='titan'||titanMoveMode!==0||dt<=0)return speed;
 titanBrakeAge+=dt;
 let gate=smoothUnit(titanBrakeAge/.095)*smoothUnit((.60-titanBrakeAge)/.15);
 if(titanBrakeStop)gate=min(gate,max(0,titanBrakeRamp-dt/.095));
 titanBrakeRamp=gate;
 const missing=min(max(0,6-titanBrakeMeters),dt*speed*titanBrakeAmp*gate);
 titanBrakeMeters+=missing;titanDisplayedBrake=speed>0?missing/(dt*speed):0;
 if(titanBrakeAge>=.60||titanBrakeMeters>=6||titanBrakeStop&&gate<=0)titanCancel();
 return max(0,speed-missing/dt)
}
function pilotTraffic(e){
 moveTraffic(e);
 if(pilotId!=='titan'||e.dynamic!=='piston'&&e.dynamic!=='hopper')return;
 const pose=titanLock?.e===e?titanLock.pose:max(0,elapsed-(e.titanLag||0));
 e.titanPoseAt=pose;
 if(titanLock?.e===e||e.titanLag){
  const phase=pose*(2.65+1.5*pose/stageSeconds)+e.group.j*2.47;
  if(e.dynamic==='piston'){e.y=-1.68*smoothUnit((cos(phase)+.45)/.88);e.open=e.y< -1.53}
  else e.y=2.65*max(0,sin(phase))**2
 }
 if(titanPending?.e===e&&!titanProtected())titanLockPose(e)
}
function titanObserve(g,motion){
 if(pilotId!=='titan'||g.titanPaid||!Number.isInteger(g.j)||g.challenge||g.neck||g.cleared)return;
 const d=g.x-travel;
 if(d< -5||d>max(12,motion*.90))return;
 if((titanProtected()||titanMoveMode>=0)&&d<max(7,motion*(titanMoveMode>=0?.86:.56)))g.titanNoRing=true;
 if(d>=-2.5)g.titanSaw=true
}
function titanAccount(){
 if(pilotId!=='titan')return;
 for(const g of safeLine){
  if(!g.titanSaw||g.titanPaid||travel-g.x<3.1)continue;
  if(rows.some(e=>e.group===g&&!e.pickup&&!e.gone&&e.x+2.6>=travel))continue;
  g.titanPaid=true;
  if(titanRing||!g.scored||g.failed||g.hit||g.titanNoRing||titanProtected()||titanMoveMode>=0)continue;
  if(++titanEarn>=4){titanRing=1;titanEarn=0;say('蓄势环已补满',.66);powerHUD()}
 }
}
function initTitanPointer(){
 const b=$('#skill');
 b.addEventListener('pointerdown',e=>{
  if(pilotId!=='titan'||state!=='play'||e.button!==0)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(titanFinger)return;
  titanFinger={id:e.pointerId,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId)
 },true);
 b.addEventListener('pointerup',e=>{
  if(titanFinger?.id!==e.pointerId)return;
  const f=titanFinger;titanFinger=null;
  e.preventDefault();e.stopImmediatePropagation();
  if(pilotId!=='titan'||state!=='play')return;
  const x=e.clientX-f.x,y=e.clientY-f.y;
  if(abs(x)>=18&&abs(x)>abs(y)*1.15)titanCycle(x>0?1:-1);
  else if(abs(x)<14&&abs(y)<14)titanBegin()
 },true);
 const clear=e=>{if(titanFinger?.id===e.pointerId)titanFinger=null};
 b.addEventListener('pointercancel',clear,true);b.addEventListener('lostpointercapture',clear,true)
}
function pilotOnOpenRoad(){return !activeRide&&!roofFall&&!glideUnavailable()&&!inGallery(travel,5)&&!skySection(travel,2)}
function cowWingAllowed(){
 return !activeRide&&!roofFall&&!glideUnavailable()&&!skySection(travel,2)&&!inGallery(travel,3)&&!shoesActive()&&!shield&&!boost&&!windTime&&!atCorner()&&
  !diversions.some(d=>!d.done&&travel>=d.x-3&&travel<d.x+d.len)
}
function cowCanSoftenJump(){
 return pilotNaturalJump&&cowWingAllowed()&&!second&&!glide&&!cowSkimArc&&jumpPower===1&&jumping<jumpDuration()*.955
}
function cowLowSurface(e){
 return !e.dynamic&&!e.challenge&&!e.ride&&!e.group?.challenge&&!e.group?.neck&&cowWingAllowed()&&
  (e.type==='pool'||e.type==='gap'||e.type==='stone'||e.type==='leaves'||e.type==='bump')
}
function cowObstacleHeight(e){
 if(pilotId!=='cow'||cowLowSurface(e))return height;
 if(cowSkimArc)return 0;
 if(jumping&&pilotAirSeconds>0&&!drop&&jumpPower===1&&!second){
  // For higher obstacles, compare with the no-wing arc at this same real time.
  const q=clamp((jumping+pilotAirSeconds)/jumpDuration());
  return min(height,firstJumpHeight(q,false,1))
 }
 return height
}
function pilotCanSkill(){
 if(pilotId==='titan')return titanCanSkill();
 if(!pilotInfo()||state!=='play'||elapsed<introEnd||pilotCD>0||inv>0||pilotActive>0)return false;
 return pilotId==='cow'&&cowWingAllowed()&&!drop&&!crouching&&duck<.55&&(!jumping||cowCanSoftenJump())
}
function pilotUseSkill(){
 if(pilotId==='titan')return titanBegin();
 if(!pilotCanSkill())return;
 const p=livePilot(),air=!!jumping;
 pilotAirSeconds=pilotAirMeters=0;
 if(!air){
  launch(true);
  cowSkimArc=true;jumpPower=1/3;jumpTimeScale=.58/.61;
  // Takeoff starts on this press; the ordinary arc takes over on the next tick.
  jumping=.025;height=firstJumpHeight(jumping/.58,false,jumpPower)
 }
 cowWingMode=air?2:1;pilotActive=air?1.24:.70;pilotCD=p.cooldown;pilotWing=max(pilotWing,.72);
 say(air?'展翼滑行 · ↓ 收翼落地':'贴地掠过 · 水坑、裂缝、碎石',1.25);
 burst(1,11);sfx('skill',1);powerHUD()
}
function pilotReset(keepCD=false){
 titanReset(keepCD);
 if(!keepCD)pilotCD=0;
 pilotActive=pilotLanding=pilotMove=pilotAssist=pilotWing=pilotLandingDamp=pilotAirSeconds=pilotAirMeters=pilotFXTime=cowWingMode=0;
 pilotSpent=pilotNaturalJump=cowSkimArc=false
}
function clockTimeText(seconds){return (Math.round(seconds*10)/10)+' 秒'}
function applyClockRelief(seconds,label){
 let before,after,other=0;
 if(pilotInfo()){
  before=pilotCD;pilotCD=max(0,before-seconds);after=pilotCD
 }else{
  before=cds[form];
  for(let i=0;i<cds.length;i++){
   const value=cds[i];cds[i]=max(0,value-seconds);
   if(i!==form)other=max(other,value-cds[i])
  }
  after=cds[form]
 }
 const total=before-after;
 powerHUD();const ready=pilotId==='titan'?titanCanSkill():!($('#skill')?.disabled);
 if(total>=.095)say(label+' · 冷却 −'+clockTimeText(total)+(after>1e-8?'':(ready?' · 技能就绪':' · 冷却已结束')),.8);
 else if(total>1e-8)say(label+' · '+(ready?'技能就绪':'冷却已结束'),.8);
 else say(label+' · '+(ready?'技能已就绪':'当前无冷却')+(other>=.095?'（其他形态最多 −'+clockTimeText(other)+'）':other>1e-8?'（其他形态冷却已结束）':''),.8)
}
function pilotUpdate(dt){
 if(!pilotInfo())return;
 pilotCD=max(0,pilotCD-dt);pilotLanding=max(0,pilotLanding-dt);
 pilotActive=max(0,pilotActive-dt);pilotMove=max(0,pilotMove-dt);pilotAssist=max(0,pilotAssist-dt);
 pilotLandingDamp=max(0,pilotLandingDamp-dt);pilotFXTime=max(0,pilotFXTime-dt);
 if(pilotId==='titan'){titanTick(dt);return}
 if(!cowWingAllowed()||drop||crouching){pilotActive=pilotMove=0}
 if(!pilotActive)cowWingMode=0;
 pilotWing=clamp(pilotWing+(pilotActive?1/.105:-1/.17)*dt)
}
function pilotBeforeJump(silent=false){
 pilotNaturalJump=!!pilotInfo()&&(!silent||pilotId!=='cow')&&pilotOnOpenRoad()&&!shoesActive()&&!inv;
 if(pilotId!=='cow')return;
 cowSkimArc=false;pilotAirSeconds=pilotAirMeters=0;
 if(pilotActive)cowWingMode=pilotActive=0
}
function pilotLanded(){
 const normal=pilotNaturalJump&&!drop&&pilotOnOpenRoad()&&!shoesActive()&&jumpPower===1&&!inv;
 if(pilotId==='cow'){
  if(normal){pilotLanding=.55;pilotLandingDamp=pilotActive?.35:.25}
  cowWingMode=pilotActive=0;cowSkimArc=false
 }
 pilotNaturalJump=false
}
function pilotRebound(base){return base*(1-pilotLandingDamp)}
function pilotJumpFactor(dt){
 if(pilotId!=='cow'||cowWingMode!==2||pilotActive<=0||!pilotNaturalJump||!cowWingAllowed()||jumpPower!==1||drop||dt<=0||jumping<jumpDuration()*.72)return 1;
 // Slow the last portion of the existing descent. No extra apex or second jump.
 const speed=max(1,roadSpeed()),remain=min(.40-pilotAirSeconds,(9-pilotAirMeters)/speed);
 if(remain<=1e-9)return 1;
 const slow=min(dt*.83,remain);
 pilotAirSeconds+=slow;pilotAirMeters+=slow*speed;
 return 1-slow/dt
}
function pilotCancelDrop(){
 pilotNaturalJump=false;
 if(pilotId==='cow'){pilotActive=pilotMove=pilotLanding=cowWingMode=0;pilotWing=0}
}
function pilotMoved(){
 if(!pilotOnOpenRoad()||inv)return;
 if(pilotId==='cow'&&pilotLanding&&!pilotActive){pilotMove=.28;pilotLanding=0}
}
function pilotHandling(){
 if(pilotId==='cow')return pilotActive?cowWingMode===2?1.22:1.15:pilotMove?1.12:1;
 return 1
}
function pilotLean(){return pilotId==='cow'&&pilotActive?.76:1}
function pilotCollision(){if(pilotId==='titan')titanCancel();pilotNaturalJump=false;if(pilotId==='cow'){pilotActive=pilotLanding=pilotMove=cowWingMode=0;pilotWing=0}}
function pilotHUD(){
 const p=livePilot(),skill=$('#skill');
 if(pilotId==='titan'){
  show('#switcher',false);show('#deck',state==='play');skill.disabled=false;
  const can=titanCanSkill(),hint=titanModes(titanRunTier).length>1?' · 滑动/Q切式':'';
  skill.dataset.gravity='1';skill.setAttribute('aria-label',p.active+'：'+p.description+hint);
  skill.classList.toggle('gravity-wait',!can);skill.setAttribute('aria-description',can?'可施放':titanPending?'等待开窗':'冷却或条件未就绪，可切换招式');
  $('#deck').style.setProperty('--accent',p.color);label('#skill b',p.active);label('#skill i',pilotCD?Math.ceil(pilotCD)+'s':titanRing?'◆':titanEarn+'/4');
  skill.style.setProperty('--fill',Math.round(360*clamp(1-pilotCD/p.cooldown))+'deg');
  const msg='蓄势环 '+(titanRing?'1/1':titanEarn+'/4组')+(titanPending?' · 等待开窗':pilotActive?' · '+titanStages[titanMoveMode]?.[1]:hint);
  show('#powerStatus',true);label('#powerStatus',msg);return
 }
 delete skill.dataset.gravity;skill.classList.remove('gravity-wait');skill.removeAttribute('aria-description');
 show('#switcher',false);show('#deck',state==='play');
 const hot=pilotActive&&cowWingMode>0,air=jumping&&!cowSkimArc;
 skill.disabled=!pilotCanSkill();skill.setAttribute('aria-label',p.active+'：'+p.description);
 $('#deck').style.setProperty('--accent',p.color);label('#skill b',hot?cowWingMode===1?'掠地中':'滑翔中':air?'展翼滑行':'贴地掠过');
 label('#skill i',pilotCD?Math.ceil(pilotCD)+'s':!pilotCanSkill()?'暂不可用':p.icon);
 skill.style.setProperty('--fill',Math.round(360*clamp(1-pilotCD/p.cooldown))+'deg');
 let buf=hot?(cowWingMode===1?'低跃掠过 · ↓ 收翼':'空中找线 · ↓ 收翼')+' · '+max(0,(jumpDuration()-jumping)+(cowWingMode===2?cowGlideLeft():0)).toFixed(1)+'s':pilotLanding||pilotMove?'稳蹄 · 首次变道更稳':pilotCanSkill()?air?'空中按技能 · 延缓下落':'地面按技能 · 立即低跃':'';
 if(pilotLabMode&&cowLabPoolX&&!hot&&!pilotCD){const eta=(cowLabPoolX-travel)/max(1,roadSpeed());if(eta>-.09)buf=eta<=.42&&eta>=.12?'现在按 E / 技能 · 掠过水坑':'前方水坑 · 等「现在按」';}
 show('#powerStatus',!!buf);label('#powerStatus',buf)
}
function xyzPilot(a){return [a[0],a[2],-a[1]]}
const pilotIds=new Set(['body','halo','leftWing','rightWing','leftGlove','leftCuff','rightGlove','rightCuff',...Array.from({length:6},(_,i)=>'gem'+(i+1)),...['left','right'].flatMap(s=>['UpperArm','Forearm','Hand','Thigh','Shin','Foot','Arm','Leg'].map(t=>s+t))]);
function compilePilot(id,a){
 if(!a||a.version!==1||a.id!==id||!Array.isArray(a.parts)||a.parts.length>28||!Array.isArray(a.materials)||!a.materials.length||a.materials.length>96)throw Error('角色模型格式不符');
 const colors=a.materials.map(m=>{
  const valid=c=>Array.isArray(c)&&c.length===3&&c.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
  if(!valid(m?.c))throw Error('角色配色无效');
  return {base:m.c,active:valid(m.activeColor)?m.activeColor:m.c,k:[0,1,2,15,17].includes(m.k)?m.k:0}
 });
 let total=0;const built=new Map();
 for(const p of a.parts){
  if(!pilotIds.has(p?.id)||built.has(p.id)||!Array.isArray(p.p)||p.p.length%3||!Array.isArray(p.t)||p.t.length%3||!Array.isArray(p.m)||p.m.length!==p.t.length/3||!p.t.length||p.p.length>96000)throw Error('角色分件无效');
  total+=p.m.length;if(total>22000)throw Error('角色网格过大');
  if(p.p.some(x=>!Number.isFinite(x)||abs(x)>4)||p.t.some(i=>!Number.isInteger(i)||i<0||i>=p.p.length/3)||p.m.some(i=>!Number.isInteger(i)||i<0||i>=colors.length))throw Error('角色网格索引无效');
  const bp=[];for(let i=0;i<p.p.length;i+=3)bp.push(xyzPilot(p.p.slice(i,i+3)));
  const joints=p.j?.length===2&&p.j.every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&abs(x)<4))?p.j.map(xyzPilot):null;
  const emit=active=>batch(()=>{
   for(let i=0;i<p.t.length;i+=3){
    const ma=colors[p.m[i/3]],c=active?ma.active:ma.base;
    face(bp[p.t[i]],bp[p.t[i+1]],bp[p.t[i+2]],null,c,ma.k)
   }
  });
  const base=emit(false),alt=p.m.some(i=>colors[i].active!==colors[i].base)?emit(true):base;
  built.set(p.id,{base,alt,joints})
 }
 if(!built.has('body'))throw Error('角色主体缺失');
 return built
}
async function fetchPilot(id){
 const slot=pilotKeys.indexOf(id);
 if(slot<0)throw Error('角色不存在');
 if(pilotModels.has(id))return pilotModels.get(id);
 if(!pilotWaiting.has(id)){
  const work=(async()=>{
   let body=PILOT_ART_GZIP[slot];
   if(!body&&typeof window.veloAssets?.pilot==='function')body=await window.veloAssets.pilot(slot);
   if(!body||typeof DecompressionStream!=='function')throw Error('角色资源尚不可用');
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(body):Uint8Array.from(atob(body),x=>x.charCodeAt(0));
   if(!bytes.length||bytes.length>3400000)throw Error('角色资源体积无效');
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   const a=JSON.parse(await new Response(stream).text());
   const model=compilePilot(id,a);pilotModels.set(id,model);return model
  })().finally(()=>pilotWaiting.delete(id));
  pilotWaiting.set(id,work)
 }
 return pilotWaiting.get(id)
}
async function choosePilot(id,{keepOpen=false}={}){
 if(state!=='home'||graphicsLost||id&&!Object.hasOwn(pilotDefs,id))return false;
 const serial=++pilotChoice;
 if(id){
  if(pilotText)pilotText.textContent='正在加载 '+pilotDefs[id].name+'…';
  try{await fetchPilot(id)}catch{
   if(serial===pilotChoice&&pilotText)pilotText.textContent='角色暂不可用，当前角色仍可游玩 · 再试一次';
   return false
  }
 }
 if(serial!==pilotChoice||state!=='home'||graphicsLost)return false;
 pilotId=id;pilotMusicRoleChanged();if(id)restoredPilot=id;pilotReset();save('Pilot1',id);form=id?0:defaultForm;
 updatePilotMenu();style();if(!keepOpen)pilotDialog?.close();forcePaint=true;
 return true
}
function syncPilotSkinButton(){
 const b=$('#style');
 if(!b)return;
 b.hidden=pilotId==='cow';
 const drill=$('#cowSkimLab');if(drill)drill.hidden=pilotId!=='cow';
 if(pilotId==='titan'){
  const skin=titanStages[titanSkin][0];b.dataset.pilotSkin='titan';
  b.querySelector('span').textContent=skin.split(' · ')[0];
  b.setAttribute('aria-label','选择'+pilotDefs.titan.name+'皮肤，当前'+skin);
  $('#chip').style.background='#e9c486'
 }else{
  if(b.dataset.pilotSkin){delete b.dataset.pilotSkin;b.setAttribute('aria-label','形态馆')}
 }
}
function updatePilotMenu(){
 if(!pilotButton)return;
 pilotButton.textContent='角色 · '+(pilotInfo()?.name||'奶鹕')+' ›';
 syncPilotSkinButton();if(state==='home')refreshMenu();
 if(pilotText)pilotText.textContent=''
}
function initPilots(){
 const faces={"pelican":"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","cow":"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","titan":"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"};
 $('#atlas').insertAdjacentHTML('afterend',`
 <dialog id="pilotAtlas" aria-labelledby="pilotTitle">
  <header class="pilot-head"><h2 id="pilotTitle">选择车手</h2><button id="closePilot" type="button">返回</button></header>
  <div class="pilot-body">
   <div id="pilotOptions" role="group" aria-label="车手"></div>
   <section class="pilot-detail" id="pilotDetail" aria-labelledby="pilotDetailName" hidden><h3 id="pilotDetailName"></h3><p id="pilotActiveInfo"></p><p id="pilotPassiveInfo" hidden></p></section>
   <p id="pilotText" role="status"></p>
  </div>
 </dialog>
 <dialog id="titanSkinAtlas" aria-labelledby="pilotSkinHeading">
  <header class="pilot-head"><h2 id="pilotSkinHeading"></h2><button id="closeTitanSkins" type="button">返回</button></header>
  <div class="pilot-body">
   <p id="titanGoal"></p>
   <div id="titanSkins" role="group" aria-label="成就皮肤"></div>
   <section class="pilot-detail" id="titanSkinDetail" aria-labelledby="titanSkinDetailName" hidden><h3 id="titanSkinDetailName"></h3><p id="titanSkinDetailText"></p></section>
   <details class="pilot-tuning" id="pilotTuning"><summary>赛前调校</summary><label id="titanTuneLabel">当前搭配 <select id="titanTune"></select></label><p id="titanTuneText"></p></details>
   <p id="titanSkinStatus" role="status"></p>
  </div>
 </dialog>`);
 $('#stages').insertAdjacentHTML('beforeend','<button id="pilotButton" type="button" aria-label="选择车手"></button>');
 pilotButton=$('#pilotButton');pilotDialog=$('#pilotAtlas');pilotText=$('#pilotText');
 const titles={'':{name:'奶鹕'},...pilotDefs},box=$('#pilotOptions'),note=$('#pilotDetail'),active=$('#pilotActiveInfo'),passive=$('#pilotPassiveInfo');
 const skinButton=$('#style'),skinDialog=$('#titanSkinAtlas'),skins=$('#titanSkins'),skinNote=$('#titanSkinDetail'),tuning=$('#pilotTuning');
 let heroDetail=false,skinDetail='',pending=false,attempt=0;
 const noDialog=()=>!pilotDialog.open&&!skinDialog.open&&!$('#atlas').open&&!$('#logbook').open&&!$('#manual').open;
 const showDialog=(d,focus)=>{
  d.showModal();d.querySelector('.pilot-body').scrollTop=0;
  focus?.focus({preventScroll:true})
 };
 const compactScroll=(d,n)=>{
  requestAnimationFrame(()=>{if(d.open&&!n.hidden)n.scrollIntoView({block:'nearest',inline:'nearest'})})
 };
 function closeGestures(d,button,opener,reset){
  let outsideStart=null,outsideClick=false;
  const outside=e=>{
   if(e.target!==d)return false;
   const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom
  };
  const dismiss=()=>{if(!d.open)return;reset();d.close()};
  button.onclick=dismiss;
  d.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}},true);
  d.addEventListener('close',()=>{
   outsideStart=null;outsideClick=false;
   if(!opener.hidden&&!d.open)opener.focus({preventScroll:true})
  });
  d.addEventListener('pointerdown',e=>{
   outsideClick=false;outsideStart=e.isPrimary&&e.button===0&&outside(e)?e.pointerId:null
  },true);
  d.addEventListener('pointerup',e=>{outsideClick=outsideStart===e.pointerId&&outside(e);outsideStart=null},true);
  d.addEventListener('pointercancel',()=>{outsideStart=null;outsideClick=false},true);
  d.addEventListener('click',e=>{
   if(e.target!==d){outsideClick=false;return}
   const close=outsideClick&&outside(e);outsideClick=false;
   e.preventDefault();e.stopImmediatePropagation();if(close)dismiss()
  },true)
 }
 function syncHero(){
  for(const b of box.children){b.setAttribute('aria-pressed',String(b.dataset.pilot===pilotId));b.disabled=pending}
  note.hidden=!heroDetail;
  if(note.hidden)return;
  $('#pilotDetailName').textContent=titles[pilotId].name;
  passive.hidden=true;passive.textContent='';
  if(pilotId==='cow'){
   active.textContent=pilotDefs.cow.active+'：'+pilotDefs.cow.description+' 冷却 20 秒。';
   passive.textContent=pilotDefs.cow.passive+'：'+pilotDefs.cow.passiveText;passive.hidden=false
  }else if(pilotId==='titan'){
   const tune=titanStages[titanTune];
   active.textContent=tune[1]+'：'+tune[2]+' 冷却 '+tune[5]+' 秒。';
   passive.textContent='蓄势环：干净通过 4 组普通障碍补一环。';passive.hidden=false
  }else active.textContent='原版五形态：保留各形态的技能和解锁，骑行中可切换。'
 }
 function syncSkin(scroll=false){
  $('#pilotSkinHeading').textContent=pilotDefs.titan.name+'皮肤';
  paintTitanSkins();
  for(const b of skins.children){
   const i=Number(b.dataset.titanSkin);
   b.setAttribute('aria-label',titanStages[i][0]+(b.disabled?'，锁定：'+titanGoal(i):i===titanSkin?'，已选':''));
   b.querySelector('small').textContent=b.disabled?'未解锁':''
  }
     // Default selection is per visit; the live selector shares the same ring.
  skinNote.hidden=!skinDetail;
  if(!skinNote.hidden){
   const row=titanStages[skinDetail==='tune'?titanTune:titanSkin];
   if(skinDetail==='tune')tuning.insertAdjacentElement('afterend',skinNote);
   else skins.insertAdjacentElement('afterend',skinNote);
   $('#titanSkinDetailName').textContent=(skinDetail==='tune'?'当前调校':row[0])+' · '+row[1];
   $('#titanSkinDetailText').textContent=row[2];
   if(scroll)compactScroll(skinDialog,skinNote)
  }
 }
 for(const [id,p] of Object.entries(titles)){
  const b=document.createElement('button');b.type='button';b.dataset.pilot=id;b.setAttribute('aria-controls','pilotDetail');
  const portrait=document.createElement('img');portrait.src='data:image/webp;base64,'+faces[id||'pelican'];portrait.alt='';portrait.width=168;portrait.height=168;portrait.decoding='sync';portrait.draggable=false;
  const label=document.createElement('b');label.textContent=p.name;b.append(portrait,label);
  b.onclick=async()=>{
   if(pending)return;
   pilotText.textContent='';
   if(id===pilotId){heroDetail=true;syncHero();compactScroll(pilotDialog,note);return}
   pending=true;heroDetail=false;const current=++attempt;syncHero();
   const ok=await choosePilot(id,{keepOpen:true});
   if(current!==attempt||!pilotDialog.open)return;
   pending=false;heroDetail=ok;syncHero();
   if(ok){b.focus({preventScroll:true});compactScroll(pilotDialog,note)}
  };box.append(b)
 }
 readTitanSkin();initTitanPointer();
 for(const i of titanIds){const row=titanStages[i];
  const b=document.createElement('button');b.type='button';b.dataset.titanSkin=i;b.setAttribute('aria-controls','titanSkinDetail');
  const name=document.createElement('b');name.textContent=row[0];const lock=document.createElement('small');b.append(name,lock);
  b.title=i?titanGoal(i):'默认可用';
  b.onclick=()=>{if(chooseTitanSkin(i)){skinDetail='skin';syncSkin(true);refreshMenu()}};skins.append(b)
 }
 $('#titanTune').onchange=e=>{if(chooseTitanTune(+e.target.value)){skinDetail='tune';syncSkin(true);refreshMenu()}};
 closeGestures(pilotDialog,$('#closePilot'),pilotButton,()=>{
  pilotChoice++;attempt++;pending=false;heroDetail=false;note.hidden=true
 });
 closeGestures(skinDialog,$('#closeTitanSkins'),skinButton,()=>{
  skinDetail='';skinNote.hidden=true;tuning.open=false
 });
 pilotButton.onclick=()=>{
  if(state!=='home'||!noDialog())return;
  pilotChoice++;attempt++;heroDetail=false;pending=false;pilotText.textContent='';
  syncHero();showDialog(pilotDialog,box.querySelector('[aria-pressed="true"]'))
 };
 skinButton.onclick=()=>{
  if(state!=='home'||!noDialog())return;
  if(!pilotId){openBook(false);return}
  if(pilotId!=='titan')return;
  skinDetail='';skinNote.hidden=true;tuning.open=false;$('#titanSkinStatus').textContent='';
  syncSkin();showDialog(skinDialog,skins.querySelector('[aria-pressed="true"]'))
 };
 updatePilotMenu();
 const saved=pref('Pilot1','');restoredPilot=Object.hasOwn(pilotDefs,saved)?saved:'';
 if(restoredPilot){
  const serial=pilotChoice,role=restoredPilot;
  const restore=()=>{if(serial===pilotChoice&&state==='home'&&noDialog())void choosePilot(role)};
  if(PILOT_ART_GZIP.every(Boolean))setTimeout(restore,120);
  else if(typeof window.veloAssets?.pilotStatus==='function')void window.veloAssets.pilotStatus(pilotKeys.indexOf(role)).then(hit=>{if(hit)restore()}).catch(()=>{})
 }
 if(pilotIsLocal&&!pilotLabMode&&!pref('LegacyMedals2','')){
  skinDialog.querySelector('.pilot-body').insertAdjacentHTML('beforeend','<details class="pilot-import" id="pilotImportBox"><summary>迁移旧成绩</summary><label id="pilotImportLabel">选择旧版正式成绩 JSON <input type="file" id="pilotImport" accept="application/json,.json"></label></details>');
  $('#pilotImport').onchange=async e=>{
   const f=e.target.files?.[0];if(!f)return;
   try{if(f.size>128*1024||!pilotImportGrades(JSON.parse(await f.text())))throw Error('not official compatible data');
    $('#pilotImportBox').hidden=true;$('#titanSkinStatus').textContent='已迁移旧版最佳地图章。正式旧记录未修改。';readTitanSkin();syncSkin();refreshMenu()
   }catch{$('#titanSkinStatus').textContent='无法迁移：需要含正式完赛地图章的旧版 JSON，且只迁移一次。'}
   e.target.value=''
  }
 }
 if(pilotLabMode){
  $('#stages').insertAdjacentHTML('afterend','<div id="pilotLabControls"><button type="button" id="pilotLabBridge">大桥 · 入门短段</button><button type="button" id="pilotLabHard">大桥 · 闸臂测试</button><button type="button" id="cowSkimLab" hidden>海岸 · 牛来掠过水坑</button></div><small id="pilotLabInfo">本地固定样本 · 不写成长或个人纪录</small>');
  const spawn=which=>{pilotLabBridge=which;if(window.veloPilotMap)window.veloPilotMap(2);else{stage=2;start()}};
  $('#pilotLabBridge').onclick=()=>spawn(1);$('#pilotLabHard').onclick=()=>spawn(2);
   const cowDrill=$('#cowSkimLab');cowDrill.hidden=pilotId!=='cow';
   cowDrill.onclick=()=>{if(pilotId!=='cow'||state!=='home')return;pilotLabBridge=3;if(window.veloPilotMap)window.veloPilotMap(0);else{stage=0;start()}};
 }
}

function pilotMenuDescription(){
 syncPilotSkinButton();
 const p=livePilot();if(!p)return false;
 $('#identity').innerHTML='<div><strong>被动</strong> '+(p.passiveText||p.passive)+'</div><div><strong>主动</strong> '+p.description+'</div><small>技能键 E · 冷却 '+p.cooldown+' 秒</small>';
 return true
}
const pilotRestInv=M(rz(.066),tr(.211,-.759,0));
function pilotPiece(x){return pilotId==='cow'&&pilotActive?x.alt:x.base}
function pilotBody(parts,root){
 const mesh=pilotModel();
 if(!mesh){parts.push([rider,root]);return}
 const matrix=M(root,pilotRestInv);
 parts.push([pilotPiece(mesh.get('body')),matrix]);
 if(pilotId==='cow'&&(pilotActive||pilotWing>.03)){
  for(const side of ['left','right']){
   const wing=mesh.get(side+'Wing');if(!wing)continue;
   const at=wing.joints?.[0]||[0,1.15,side==='left'?-.2:.2];
   const sign=side==='left'?-1:1,open=smoothUnit(pilotWing||.08);
   const wave=sign*((1-open)*1.10+.055*sin(clock*18)*open),sweep=sign*(1-open)*.71;
   parts.push([pilotPiece(wing),M(matrix,tr(...at),ry(sweep),rx(wave),tr(...mul(at,-1)))])
  }
  const halo=mesh.get('halo');
  if(halo&&pilotWing>.55)parts.push([pilotPiece(halo),M(matrix,tr(0,.018*sin(clock*5.7),0))])
 }
}
function pilotFirstPerson(mesh){
 const body=pilotModel()?.get('body');return mesh===rider||!!body&&(mesh===body.base||mesh===body.alt)
}
function pilotBoneFrame(y){
 const x=unit(cross(y,abs(dot(y,Z))>.94?X:Z));return [x,y,cross(x,y)]
}
function pilotBone(part,a,b){
 const rest=part.joints;if(!rest)return null;
 const x=sub(rest[1],rest[0]),y=sub(b,a),old=len(x),now=len(y);
 if(old<.01||now<.01)return null;
 const f=pilotBoneFrame(mul(x,1/old)),g=pilotBoneFrame(mul(y,1/now));
 const from=basis([f[0][0],f[1][0],f[2][0]],[f[0][1],f[1][1],f[2][1]],[f[0][2],f[1][2],f[2][2]]);
 return M(basis(g[0],mul(g[1],clamp(now/old,.57,1.68)),g[2],a),from,tr(...mul(rest[0],-1)))
}
function pilotAttach(parts,part,a,b){
 if(!part)return false;const pose=pilotBone(part,a,b);if(!pose)return false;
 parts.push([pilotPiece(part),pose]);return true
}
function pilotLimb(parts,s,kind,a,k,b,end,nativePose,nativeMesh){
 const mesh=pilotModel(),prefix=s<0?'left':'right',arm=kind==='arm';
 if(arm&&pilotId==='cow')end=tf(nativePose,O);
 const up=mesh?.get(prefix+(arm?'UpperArm':'Thigh')),down=mesh?.get(prefix+(arm?'Forearm':'Shin')),whole=mesh?.get(prefix+(arm?'Arm':'Leg'));
 let attached=false;
 if(up&&down&&pilotBone(up,a,k)&&pilotBone(down,k,b)){
  pilotAttach(parts,up,a,k);pilotAttach(parts,down,k,b);attached=true
 }else if(whole)attached=pilotAttach(parts,whole,a,b);
 if(!attached)limb(a,k,b,arm,s);
 let glove=false;
 if(arm&&titanTier()>0){
  pilotAttach(parts,mesh?.get(prefix+'Cuff'),k,b);
  glove=pilotAttach(parts,mesh?.get(prefix+'Glove'),b,end);
  if(glove&&s<0&&titanTier()===7)for(let i=1;i<=6;i++)pilotAttach(parts,mesh?.get('gem'+i),b,end)
 }
 if(!glove&&!pilotAttach(parts,mesh?.get(prefix+(arm?'Hand':'Foot')),b,end))parts.push([nativeMesh,nativePose])
}
const pilotPulse=[0xc495ff,0xd7acff,0x955eff,0x6cbaff,0xfb685e,0xffae5a,0x71e3a3,0xfad47d].map(c=>batch(()=>{
 under(rx(P/2),()=>ring(O,.75,.028,c,15,38,5))
}));
const cowLandingMark=batch(()=>{
 under(rx(P/2),()=>ring(O,.53,.042,0xffc772,15,36,5));
 box([0,.001,-.48],[.38,.006,.035],0xffe5b0,15);box([0,.001,.48],[.38,.006,.035],0xffe5b0,15)
});
function cowGlideLeft(){
 if(cowWingMode!==2||!cowWingAllowed())return 0;
 let speed=max(1,roadSpeed()),remaining=max(0,jumpDuration()-max(jumping,jumpDuration()*.72));
 return max(0,min(.40-pilotAirSeconds,(9-pilotAirMeters)/speed,remaining*.83/.17))
}
function pilotFX(bike){
 if(pilotId==='cow'&&state==='play'&&pilotActive&&jumping&&!drop&&cowWingAllowed()){
  const time=max(0,jumpDuration()-jumping)+cowGlideLeft(),ahead=clamp(time*roadSpeed(),0,59),at=travel+ahead;
  const track=mix(lane,to*2.7,clamp(time*10));
  draw(cowLandingMark,M(onRoad(at,track),tr(0,.055,0),rz(Math.atan(incline(at)))))
 }
 if(!pilotFXTime||state==='home')return;
 const p=.83+.16*(1-pilotFXTime/.28);
 draw(pilotPulse[titanSelectedTune()],M(bike,tr(-.25,.15,0),ry(clock*.8),scale(p,p,p)))
}
