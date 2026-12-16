// Cargo follows the rider. Only a real, accepted corner may increase its value.
let tide;
function resetTide(){
 tide={stars:0,fish:0,mult:1,banks:0,haul:0,big:0,chains:0,flash:0,feedback:'',lastMove:-10,from:0};
}
resetTide();
const tideValue=()=>tide.fish*150*tide.mult;
function tideSignal(text,notes){
 tide.feedback=text;tide.flash=clock+1.32;
 if(!muted&&audio&&!document.hidden)chord(notes,.08,.057)
}
function tideFish(n){
 if(tide.fish>=5||pilotLabBridge)return;
 tide.stars+=n;
 if(tide.stars<10)return;
 tide.stars-=10;tide.fish++;
 if(tide.fish===5)tide.stars=0;
 if(tide.fish===1||tide.fish===5)tideSignal(tide.fish===1?'衔到银鱼':'满载 5 尾',[659,880])
}
function tideLoss(){
 if(!tide.fish){tide.stars=0;return}

 tide.fish=tide.stars=0;tide.mult=1;
 tideSignal('鱼群散开',[440,294])
}
function tideBank(){
 const value=tideValue();if(!value)return;
 points+=value;tide.haul+=value;tide.banks++;
 if(tide.mult===4)tide.chains++;
 tide.big=max(tide.big,value);
 tideSignal('交鱼 +'+value,[523,659,784,1047]);
 burst(3,18,1.2);
 tide.fish=0;tide.mult=1
}
function tideTurn(g){
 if(!tide.fish||g.landingGrace&&!g.accepted)return;
 if(!g.accepted){
  if(!glory&&!inv)tideLoss();
  return
 }
 if(jumping&&!drop&&tide.mult<4&&g.x+leg<lengthM){
  tide.mult*=2;tideSignal('乘风 ×'+tide.mult,[587,880,1175]);burst(5,16,1.35)
 }else tideBank()
}
function tideRecord(){
 if(pilotLabMode)return 0;
 const key='TideHaul1-'+stage;
 const old=Number(pref(key,0))||0;
 if(state==='win'&&tide.haul>old)save(key,tide.haul);
 return max(old,state==='win'?tide.haul:0)
}
function tideHud(){
 const g=atCorner(),turn=g&&!flightActive()&&!droppingFlight;
 let cue=notice;
 if(turn&&tide.fish){
  const can=tide.mult<4&&g.x+leg<lengthM;
  const eta=(g.x-travel)/max(1,roadSpeed());
  cue=(!g.accepted?(g.dir<0?'← 左滑':'右滑 →'):'✓ 已转向')+' · '+
   (!can?'交鱼 +'+tideValue():jumping&&!drop?'腾空过弯 ×'+tide.mult*2:eta<.44?'现在跳 ×'+tide.mult*2:'平骑交鱼 / 跳起翻倍')
 }else if(!cue&&teaching&&elapsed<2.7)cue='← → 换道　↑ 跳跃　↓ 俯身';
 else if(!cue&&teaching&&elapsed<5&&tide.fish)cue='每 10 星衔 1 尾鱼 · 转弯交鱼';
 const chip=el('#shoal'),flash=clock<tide.flash;
 const status=flash?tide.feedback:tide.fish?'银鱼 '+tide.fish+' ×'+tide.mult:'衔鱼 '+tide.stars+'/10';
 label('#catchText',status);
 const fill=(tide.fish===5?100:tide.stars*10)+'%';
 if(chip.style.getPropertyValue('--load')!==fill)chip.style.setProperty('--load',fill);
 chip.classList.toggle('gold',tide.mult>1);
 chip.classList.toggle('pulse',flash);
 show('#shoal',!pilotLabBridge);
 return cue
}
// Hand-built flying courier. Axis +X follows the road. Wing pivots sit on the shoulders.
const mailPelican=batch(()=>{
 ball([0,0,0],[.43,.24,.23],0xf5fbff,1,14,10);
 ball([.26,.16,0],[.15,.26,.145],0xe1faff,1,12,8);
 ball([.34,.35,0],[.19,.178,.17],0xffffff,1,14,9);
 ball([.59,.24,0],[.27,.12,.126],0xff8433,1,12,8);
 cyl([.41,.32,0],[.91,.31,0],.115,0xffce46,1,10,.021);
 for(const s of [-1,1]){
  ball([.385,.395,s*.15],.046,0x102549,1,8,6);
  cyl([-.29,.03,0],[-.62,.13,.12*s],.097,0x215083,1,8,.04);
  cyl([.225,.18,0],[-.43,.29,s*.085],.061,0x00e6d1,15,7,.023)
 }
});
const mailWing=batch(()=>{
 for(let j=0;j<5;j++){
  const x=.16-j*.083;
  cyl([x,0,0],[x-.18,.12,.49+j*.043],.089,0xe3f8ff,1,8,.055);
  cyl([x-.18,.12,.49+j*.043],[x-.39,.09,.69+j*.044],.056,0x193866,1,8,.009)
 }
});
const silverFish=batch(()=>{
 ball([0,0,0],[.155,.083,.072],0x5cf9fa,15,10,7);
 for(let s of [-1,1])cyl([-.09,0,0],[-.21,.067*s,0],.022,0xffbd37,15,7,.045);
 ball([.09,.025,.054],.018,0x12344c,1,7,5)
});
function drawCourier(){
 if(!tide.fish||state==='fall'||flightActive()||droppingFlight||activeRide||roofFall)return;
 const flap=sin(clock*10),y=2.19+.1*flap+height*.54;
 const base=M(onRoad(travel+.52,lane-1.03),tr(0,y,0),ry(-.41),scale(.62,.62,.62));
 draw(mailPelican,base);
 for(const s of [-1,1])draw(mailWing,M(base,tr(0,.08,.13*s),ry(s<0?P:0),rx(-.55*flap)));
 for(let j=0;j<tide.fish;j++){
  const a=clock*4+j*1.25;
  draw(silverFish,M(base,tr(-.47-.27*j,-.16+.08*sin(a),.16*cos(a)),ry(.4*sin(a))))
 }
}
