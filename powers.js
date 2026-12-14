const abilities=[
 ['能量护罩','连击额外得分 · 展开 5 秒前盾',24,'#73edff','⬡'],
 ['滞空滑翔','轻盈二段跳 · 滑翔滞空 2 秒',20,'#c39aff','⇈'],
 ['闪耀领域','吸附地面星章 · 7 秒全道地面吸附与无敌',22,'#ffdc5a','✦'],
 ['烈焰火球','碰撞后恢复更快 · 火球清场',25,'#ff7357','»'],
 ['暗影虚化','极速换道、快跳 · 5 秒连续穿过车辆和路障',27,'#c9caff','◈']
];
let defaultForm=0,cds=[0,0,0,0,0],shieldTime=0,lightMeter=0,glory=0,smash=0,phase=0,airReady=false,second=false,jumpBase=0,glide=0,flare=0,turnStreak=0,bends=[],lastMed=-100,lag=0;
let halfCD=0,fireStart=0,fireLane=0,fireDeck=null,lightRush=0,airy=false;
function resetAbilities(){
 halfCD=lightRush=fireStart=fireLane=0;fireDeck=null;airy=false;
 form=defaultForm;cds.fill(0);shieldTime=lightMeter=glory=smash=phase=jumpBase=glide=flare=turnStreak=lag=0;
 bends=[];lastMed=-100;queuedGlide=airReady=second=false;closeWheel();$('#deck').hidden=true;style()
}
function addLight(n){if(form!==2||glory||lightMeter>=100)return;let old=lightMeter;lightMeter=min(100,lightMeter+n);if(floor(old/25)<floor(lightMeter/25)){lightRush=1.3;burst(3,8)}}
function updateAbilities(dt){
 halfCD=max(0,halfCD-dt);lightRush=max(0,lightRush-dt);
 let firing=smash>0;
 for(let i=0;i<5;i++)cds[i]=max(0,cds[i]-dt);
 shieldTime=max(0,shieldTime-dt);shield=shieldTime>0;
 glory=max(0,glory-dt);phase=max(0,phase-dt);smash=max(0,smash-dt);flare=max(0,flare-dt);lag=max(0,lag-dt);
 glide=max(0,glide-dt);addLight(dt*4);
 if(firing){burnRoad();if(!smash)fireDeck=null}
}
function raiseShield(){shield=true;shieldTime=5;burst(1,14);sfx('shield');say('护盾 · 5 秒',.75)}
function glideUnavailable(){return flightActive()||droppingFlight||isFlying()}
function useSkill(){
 if(state!=='play'||cds[form]>0)return;
 if(form===0&&shield)return say('前盾已开启');
 if(form===1&&glideUnavailable())return say('飞行中 · 落地后可滑翔');
 if(form===2&&lightMeter<100)return say('光路能量不足');
 cds[form]=abilities[form][2];
 if(form===0)raiseShield();
 if(form===1){
  if(drop||crouching){queuedGlide=true;say('俯身结束后滑翔')}
  else{if(!jumping&&!roofFall)launch(true);beginGlide()}
 }
 if(form===2){lightMeter=0;glory=7;damage=lag=0;say('闪耀领域 · 无敌 7 秒')}
 if(form===3){
  smash=.52;fireStart=travel;fireLane=lane;
  fireDeck=activeRide?.kind==='sky'&&activeRide.landed?activeRide:null;
  burnRoad();sfx('fire');say('烈焰火球 · 全道清障')
 }
 if(form===4){phase=5;say('虚化 5 秒')}
 flare=.38;burst([1,5,3,0,5][form],15);sfx('skill',form);powerHUD()
}
function changeForm(i){
 if(!owns(i)||state!=='play'||form===i)return;
 airReady=i===1&&!!jumping&&!second&&!drop;
 form=i;refreshChallenges();flare=.42;closeWheel();burst([1,5,3,0,5][i],15);sfx('transform',i);say(palettes[i][0]+' · '+abilities[i][0],.82);powerHUD()
}
function closeWheel(){clearSelector();$('#choices').hidden=true;$('#switcher').setAttribute('aria-expanded','false')}
const headsUp=new Map();
function el(id){
 if(!headsUp.has(id))headsUp.set(id,$(id));
 return headsUp.get(id)
}
function label(id,value){
 const e=el(id),s=String(value);if(e.textContent!==s)e.textContent=s
}
function show(id,visible){const e=el(id);if(e.hidden===visible)e.hidden=!visible}
let lastForm=-1,lastProgress=-1;
function powerHUD(){
 show('#switcher',journey.owned.length>1);
 let [name,desc,total,color,icon]=abilities[form],wait=cds[form],lit=form===2&&lightMeter<100;
 show('#deck',state==='play');
 let skill=el('#skill'),toggle=el('#switcher'),flying=form===1&&glideUnavailable(),locked=wait>0||lit||flying||(form===0&&shield);
 if(lastForm!==form){
  lastForm=form;el('#deck').style.setProperty('--accent',color);
  label('#skill b',name);label('#switcher b',palettes[form][0]);skill.setAttribute('aria-label',desc)
 }
 label('#skill i',wait?Math.ceil(wait)+'s':lit?floor(lightMeter)+'%':flying?'飞行中':icon);
 let progress=Math.round((wait?1-wait/total:lit?lightMeter/100:1)*360);
 if(progress!==lastProgress){skill.style.setProperty('--fill',progress+'deg');lastProgress=progress}
 label('#switcher i',$('#choices').hidden?'⇄':'×');
 if(skill.disabled!==locked)skill.disabled=locked;
 let status=glory?'无敌 '+glory.toFixed(1)+'s':smash?'烈焰火球':phase?'虚化 '+phase.toFixed(1)+'s':glide?'滑翔 '+glide.toFixed(1)+'s':form===3?'快速恢复':form===1&&airReady?'可二段跳':form===2?'光能 '+floor(lightMeter)+'%':'';
 show('#powerStatus',!!status);label('#powerStatus',status);
}
for(let i=0;i<5;i++){
 const b=document.createElement('button');b.innerHTML='<i style="color:'+abilities[i][3]+'">'+abilities[i][4]+'</i> '+palettes[i][0]+' <small>'+abilities[i][0]+'</small>';
 b.dataset.form=i;pressNow(b,()=>changeForm(i));$('#choices').appendChild(b)
}
function pressNow(button,activate){
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||state!=='play'||button.disabled)return;
  e.preventDefault();activate(e)
 });
 button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)activate()});
 button.oncontextmenu=e=>e.preventDefault()
}
let selectorTouch=null,hoverChoice=null,queuedGlide=false;
function clearSelector(){
 hoverChoice?.classList.remove('aim');hoverChoice=null;selectorTouch=null
}
const selector=$('#switcher');
pressNow(selector,e=>{
 if(state!=='play')return;
 let w=$('#choices');w.hidden=!w.hidden;$('#switcher').setAttribute('aria-expanded',String(!w.hidden));
 $$('#choices button').forEach((b,i)=>{b.hidden=i===form||!owns(i);b.querySelector('small').textContent=cds[i]?Math.ceil(cds[i])+'s':abilities[i][0]})
 clearSelector();
 if(e&&!w.hidden){selectorTouch=e.pointerId;selector.setPointerCapture(e.pointerId)}
});
function trackChoice(e){
 if(e.pointerId!==selectorTouch||$('#choices').hidden)return;
 let choice=document.elementFromPoint(e.clientX,e.clientY)?.closest('#choices button');
 if(choice!==hoverChoice){hoverChoice?.classList.remove('aim');hoverChoice=choice;choice?.classList.add('aim')}
}
selector.onpointermove=trackChoice;
selector.onpointerup=e=>{
 if(e.pointerId!==selectorTouch)return;
 trackChoice(e);
 if(hoverChoice&&!$('#choices').hidden)changeForm(+hoverChoice.dataset.form);
 clearSelector()
};
selector.onpointercancel=()=>closeWheel();
selector.onlostpointercapture=e=>{if(e.pointerId===selectorTouch)clearSelector()};
pressNow($('#skill'),useSkill);
function phaseThrough(e){
 if(e.phased)return true;
 if(!phase||e.type==='gap')return false;
 // Finish passing the current object even if the timer expires inside it.
 e.phased=true;
 if(e.challenge?.owner===4){e.challenge.triggered=true;points+=180;cds[4]=max(0,cds[4]-3);say('暗影穿门 · 冷却减 3 秒',.8)}
 burst(5,9);return true
}
function tryPower(e){
 if(glory){e.gone=true;burst(3,10);return true}
 return false
}
const clearance={crate:.78,duck:2.43,pool:.16,jump:.425,log:.49,gap:.24,tall:1.84,
 wall:1.04,cone:.96,truck:2.67,rail:1.38,tire:1.62,pipe:2.36,flag:2.69};
const crest=batch(()=>{
 for(let k=0;k<3;k++){
  let y=.31+k*.61;
  box([0,y,0],[.69,.58,2.1],0x5325ae,1);
  for(let s of sides)box([-.36,y,s*.962],[.04,.57,.09],0xbd74ff,15);
  for(let s of sides)cyl([-.38,y-.14,.43*s],[-.38,y+.13,0],.066,0xffecff,15,7)
 }
});
const roller=batch(()=>{
 for(let j=-2;j<=2;j++){
  box([0,.72,j*.39],[.3,1.29,.35],j%2?0xff8721:0x26202a);
  ball([0,.14,j*.39],.14,black)
 }
 for(let s of sides)cyl([-.19,.58,s*.36],[-.19,.93,0],.066,white,15)
});
const truckMesh=batch(()=>{
 box([0,.98,0],[3.42,.52,1.94],0xff8b09);
 box([1.01,1.76,0],[1.49,1.35,1.91],0xffb51a);
 box([.93,1.98,0],[1.52,.66,1.94],0x173751);
 for(let s of sides){
  for(let i of sides)cyl([i*1.13,.43,s*.72],[i*1.13,.43,s*1.05],.435,black,0,16);
  box([-.84,1.55,s*.88],[1.95,.83,.16],0xe27916);
  ball([.98,2.52,s*.55],.143,0xff3d08,15)
 }
 for(let i=-3;i<=3;i++)box([-1.73,1.34,i*.26],[.12,1.23,.26],i%2?0xffd136:0x302330)
});
const overhead=[0,1].map(i=>batch(()=>{
 for(let s of sides)box([0,1.55,4.18*s],[.21,3.1,.22],chrome,2);
 if(i)cyl([0,2.02,-4.26],[0,2.02,4.26],.32,0x1452b9,1,16);
 else box([0,2.19,0],[.16,1,8.39],0x0754b7,15);
 for(let j=-3;j<=3;j++){
  if(i)cyl([0,2.02,j*1.27-.061],[0,2.02,j*1.27+.061],.34,0x00b8ff,15,13);
  for(let s of sides)cyl([-.37,2.2,j*1.23+.34*s],[-.37,1.92,j*1.23],.073,white,15)
 }
}));
const crack=batch(()=>{
 for(let j=-5;j<=5;j++){
  let x=.17*sin(j*5);
  box([x,.017,j*.242],[.73,.024,.25],0x10121f);
  for(let s of sides)box([x+s*.4,.034,j*.242],[.1,.02,.26],0xffad12,15)
 }
});
const debris=[0,1].map(i=>batch(()=>{
 for(let j=0;j<24;j++)ball([.65*sin(j*13),.058,cos(j*2.3)],[.15,i?.016:.088,.083],i?(j%2?0xe47818:0xffc03c):0x938680,0,6,4)
}));
const goldPath=batch(()=>{
 for(let s of sides)cyl([-.78,.028,.44*s],[.78,.028,.44*s],.041,0xffb21c,15,6);
 for(let s of sides)cyl([-.38,.03,.22*s],[0,.03,0],.039,0xffe050,15,6)
});
const barrierGlass=batch(()=>{
 for(let j=0;j<18;j++){
  let t=j/18,u=(j+1)/18;
  function pt(f,y){return [1.26-.45*(2*f-1)**2,y,(2*f-1)*1.11]}
  face(pt(t,.19),pt(t,2.03),pt(u,2.03),pt(u,.19),0x73faff,15);
 }
});
const barrierEdge=batch(()=>{
 for(let y of [.19,2.03])for(let j=-10;j<10;j++){
  let p=k=>[1.26-.45*(k/10)**2,y,k*.111];cyl(p(j),p(j+1),.021,0x54efff,15,6)
 }
 for(let s of sides)cyl([.81,.19,s*1.11],[.81,2.03,s*1.11],.026,0xa1ffff,15)
});
const tails=[0x56ffff,0xb47fff,0xffce19,0xff3910,0x7771ff].map(c=>batch(()=>{
 for(let s of sides)for(let j=0;j<3;j++)cyl([-.4,.32+j*.042,s*.19],[-1.68-j*.25,.13+j*.07,s*(.34+j*.075)],.029,c,15,6,.004)
}));
function paintedRoute(){
 if(!glory)return;
 let last={x:travel-12,route:lane/2.7};
 for(let g of safeLine){
  if(g.x<travel-5){last=g;continue}
  let end=min(travel+64,g.x);
  for(let d=max(last.x,travel);d<end;d+=1.53){
   let t=smoothUnit((d-last.x)/(g.x-last.x)*1.66-.33);
   draw(goldPath,onRoad(d,mix(last.route,g.route,t)*2.7))
  }
  last=g;if(end>=travel+64)break
 }
}
function expiryPulse(){
 if(state==='home')return 0;
 const flight=activityTime.flight||0;
 // Share one pulse when several effects end together.
 const warning=flight>0&&flight<=2.5||
  [magnet,shieldTime,boost,sprintTime,windTime,coreTime,activityTime.shoes].some(t=>t>0&&t<=1.2);
 return warning?.8*(.5-.5*cos(clock*T*2.3)):0
}
function drawPlayer(parts,bike){
 num('expiryGlow',expiryPulse());
 const paint=()=>{for(const [obj,m] of parts)if(cam!==4||obj!==rider)draw(obj,mm(bike,m),wire)};
 if(!phase){paint();num('expiryGlow',0);return}
 // Depth prepass prevents overlapping limbs from turning the suit opaque.
 gl.colorMask(false,false,false,false);paint();gl.colorMask(true,true,true,true);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 num('opacity',.44+.055*sin(clock*7)+.17*(1-smoothUnit(phase/.8)));
 paint();
 num('expiryGlow',0);num('opacity',1);gl.disable(gl.BLEND)
}
function suitFX(bike){
 if(state==='home')return;
 if(usesFlightPose())draw(tails[form],M(bike,tr(-.5,.5,0)));
 else if(flare||glide||smash||phase||glory||second||form===2&&lightMeter===100)draw(tails[glory?2:glide||second?1:form],bike);
 if(glory||form===2&&lightMeter===100)draw(halo,M(bike,tr(0,1,0),ry(clock*3)));
 if(!shield)return;
 draw(barrierEdge,bike);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 num('opacity',.125+.042*sin(clock*8)+.066*(shieldTime<1?sin(clock*23):0));draw(barrierGlass,bike);num('opacity',1);
 gl.depthMask(true);gl.disable(gl.BLEND)
}
const fireMesh=batch(()=>{
 ball([0,0,0],[1.16,.8,.8],0xff6714,15);
 for(let i=0;i<14;i++){
  let a=T*i/14,y=.74*cos(a),z=.74*sin(a);
  cyl([.32,y,z],[-2.7-.8*sin(5*a),y*.43,z*.43],.16,i%2?0xffdf42:0xff3610,15,8,.012)
 }
 for(let side of sides)cyl([0,0,0],[-1,0,4.2*side],.24,0xffb21c,15,9,.04)
});
function fireFront(){return fireStart+2+104*(1-smash/.52)}
function fireDebris(x,z,lift){
 for(let i=0;i<9;i++)bits.push({base:x,z,c:i%2?0:3,h:lift+.5,dx:6*cos(i*4),dz:4*sin(i*4),dy:2+i*.53,t:clock,i})
}
function burnRoad(){
 const front=fireFront();
 // Keep the projectile on its launch surface, even if the rider changes lanes or leaves the deck.
 if(fireDeck){
  for(const h of fireDeck.roofHazards){
   const x=fireDeck.x+h.d;
   if(h.gone||h.checked||x<fireStart-2.3||x>front)continue;
   h.gone=true;points+=35;fireDebris(x,h.k*2.7,roofHeight)
  }
  return
 }
 for(let e of rows){
  if(e.pickup||e.type==='end'||e.gone||e.toss!=null||e.x<fireStart-2.3||e.x>front)continue;
  e.gone=e.group.cleared=true;points+=35;
  if(e.challenge?.owner===3&&e.type==='crate'){e.challenge.burned=true;points+=90;cds[3]=max(0,cds[3]-4.5)}
  fireDebris(e.x,e.z,0)
 }
}
function drawFire(){
 if(!smash)return;
 let d=fireFront();
 if(fireDeck&&d>=fireDeck.x+fireDeck.len)return;
 draw(fireMesh,M(onRoad(d,fireLane*max(0,1-(d-fireStart)/12)),tr(0,1+(fireDeck?roofHeight:0),0),rx(.025*sin(clock*32))))
}
const halo=batch(()=>{
 for(let i=0;i<16;i++){
  let a=i*T/16;
  cyl([cos(a),.46*sin(2*a),sin(a)],[cos(a+.24),.46*sin(2*a+.48),sin(a+.24)],.029,0xffd626,15,6,.009)
 }
});
