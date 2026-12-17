// Place hazards according to route progress, regardless of time spent in the selector.
function difficultyAt(x){
 return clamp(x/tracks[stage].dist)
}
const trafficLabels={counter:'逆行来车',sweep:'横移隔离墩',piston:'升降柱',drum:'滚动货桶',drone:'巡航无人机',blade:'摆动闸臂',shutter:'升降闸门',buoy:'浮标',hopper:'弹跳货箱'};
let movingIndex=0,movingBudget=0;
function trafficFor(spec,route,time){
 if(time<15||spec.includes('H'))return null;
 movingBudget+=.57+.43*clamp(time/stageSeconds);
 if(movingBudget<1)return null;
 movingBudget--;
 const choices=['counter','buoy','sweep','shutter','drum','hopper','piston','drone','blade'];
 const count=min(choices.length,1+floor(time/21));
 const kind=choices[movingIndex++%count];
 // Use the old lane for the incoming threat. The star line is the bypass.
 const target=spec[routeLane+1]!=='.'?routeLane:spec.split('').findIndex(c=>c!=='.')-1;
 if(target===route||target< -1)return null;
 return {kind,target}
}
const vehicleNames=['跑车','厢式车','双层巴士'];
const districtNames=['漂流浮标','运木架','检修横梁','悬吊货柜','滚雪球'];
const districtHeights=[.87,1.88,Infinity,Infinity,2.03];
function setTraffic(e,kind,vehicle=0){
 if(kind==='district'&&e.group.spec==='...'){
  // A rider who skipped a raised route cannot cut through its side wall.
  // A centre deck seals the two shoulders off from each other entirely.
  const deck=diversions.find(r=>r.x<e.anchor&&e.anchor<r.x+r.len);
  if(deck){
   e.sideLocked=deck.track===0;
   if(!e.sideLocked)e.sideExit=-deck.track-Math.round(e.baseZ/2.7);
   if(e.sideLocked&&(stage===1||stage===4))kind='drum'
  }
 }
 e.dynamic=kind;e.motion=0;
 if(kind==='counter'){e.type='car';e.vehicle=vehicle;e.motion=-1.08}
 if(kind==='district'){
  e.type=stage===2?'duck':'district';
  e.motion=[-.38,0,0,0,-.64][stage]
 }
 if(kind==='drum'){e.type='log';e.motion=-.24}
 if(kind==='sweep')e.type='wall';
 if(kind==='piston')e.type='wall';
 if(kind==='blade'||kind==='drone')e.type='duck';
 if(kind==='buoy'||kind==='hopper')e.type='log';
 if(kind==='shutter')e.type='duck';
 e.y=0;e.open=false
}
function moveTraffic(e){
 const d=e.anchor-travel;
 const eta=d/max(5,roadSpeed());
 const phase=elapsed*(2.65+1.5*elapsed/stageSeconds)+e.group.j*2.47;
 const toward=Math.sign((e.sideExit??e.group.route)*2.7-e.baseZ);
 if(e.dynamic==='district'){
  if(stage===0)e.y=.035*(1+sin(phase*2));
  if(stage===3)e.y=e.sideLocked?2.23+.69*sin(phase):1.67+1.25*sin(phase);
  if(stage===4)e.z=e.baseZ+.47*sin(phase)
 }else if(e.dynamic==='buoy'){
  e.z=e.baseZ+.54*sin(phase);e.y=.36+.07*abs(sin(phase*2))
 }else if(e.dynamic==='shutter'){
  e.y=1.46+1.68*smoothUnit((sin(phase)+.4)/1.3)
 }else if(e.dynamic==='hopper'){
  e.y=2.65*max(0,sin(phase))**2
 }else if(e.dynamic==='sweep'){
  e.z=e.baseZ+toward*(.22+1.04*(.5+.5*sin(phase)));
 }else if(e.dynamic==='drone'){
  e.z=e.baseZ+toward*.55*sin(phase);e.y=.12*sin(phase*2)
 }else if(e.dynamic==='piston'){
  e.y=-1.68*smoothUnit((cos(phase)+.45)/.88);
  e.open=e.y< -1.53
 }else if(e.dynamic==='blade'){
  e.y=1.65*smoothUnit((sin(phase)+.4)/1.08)
 }
 // One alert for a pair of vehicles. Use the imminent action window for
 // short inputs — pressing duck as soon as the warning appears expires early.
 const targeted=to===Math.round(e.baseZ/2.7);
 const low=e.type==='duck'||e.sideLocked&&stage===3,roll=e.dynamic==='drum'||e.sideLocked&&stage===0;
 const lead=low?.6:roll?.49:form===4?1.98:1.55;
 if(eta>0&&eta<lead&&!e.group.trafficWarned&&(targeted||e.group.twins)){
  e.group.trafficWarned=true;
  sfx(roll?'warnUp':low?'warnLow':'skid')
 }
 if(e.group.twins&&eta>.03&&eta<1.65&&!notice){
  notice=e.group.route===0?'两侧来车 · 走中间':e.group.route<0?'双车封路 · 靠左':'双车封路 · 靠右';cueClass='laneCue'
 }
 if(eta>.03&&eta<1.5&&!notice&&targeted){
  const away=toward<0?'← 左移':'右移 →';
  const hint=roll?(eta<.36?'↑ 现在跳':'准备跳跃'):low?(eta<.46?'↓ 现在俯身':'准备俯身'):away;
  const high=form===1?'二段跳或换道':'换道';
  if(e.dynamic==='counter')notice=vehicleNames[e.vehicle]+' · '+['跳跃或换道',high,away][e.vehicle];
  else if(e.dynamic==='district'){
   const predicted=1.67+1.25*sin(phase+eta*(2.65+1.5*(2*elapsed+eta)/stageSeconds));
   notice=districtNames[stage]+' · '+(e.sideLocked?hint:['跳跃或换道',high,hint,predicted>2.45?'低头穿过':away,high][stage])
  }
  else notice=trafficLabels[e.dynamic]+' · '+hint;
  cueClass=low&&eta<.46?'now low':roll&&eta<.36?'now':'laneCue'
 }
}
const roadClosure=groundStagePiece('closure');
const motorPod=batch(()=>{
 ball(O,[.51,.29,.39],0x204465,1,20,12);
 ball([-.42,0,0],[.14,.14,.24],0xff4f33,15,12,8);
 for(let s of sides){
  cyl([0,0,0],[0,.12,s*.78],.068,steel,1);
  cyl([0,.01,s*.78],[0,.24,s*.78],.136,amber,2);
  under(M(tr(0,.22,s*.78),rx(P/2)),()=>ring(O,.385,.039,teal,15,20,5))
 }
});
const propeller=batch(()=>ball(O,[.36,.018,.042],white,1,10,5));
const pistonBank=batch(()=>{
 for(let i=-1;i<=1;i++){
  const z=i*.68;
  cyl([0,-.1,z],[0,1.48,z],.315,0x23354a,2,18);
  for(let y of [.31,.74,1.17])cyl([0,y,z],[0,y+.18,z],.323,0xff9323,0,18);
  cyl([0,1.46,z],[0,1.54,z],.32,0xff4b2a,15,18,.25)
 }
});
const swingBeam=batch(()=>{
 box(O,[.23,.36,2.25],0xff4c27);
 for(let z=-.9;z<1;z+=.46)box([-.119,0,z],[.031,.33,.19],cream,15)
});
const barrelRoll=batch(()=>{
 cyl([0,0,-1],[0,0,1],.37,0x237fc7,2,20);
 for(let z of [-.94,-.6,.6,.94])cyl([0,0,z-.045],[0,0,z+.045],.395,0xffb433,1,20);
 for(let j=0;j<4;j++)under(rz(P*j/2),()=>box([0,.37,0],[.13,.025,.8],white,15))
});
const warningTile=batch(()=>{
 for(let a of sides){
  box([0,.025,a*1.02],[3.84,.034,.052],0xff7223,15);
  for(let i=-1;i<=1;i++)under(M(tr(i,.039,a*.42),ry(a*.49)),()=>box(O,[.13,.023,.88],0xff6637,15))
 }
});
// Compare the rider's vertical span with the same bounds used by the moving meshes.
function movingObstacleRange(e,lateral){
 let lower,upper;
 if(e.dynamic==='shutter'){lower=e.y+.01;upper=e.y+1.49}
 else if(e.dynamic==='hopper'){lower=e.y-.03;upper=e.y+.87}
 else if(e.dynamic==='blade'){
  const tilt=.096*sin(clock*4),middle=1.84+e.y-clamp(lateral,-1.125,1.125)*sin(tilt);
  const half=.18*cos(tilt)+.23*abs(sin(tilt));
  lower=middle-half;upper=middle+half
 }else if(e.dynamic==='district'&&stage===3){lower=e.y;upper=e.y+2.34}
 else return null;
 // drawTraffic pitches this mesh to the road. At the rider's x, a local
 // height h lies at grade * dx + h / cos(pitch) above the anchor's base.
 const grade=incline(e.x),offset=grade*(travel-e.x),scaleY=Math.hypot(1,grade);
 return [offset+scaleY*lower,offset+scaleY*upper]
}
// The roof, hood and windshield use separate clearances for low cars.
function roadClearance(e,d){
 if(e.dynamic==='buoy')return e.y+.38;
 if(e.type==='car'){
  if(e.vehicle===2)return 4.04;
  if(e.vehicle===1)return 2.12;
  return abs(d)<.93?.96:.56
 }
 if(e.dynamic==='district')return stage===2?2.71:districtHeights[stage];
 if(e.dynamic==='drone')return 2.3+e.y;
 if(e.dynamic==='piston')return 1.55+e.y;
 if(e.type==='wall'&&(e.challenge||e.group?.neck))return Infinity;
 return e.dynamic==='drum'?.8:clearance[e.type]||Infinity
}
const fleet=[false,true].map(bus=>batch(()=>{
 const paint=bus?0xde303c:0x0583bf,h=bus?3.98:2.1,l=bus?2.36:1.79;
 box([0,(h+.36)/2,0],[2*l,h-.36,1.93],paint,2);
 box([0,h,0],[2*l-.08,.08,1.91],cream);
 for(let y of bus?[1.52,3.15]:[1.45]){
  box([l,y,0],[.08,bus?1.1:.76,1.79],0x153047,1);
  for(let s of sides)for(let j=0;j<(bus?4:1);j++)
   box([l-.55-1.14*j,y,s*.973],[1,bus?1:.69,.04],0x204667,1)
 }
 for(let s of sides){
  box([0,.88,s*.98],[2*l,.1,.04],cream,15);
  box([l+.04,.69,s*.67],[.09,.19,.42],cream,15);
  for(let x of sides){
   cyl([x*l*.64,.38,.77*s],[x*l*.64,.38,1.04*s],.38,black,0,20);
   cyl([x*l*.64,.38,1.04*s],[x*l*.64,.38,1.06*s],.21,steel,1,16)
  }
 }
 box([l+.04,.43,0],[.14,.15,1.87],graf);
 for(let i=0;i<3;i++)box([l+.04,.6+i*.1,0],[.07,.051,.71],steel);
 if(bus)for(let j=-2;j<=2;j++)box([l+.03,2.33,j*.3],[.08,.19,.17],amber,15)
}));
const localObstacles=[
 batch(()=>{
  for(let j=0;j<3;j++)cyl([0,j*.28,0],[0,j*.28+.28,0],.66-j*.14,j===1?cream:0xff5722,2,24,.52-j*.14);
  under(M(tr(0,.18,0),rx(P/2)),()=>ring(O,.79,.12,0xff9120,2,28,8))
 }),
 batch(()=>{
  for(let s of sides)box([0,.83,1.04*s],[1.25,1.66,.11],0xffaa15);
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
   const z=(i-1+j*.5)*.64,y=.37+j*.56;
   cyl([-.82,y,z],[.82,y,z],.32,0x774224,0,16);
   cyl([-.835,y,z],[-.82,y,z],.255,0xf8c585,0,16);
   cyl([-.84,y,z],[-.835,y,z],.108,0xb97742,0,12)
  }
 }),
 batch(()=>{
  box([0,2.05,0],[.6,.93,2.54],0x0d658b);
  for(let s of sides){
   under(M(tr(-.32,2,s*.38),rx(-s*.51)),()=>box(O,[.07,.15,.97],cream,15));
   ball([0,2.59,s],.12,amber,15);
   box([0,1.01,s*1.21],[.29,2.02,.12],graf)
  }
 }),
 batch(()=>{
  box([0,1.17,0],[1.83,2.34,2.28],0x7834b1);
  for(let j=-4;j<=4;j++)box([-.93,1.16,j*.24],[.09,2,.095],0xaf67ed);
  for(let s of sides){
   cyl([0,2,s*.87],[0,7,s*.87],.04,steel);
   box([-.95,1.15+s*1.07,0],[.12,.15,2.31],amber,15)
  }
 }),
 batch(()=>{
  ball(O,1,0xe8faff,0,24,16);
  for(let i=0;i<12;i++)under(M(rz(i*2.4),rx(sin(i))),()=>ball([0,.88,0],[.26,.15,.29],0x9cd5ef,0,10,6))
 })
];
const spinBuoy=batch(()=>{
 cyl([0,-.32,0],[0,.32,0],.63,0xfe5429,1,20);
 for(const y of [-.23,.16])cyl([0,y,0],[0,y+.095,0],.64,white,15,20);
 for(const s of sides)box([0,0,.77*s],[.36,.26,.5],0xffbb23,15)
});
const loadingShutter=batch(()=>{
 for(let j=0;j<5;j++)box([0,.15+.3*j,0],[.26,.28,2.18],j?0x2c5473:0xf85027);
 for(let j=-2;j<=2;j++)under(M(tr(-.15,.15,j*.42),rx(.52)),()=>box(O,[.03,.29,.14],0xffea87,15))
});
const cargoLift=batch(()=>{
 box([0,.42,0],[1.25,.84,1.92],0xa74b26);
 for(const s of sides){
  box([0,.42,.66*s],[1.31,.88,.13],0xffbf38,15);
  box([.52*s,.42,0],[.13,.9,2],0x203758)
 }
 for(const z of [-.33,0,.33])box([-.64,.42,z],[.04,.37,.14],0xffad49,15)
});
let trafficEye=null;
function rearBusVisibility(e,base,shadow){
 // The obstacle itself still exists: only its colour pass fades just behind the rider.
 if(shadow||e.vehicle!==2||e.x>=travel||!trafficEye)return 1;
 const delta=sub(trafficEye,base.slice(12,15));
 const x=dot(delta,base.slice(0,3)),y=dot(delta,base.slice(4,7)),z=dot(delta,base.slice(8,11));
 const distance=Math.hypot(max(0,abs(x)-2.46),max(0,.25-y,y-4.12),max(0,abs(z)-1.10));
 return smoothUnit(distance/.85)
}
function drawTraffic(e,p,shadow){
 if(!shadow&&e.x-travel>3&&e.x-travel<62&&sin(clock*10)>.05)
  draw(dynamicRoadArt('warning',warningTile),M(onRoad(e.anchor,e.baseZ),rz(Math.atan(incline(e.anchor)))));
 const base=M(p,rz(Math.atan(incline(e.x))));
 switch(e.dynamic){
  case 'buoy':draw(dynamicRoadArt('buoy',spinBuoy),M(base,tr(0,e.y,0),ry(clock*6)));break;
  case 'hopper':draw(dynamicRoadArt('hopper',cargoLift),M(base,tr(0,e.y,0)));break;
  case 'shutter':draw(dynamicRoadArt('shutter',loadingShutter),M(base,tr(0,e.y,0)));break;
  case 'counter':{
   const alpha=rearBusVisibility(e,base,shadow);
   if(!alpha)break;
   if(alpha<1){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    num('trafficFade',alpha)
   }
   draw(trafficSkins.mesh(e.vehicle||0,stage),e.vehicle?M(base,ry(P)):M(base,ry(P),scale(.91,.63,1)));
   if(alpha<1){num('trafficFade',1);gl.depthMask(true);gl.disable(gl.BLEND)}
   break
  }
  case 'district':draw(dynamicRoadArt('district',localObstacles[stage]),stage===4?M(base,tr(0,1,0),rz((travel-e.x)*.6)):M(base,tr(0,e.y,0)));break;
  case 'drum':draw(dynamicRoadArt('drum',barrelRoll),M(base,tr(0,.4,0),rz((travel-e.x)*.61)));break;
  case 'sweep':draw(dynamicRoadArt('sweep',barrier),base);break;
  case 'piston':if(!e.open)draw(dynamicRoadArt('piston',pistonBank),M(base,tr(0,e.y,0)));break;
  case 'blade':draw(dynamicRoadArt('blade',swingBeam),M(base,tr(0,1.84+e.y,0),rx(.096*sin(clock*4))));break;
  case 'drone':{
   const m=M(base,tr(0,1.92+e.y,0),rx(.13*sin(clock*3)));
   draw(trafficSkins.mesh(6,stage),m);
   for(let s of sides)draw(trafficSkins.rotor(),M(m,tr(0,.25,.78*s),ry(clock*51)));
   break
  }
 }
}
// Decorative ceilings must clear the legitimate shoe-assisted double jump.
const gallerySpringline=12.7;
const gallery=[0x4cffeb,0xffd270,0x8cdfff,0xf668ff,0xb9faff].map((tint,i)=>batch(()=>{
 const steelBlue=i===4?0x637e9f:0x263e57;
 for(let s of sides){
  box([0,(gallerySpringline-.16)/2,s*4.67],[5.19,gallerySpringline+.16,.41],steelBlue,2);
  for(let h of [.64,3.77,8.2,12.32])box([0,h,s*4.42],[5.18,.09,.08],tint,15);
  for(let h of [1.36,2.9])box([0,h,s*4.46],[4.4,.76,.04],0x0c2539,17)
 }
 for(let j=0;j<16;j++){
  const t=P*(j+.5)/16;
  under(M(tr(0,gallerySpringline+4.63*sin(t),4.63*cos(t)),rx(-t)),()=>{
   box(O,[5.23,.97,.31],j%2?steelBlue:0x324f69);
   box([0,0,-.2],[.19,.97,.115],tint,15);
   if(j===5||j===10)box([0,0,-.19],[4.31,.31,.084],cream,15)
  })
 }
}));
function inGallery(x,padding=0){
 if(skySection(x))return false;
 const start=(x%420+420)%420;
 return floor(x/420)%3===1&&start>=46-padding&&start<148+padding
}
function drawGallery(x){
 for(let u of [-2.5,2.5]){
  const d=x+u;
  draw(gallery[stage],M(onRoad(d),rz(Math.atan(incline(d))),scale(1.04,1,1)))
 }
}
