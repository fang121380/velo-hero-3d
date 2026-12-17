// Three choices on an accepted corner. Bank, carry, or carry and catch
// the returning school with a downstroke. All timing uses simulation time.
let tide;
const returnEnd=.78,returnGoldStart=.20,returnGoldEnd=.48;
function resetTide(){
 tide={stars:0,fish:0,mult:1,banks:0,haul:0,big:0,chains:0,flash:0,feedback:'',
  lastMove:-10,from:0,turnBanks:0,waves:0,gold:0,wavePoints:0,cuts:0,seal:false,
  ripple:null,pending:null,splitAt:0,echo:null,lost:0,passed:0,bumps:0,misses:0}
}
resetTide();
const tideValue=()=>tide.fish*150*tide.mult;
const canCarry=g=>tide.mult<4&&(expedition.lesson||g.x+leg<lengthM-52);
const inGold=t=>t>=returnGoldStart&&t<=returnGoldEnd;
function tideSignal(text,notes){
 tide.feedback=text;tide.flash=clock+1.32;
 if(!muted&&audio&&!document.hidden&&notes)chord(notes,.076,.051)
}
function tideFish(n){
 if(tide.fish>=5||pilotLabBridge)return;
 tide.stars+=n;
 if(tide.stars<10)return;
 tide.stars-=10;tide.fish++;
 if(tide.fish===5)tide.stars=0;
 if((tide.fish===1||tide.fish===5)&&!tide.ripple)tideSignal(tide.fish===1?'衔到银鱼':'满载 5 尾',[659,880])
}
function tideLoss(){
 tide.ripple=tide.pending=null;
 if(expedition.lesson)return;
 if(!tide.fish){tide.stars=0;return}
 if(tide.seal){
  tide.seal=false;tideSignal('护鱼泡 · 保住鱼群',[698,523,784]);burst(1,12);return
 }
 tide.lost+=tide.fish;
 tide.fish=tide.stars=0;tide.mult=1;
 tideSignal('鱼群散开',[440,294])
}
function tideBank(turn=false){
 const value=tideValue();if(!value)return;
 if(turn)tide.turnBanks++;
 points+=value;tide.haul+=value;tide.banks++;
 if(tide.mult===4)tide.chains++;
 tide.big=max(tide.big,value);
 tideSignal('交鱼 +'+value,[523,659,784,1047]);
 tide.echo={t:clock,type:'bank',amount:value,count:tide.fish};
 burst(3,18,1.2);
 tide.fish=0;tide.mult=1;tide.seal=false;tide.ripple=null
}
function catchWave(age){
 if(!tide.ripple||age<0||age>returnEnd||!tide.fish)return false;
 const gold=inGold(age),bonus=gold?500:240;
 tide.waves++;tide.wavePoints+=bonus;points+=bonus;
 if(gold){tide.gold++;tide.seal=true}
 if(tide.fish<5)tide.fish++;
 if(tide.fish===5)tide.stars=0;
 tide.ripple=null;
 tide.echo={t:clock,type:gold?'gold':'wave',amount:bonus,count:tide.fish};
 tideSignal((gold?'金浪护鱼':'回潮拍浪')+' +'+bonus,gold?[587,740,880,1175,1480]:[523,784,1047]);
 if(!muted&&audio&&!document.hidden)sweep(430,2450,.33,.16);
 burst(gold?3:1,17,.5);
 return true
}
function waveInput(){
 if(tide.ripple)catchWave(clock-tide.ripple.t);
 else if(jumping&&!drop&&tide.fish){
  const g=atCorner();
  // A fast double swipe landing just before the gate is queued, with
  // ordinary (never gold) timing credit. It cannot auto-turn or arm twice.
  if(g?.accepted&&canCarry(g)&&(g.x-travel)/max(1,roadSpeed())<=.095)tide.pending=g
 }
}
function tideTurn(g){
 if(g.accepted)tide.passed++;else if(!g.landingGrace)tide.misses++;
 if(expedition.active&&!expedition.lesson)tide.splitAt=clock+returnEnd;
 if(!tide.fish||g.landingGrace&&!g.accepted)return;
 if(!g.accepted){
  if(!glory&&!inv)tideLoss();
  return
 }
 if((jumping&&!drop||tide.pending===g)&&canCarry(g)){
  tide.mult*=2;tide.ripple={t:clock,x:travel,side:g.dir};
  tideSignal('乘风 ×'+tide.mult,[587,880,1175]);burst(5,16,1.35);
  if(tide.pending===g)catchWave(0)
 }else tideBank(true);
 tide.pending=null
}
function tideTick(){
 if(tide.ripple&&clock-tide.ripple.t>returnEnd)tide.ripple=null;
 if(tide.splitAt&&clock>=tide.splitAt){gateSplit();tide.splitAt=0}
 if(tide.echo&&clock-tide.echo.t>1.16)tide.echo=null
}
function tideRecord(){
 if(pilotLabMode||expedition.active)return 0;
 const key='TideHaul1-'+stage;
 const old=Number(pref(key,0))||0;
 if(state==='win'&&tide.haul>old)save(key,tide.haul);
 return max(old,state==='win'?tide.haul:0)
}
function tideHud(){
 const g=atCorner(),air=flightActive()||droppingFlight||isFlying();
 const turn=g&&!air&&!pilotLabBridge;
 let cue=notice;
 const ripple=tide.ripple,age=ripple?clock-ripple.t:0;
 const gauge=el('#tideGauge');
 if(turn&&tide.fish){
  const eta=(g.x-travel)/max(1,roadSpeed());
  const ready=canCarry(g),locked=!!g.accepted;
  const jumpCue=eta<(form===4?.37:.44);
  if(!locked)cue=g.dir<0?'← 按左键转弯':'按右键转弯 →';
  if(!locked&&mobileGPU)cue=g.dir<0?'← 左滑转弯':'右滑转弯 →';
  if(locked)cue=!ready?'✓ 锁弯 · 交鱼 +'+tideValue():
   (jumping&&!drop||tide.pending)?'腾空 ×'+tide.mult*2+' · 过线后 ↓ 拍浪':
   jumpCue?'↑ 现在跳 ×'+tide.mult*2:'✓ 锁弯 · 平骑交鱼 / 起跳翻倍';
  cueClass=locked&&ready&&jumpCue?'now':'laneCue'
 }else if(!air&&!cue&&teaching&&elapsed<2.65)cue=mobileGPU?'左右滑换道　上滑跳　下滑俯身':'← → 换道　↑ 跳跃　↓ 俯身';
 else if(!air&&!cue&&teaching&&elapsed<5&&tide.fish)cue='每 10 星衔 1 尾鱼 · 转弯交鱼';
 if(ripple){
  cue=inGold(age)?'↓ 金区拍浪 · 护鱼':'↓ 下滑拍浪 · 瞄准金区';
  if(!mobileGPU&&!inGold(age))cue='↓ 拍浪 · 瞄准金区';
  cueClass=inGold(age)?'now':'laneCue'
 }
 const gaugeOn=!!ripple||!!(turn&&tide.fish&&g.accepted&&canCarry(g));
 show('#tideGauge',gaugeOn);
 if(gaugeOn){
  const p=ripple?age/returnEnd:1-clamp((g.x-travel)/max(1,roadSpeed())/cornerLeadTime());
  gauge.style.setProperty('--pos',(p*100).toFixed(1)+'%');
  gauge.classList.toggle('returning',!!ripple);
  gauge.classList.toggle('hit',!!ripple&&inGold(age))
 }
 const chip=el('#shoal'),flash=clock<tide.flash;
 const status=flash?tide.feedback:tide.fish?'银鱼 '+tide.fish+' ×'+tide.mult:'衔鱼 '+tide.stars+'/10';
 label('#catchText',status);
 const fill=(tide.fish===5?100:tide.stars*10)+'%';
 if(chip.style.getPropertyValue('--load')!==fill)chip.style.setProperty('--load',fill);
 chip.classList.toggle('gold',tide.mult>1);
 chip.classList.toggle('pulse',flash);
 chip.classList.toggle('sealed',tide.seal);
 show('#shoal',!pilotLabBridge);
 return cue
}
// Hand-built flying courier. Axis +X follows the road. Wing pivots sit on the shoulders.
const couriers=featherStyles.map(([,body,scarf,wing])=>{
 const bird=batch(()=>{
 ball([0,0,0],[.43,.24,.23],body,1,14,10);
 ball([.26,.16,0],[.15,.26,.145],body,1,12,8);
 ball([.34,.35,0],[.19,.178,.17],body,1,14,9);
 ball([.59,.24,0],[.27,.12,.126],0xff8433,1,12,8);
 cyl([.41,.32,0],[.91,.31,0],.115,0xffce46,1,10,.021);
 ball([.327,.467,0],[.18,.091,.183],scarf,1,12,6);
 ball([.465,.462,0],[.164,.029,.182],wing,1,10,5);
 box([-.31,.028,0],[.22,.24,.42],0xff9238,1);
 box([-.426,.052,0],[.012,.118,.204],0xfff4cc,1);
 for(const s of [-1,1]){
  ball([.385,.395,s*.15],.046,0x102549,1,8,6);
  cyl([-.29,.03,0],[-.62,.13,.12*s],.097,0x215083,1,8,.04);
  cyl([.225,.18,0],[-.43,.29,s*.085],.061,scarf,15,7,.023)
 }
});
const mailWing=batch(()=>{
 for(let j=0;j<5;j++){
  const x=.16-j*.083;
  cyl([x,0,0],[x-.18,.12,.49+j*.043],.089,body,1,8,.055);
  cyl([x-.18,.12,.49+j*.043],[x-.39,.09,.69+j*.044],.056,wing,1,8,.009)
 }
});
return [bird,mailWing]
});
const silverFish=batch(()=>{
 ball([0,0,0],[.155,.083,.072],0x5cf9fa,15,10,7);
 for(let s of [-1,1])cyl([-.09,0,0],[-.21,.067*s,0],.022,0xffbd37,15,7,.045);
 ball([.09,.025,.054],.018,0x12344c,1,7,5)
});
function drawMessenger(base,flap){
 const [body,wing]=couriers[postbook.feather];
 draw(body,base);
 for(const s of sides)draw(wing,M(base,tr(0,.08,.13*s),rx(-s*.64*flap),scale(1,1,s)))
}
function homeCourier(){
 if(homeManual)return;
 const flap=sin(clock*7);
 const base=M(place(pathAngle,lane),tr(-.84,1.52+.09*flap,-.8),ry(-.26),rz(.1*flap),scale(.52,.52,.52));
 drawMessenger(base,flap)
}
function drawCourier(){
 if(!tide.fish||state==='fall'||flightActive()||droppingFlight||activeRide||roofFall)return;
 const flap=sin(clock*10),dive=tide.ripple?sin(P*clamp((clock-tide.ripple.t)/returnEnd)):0;
 const y=2.09+.09*flap+height*.58-.85*dive;
 const base=M(onRoad(travel+.52+dive,lane-1.13-.23*dive),tr(0,y,0),ry(-.41),rz(-.35*dive),scale(.69,.69,.69));
 drawMessenger(base,flap);
 for(let j=0;j<tide.fish;j++){
  const a=clock*4+j*1.25;
  draw(silverFish,M(base,tr(-.47-.31*j,-.16+.11*sin(a),.16*cos(a)),ry(.4*sin(a))))
 }
 if(tide.seal)draw(turnRing,M(base,scale(.77,.77,.77)))
}
// Quayside light buoys and a semicircle of flying fish mark the scoring line.
// No collision geometry. Only the side posts remain when riding through it.
const portLights=[0x22ffd7,0xffca37].map(tint=>batch(()=>{
 for(const s of sides){
  const z=4.04*s;
  cyl([0,0,z],[0,3.6,z],.115,0x0a415a,1,10);
  for(let j=0;j<4;j++)cyl([0,.4+j*.87,z],[0,.84+j*.87,z],.135,tint,15,10);
  ball([0,3.85,z],.31,tint,15,12,8);
  for(let j=0;j<8;j++){
   const a=.16*j;
   ball([0,3.98+1.52*sin(a),z*cos(a)],.095,tint,15,7,5)
  }
  face([0,3.8,z],[0,3.34,z],[0,3.4,z+s*.76],null,tint,15)
 }
 for(let j=-6;j<=6;j++)box([0,.038,.60*j],[.23,.038,.42],tint,15)
}));
const swellMesh=[0x48f7fb,0xffdb3e].map(tint=>batch(()=>{
 for(let i=0;i<14;i++)ring(O,1,.024,i%3?tint:0xfff9ea,15,6,4,1,T*i/14,T*(i+.85)/14)
}));
function drawTideGate(){
 if(flightActive()||droppingFlight||pilotLabBridge)return;
 for(const g of bends){
  const d=g.x-travel;
  if(d< -2||d>98)continue;
  const gold=+!!(g.accepted&&tide.fish);
  draw(portLights[gold],M(onRoad(g.x),rz(Math.atan(incline(g.x)))));
  if(d>4&&tide.fish)for(let j=0;j<5;j++){
   const a=(clock*.36+j/5)%1;
   draw(silverFish,M(onRoad(g.x,6*(a-.5)),tr(0,4.26+1.36*sin(a*P),0),ry(-P/2),rz(.55*cos(a*P)),scale(1.52,1.52,1.52)))
  }
 }
 const event=tide.echo;
 if(!event||quietMotion)return;
 const age=clock-event.t;
 if(age<0||age>.83)return;
 const f=age/.83,r=.4+3.35*(1-(1-f)**2);
 const gold=event.type!=='wave';
 if(f<.78)draw(swellMesh[+gold],M(onRoad(travel+r*.55,lane),tr(0,.11,0),rz(Math.atan(incline(travel))),rx(P/2),scale(r,r,1)));
 for(let j=0;j<8;j++){
  const t=clamp((age-(j%4)*.035)/.68);
  if(!t||t>=1)continue;
  const h=sin(P*t),a=(j%2?1:-1)*(.5+3*t);
  draw(silverFish,M(onRoad(travel+t*6,lane+a),tr(0,.15+h*(1.5+.31*(j%4)),0),ry(-a*.37),rz(1.3*cos(P*t)),scale(h*1.6,h*1.6,h*1.6)))
 }
}
