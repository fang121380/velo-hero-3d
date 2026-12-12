let state='home',stage=3,height=0,pitchJump=0,jumping=0,life=3,shield=false,charge=0,coins=0,points=0,inv=0,to=0,rows=[],lengthM=0,until=0,tip='',best=[];
let combo=0,longest=0,boost=0,magnet=0,shock=0,kick=0,tremor=0,rush=0,sideHit=1,damage=0,elapsed=0,totalCoins=0,safeLine=[],noticed=new Set();
let duck=0,crouching=0,drop=0,dropFrom=0,buffer=0,rebound=0,speedFx=0,zone=0,sector=0,perfect=0,notice='',newRecord=false,guideTime=0,topSpeed=0;
let teaching=false,displayLife=-1;
const swipes=new Map();
const levels=['晴海初行','落日飞跃','星夜疾驰','无尽挑战'];
const tracks=[
 {from:45,cap:84,dist:2100,offset:0},
 {from:58,cap:122,dist:3900,offset:2},
 {from:76,cap:171,dist:6500,offset:4},
 {from:45,cap:200,dist:Infinity,offset:0}
];
const paceCurve=[[0,45],[500,60],[1500,80],[3000,105],[5000,130],[8000,155],[14000,200]];
function paceAt(x){
 let t=tracks[stage];
 if(stage!==3)return mix(t.from,t.cap,clamp(x/t.dist));
 for(let j=1;j<paceCurve.length;j++){
  let [m,b]=paceCurve[j],[n,a]=paceCurve[j-1];if(x<m)return mix(a,b,(x-n)/(m-n))
 }
 return t.cap
}
const powers={m:'magnet',b:'boost',h:'med'},objects={W:'wall',B:'crate',P:'pool',C:'cone',V:'car',J:'jump',D:'duck',L:'log',T:'tire',H:'tall',R:'rail',U:'truck',G:'gap',F:'flag',Q:'pipe',S:'stone',Y:'leaves'};
const meshes={coin:token,wall:barrier,crate:crateMesh,cone:coneMesh,pool:poolMesh,car:carMesh,jump:hurdle,end:finish,boost:boostMesh,med:medMesh,magnet:magnetMesh,duck:lowGate,log:logMesh,tire:tireMesh,tall:crest,rail:roller,truck:truckMesh,gap:crack,flag:overhead[0],pipe:overhead[1],stone:debris[0],leaves:debris[1]};
const firstTips={rail:'移动护栏 · 换道',tall:'紫色高墙 · 二段跳或换道',truck:'施工车 · 换道',stone:'碎石减速 · 绕行',leaves:'落叶打滑 · 绕行',cone:'路锥 · 换道避开',wall:'红色路障 · 左右换道',crate:'木箱 · 换道避开',car:'慢车 · 换道超车',pool:'水坑 · 跳跃或绕行',tire:'滚轮 · 换道避开',magnet:'磁铁 · 自动吸取闪电',boost:'绿色箭头 · 双倍得分',med:'医疗包 · 恢复生命'};
try{let b=JSON.parse(pref('Runs','[]'));if(Array.isArray(b))best=b}catch{}
let nextTurn=270;let lastDistance=+pref('Distance',0),nextRow,rowIndex,routeLane,mirror,lastAction,lastGap,rng;
const attempts=[0,0,0,0],randRow=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
function put(x,i,type,all=false,group=-1){
 let e={x,anchor:x,z:i*2.7*mirror,type,all,group,pickup:['coin','magnet','boost','med'].includes(type)};
 if(type==='coin')totalCoins++;
 e.baseZ=e.z;if(type==='car')e.motion=.23;if(type==='tire')e.motion=-.115;
 rows.push(e);return e
}
function generate(){
 rows=[];safeLine=[];nextRow=49;rowIndex=totalCoins=routeLane=0;lastAction='';lastGap=5;
 mirror=attempts[stage]++%2?-1:1;rng=34691+stage*304+(stage===3?Math.floor(Math.random()*100000):0);
 lengthM=tracks[stage].dist;
 nextTurn=270;
 for(let d of [9,15,21])put(d,0,'coin');
 extendCourse()
}
function extendCourse(){
 while(nextRow<travel+200&&nextRow<lengthM-39){
  let pad=paceAt(nextTurn)/3.6*1.22;
  if(nextRow>=nextTurn-pad*2.18&&nextTurn<lengthM-52){
   bends.push({x:nextTurn,dir:floor(nextTurn/leg)%2?-1:1});
   nextRow=nextTurn+max(35,pad*1.02);nextTurn+=leg;lastGap=3;continue
  }
  let j=rowIndex++,x=nextRow,speed=paceAt(x),hard=clamp((speed-45)/155),tough=clamp((speed-55)/94);
  let first=['.W.0','..C1','JJJ1','C..2','DDD2','.B.0','PPP0','H..2','LLL2','..T1','U..1','.R.2','FFF2','..S1','GGG1','Y..1','QQQ1'];
  let spec,route=routeLane;
  if(j<first.length&&stage!==2){spec=first[j];route=+spec[3]-1;spec=spec.slice(0,3)}
  else{
   let action=randRow()<.33+.107*tough;
   if(lastAction&&lastGap<1.14&&randRow()<.76)action=false;
   if(action){
    let items=['JJJ','DDD','PPP','LLL',floor(x/500)%7===4?'QQQ':'FFF','GGG'].filter(a=>a!==lastAction);
    spec=items[floor(randRow()*items.length)]
   }else{
    let choices=[-1,0,1].filter(k=>k!==routeLane&&(abs(k-routeLane)<2||lastGap>1.18));
    route=choices[floor(randRow()*choices.length)];
    let lanes=['.','.','.'];
    function hazard(){
     let list=speed<58?'WCCBH':speed<80?'WBCPVHURYS':'WBCVTVWHHRUGYS';
     return list[floor(randRow()*list.length)]
    }
    lanes[routeLane+1]=hazard();
    if(randRow()<.21+.61*tough)lanes[1-route-routeLane]=hazard();
    spec=lanes.join('')
   }
  }
  let all=['JJJ','DDD','LLL','PPP','FFF','GGG','QQQ'].includes(spec),kind=all?objects[spec[0]]:'lane';
  if(kind==='flag'||kind==='pipe')kind='duck';
  let group={x,route:route*mirror,all,kind,spec,sign:mirror,j,failed:false,scored:false};
  safeLine.push(group);
  for(let i=0;i<3;i++)if(objects[spec[i]])put(x,i-1,objects[spec[i]],all,group);
  let step=min(8,speed*.094);
  for(let t of [-1,0,1]){
   let c=put(x+t*step,route,'coin');c.lift=all?(kind==='duck'?-.46:.58-.19*abs(t)):0
  }
  let reward=j===1?'m':j===5?'b':j%4===1?(j-lastMed>=8&&randRow()<.25?'h':randRow()<.5?'m':'b'):'';
  if(reward==='h')lastMed=j;
  if(reward)put(x+step*2.02,route,powers[reward]);
  let gap=mix(2.38,.98,Math.pow(hard,.58))*(.97+randRow()*.17);
  if(j%12===11)gap+=.54;
  if(all)gap=max(gap,1.1);if(spec.includes('H'))gap=max(gap,1.43);
  lastGap=gap;nextRow+=max(27,gap*paceAt(x+48)/3.6);
  lastAction=all?spec:'';routeLane=route
 }
 if(nextRow>=lengthM-39&&nextRow!==Infinity){put(lengthM,0,'end');nextRow=Infinity}
}
function course(shadow){
 if(state==='home'){preview(shadow);return}
 if(!shadow)drawFire();
 landscape(shadow);showJunctions();if(!shadow)paintedRoute();
 for(let e of rows){
  let d=e.x-travel;if((e.pickup&&d<-.95)||e.gone||d< -8||d>(shadow?10:100))continue;
  if(e.all&&['duck','flag','pipe'].includes(e.type)&&d< -1.28)continue;
  let p=onRoad(e.x,e.z),mesh=meshes[e.type];
  if(e.pickup){
   let m=e.pull||0;
   if(m)p=onRoad(e.x-d*m,mix(e.z,lane,m));
   draw(mesh,M(p,tr(0,1+(e.lift||0)+.075*sin(4*clock+e.x)+height*m,0),ry(-P/2+.34*sin(clock*4+e.x))));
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
function clearEffects(){
 stopTake();
 boost=magnet=shock=kick=tremor=rush=damage=combo=longest=elapsed=duck=drop=buffer=crouching=perfect=speedFx=rebound=zone=sector=topSpeed=0;
 resetAbilities();bits=[];noticed.clear();shield=newRecord=false;warmStart=0;swipes.clear();notice=tip='';until=guideTime=0;
 $('#guide').hidden=true;$('#hit').getAnimations?.().forEach(x=>x.cancel());applyVolume()
}
function start(){
 clearEffects();$('#pause').disabled=false;document.body.className='';$('#menu').hidden=$('#overlay').hidden=true;$('#hud').hidden=$('#meters').hidden=false;
 state='play';life=3;coins=points=charge=to=travel=lane=pathAngle=clock=jumping=inv=height=pitchJump=lean=steer=frontTurn=0;v=tracks[stage].from/3.6;generate();prev=0;
 zone=tracks[stage].offset;day=zones[zone][1];
 teaching=!pref('Swipe3','');if(teaching){guideTime=2.4;save('Swipe3',1)}
 hud();sfx('start')
}
function menu(){
 clearEffects();state='home';zone=[0,2,5,6][stage];day=zones[zone][1];tColor=lighting[day].slice();document.body.className='home';$('#menu').hidden=false;$('#overlay').hidden=$('#hud').hidden=$('#meters').hidden=true;
 $('#msg').textContent='';lane=1.32;lean=height=pitchJump=steer=0;travel=frontTurn=pathAngle=clock=0;v=5;
 $$('#stages button').forEach(b=>b.classList.toggle('chosen',+b.dataset.stage===stage));
 let cfg=tracks[stage];
 $('#record').textContent=(stage===3?(lastDistance?'最远 '+lastDistance+' m':'无限里程'):(cfg.dist/1000)+' km')+'　·　'+cfg.from+' → '+cfg.cap+' km/h'+(best[stage]?'　·　最高 '+best[stage]+' 分':'')
}
function panel(mode){
 closeWheel();$('#deck').hidden=true;state=mode;forcePaint=true;swipes.clear();buffer=0;let win=mode==='win',paused=mode==='pause';
 $('#overlay').hidden=false;$('#msg').textContent='';$('#guide').hidden=true;$('#mixers').hidden=!paused;
 if(win)points+=life*150;
 if(!paused){
  newRecord=points>(best[stage]||0);best[stage]=max(best[stage]||0,points);save('Runs',JSON.stringify(best));
  if(stage===3){lastDistance=max(lastDistance,floor(travel));save('Distance',lastDistance)}
 }
 sfx(paused?'pause':newRecord?'record':win?'finish':'fail');
 let stars=1+Number(life===3)+Number(coins>=totalCoins*.7);
 $('#stars').textContent=win?'★'.repeat(stars)+'☆'.repeat(3-stars):'';
 $('#panel h2').textContent=paused?'已暂停':newRecord?'刷新最高分！':win?'挑战成功！':'再来一次？';
 $('#panel p').innerHTML=paused?'左右滑动换道，避开红色路障和车辆<br>上滑跳过黄栏、木桩和水坑<br>下滑俯身穿蓝门，空中下滑快速落地<br>每 5 枚闪电获得 5 秒前盾 · 路口跟箭头滑<br>'+palettes[form][0]+' · '+abilities[form][1]+'':('<b>'+points+' 分</b><br>'+floor(travel)+' m　·　极速 '+Math.round(topSpeed)+' km/h<br>闪电 '+coins+'　·　最高连击 '+longest+'　·　完美 '+perfect+'<br>剩余生命 '+life+'　·　用时 '+elapsed.toFixed(1)+' 秒<br><small>最高分 '+best[stage]+(stage===3?'　·　最远 '+lastDistance+' m':'')+'</small>');
 $('#again').hidden=!win&&!paused;$('#next').textContent=paused?'继续':win?(stage<2?'下一关':'无尽挑战'):'重新挑战'
}
function resume(){state='play';warmStart=.53;$('#overlay').hidden=true;prev=0;applyVolume();sfx('resume')}
function beginGlide(){
 glide=2;
 if(jumping>jumpDuration()*.5){jumping=jumpDuration()*.5}
}
function jumpDuration(){return second?.86:airy?.69:.61}
function launch(silent=false){airy=airReady=form===1;second=false;jumpBase=0;jumping=.001;drop=crouching=buffer=rebound=0;if(!silent)sfx('jump')}
function input(dir){
 if(state!=='play')return;
 guideTime=0;
 if(dir===0){
  if(!jumping)launch();
  else if(airReady&&form===1&&!drop){jumpBase=height;second=true;airReady=false;jumping=.001;sfx('double');burst(5,12,height)}
  else if(drop||jumping>.47)buffer=.135
 }else if(dir===2){
  buffer=0;
  if(jumping&&!drop){glide=0;airReady=false;drop=.001;dropFrom=height;sfx('drop')}
  else if(!jumping){if(!crouching)sfx('duck');crouching=.64}
 }else{
  let g=atCorner();if(g&&!g.accepted&&dir===g.dir){g.accepted=true;sfx('resume');return}
  let old=to;to=clamp(to+dir,-1,1);if(old!==to)sfx('move',dir);
  else if(!inv&&!glory)collide({type:'edge',group:{},z:dir*4.1})
 }
}
function action(dt){
 buffer=max(0,buffer-dt);rebound=max(0,rebound-7*dt);crouching=max(0,crouching-dt);
 if(queuedGlide&&!crouching&&!drop){queuedGlide=false;if(!jumping)launch(true);beginGlide()}
 if(jumping){
  let duration=jumpDuration();
  jumping=glide?min(duration*.5,jumping+dt):jumping+dt;
  let q=min(1,jumping/duration);
  if(drop){drop+=dt;height=dropFrom*max(0,1-(drop/.109)**1.45);pitchJump=mix(pitchJump,-.115,1-exp(-33*dt))}
  else{
   let arc=second?jumpBase*(1-q)+9.85*q*(1-q):(airy?5.85:4.84)*q*(1-q);
   let floating=glide&&q>=.5;
   height=floating?mix(height,arc+.045*sin(clock*7),1-exp(-dt*14)):arc;
   pitchJump=mix(pitchJump,(second?.32:.16)*sin(q*T),1-exp(-dt*33))
  }
  if(drop?drop>=.109:q>=1){
   if(drop)crouching=.62;
   glide=jumpBase=height=jumping=drop=0;second=airReady=false;rebound=airy?.44:1;sfx('land');burst(3,4,.09);
   if(buffer>0)launch()
  }
 }else pitchJump=mix(pitchJump,-.026*rebound,1-exp(-28*dt));
 duck=mix(duck,crouching||drop?1:0,1-exp(-dt*(crouching||drop?31:24)));
}
function collect(e){
 e.gone=true;
 if(e.type==='coin'){
  coins++;combo++;addLight(6);if(form===0&&combo>1)points+=12;if(glory)points+=160;longest=max(longest,combo);points+=(50+min(10,combo-1)*5)*(boost>0?2:1);
  sfx('coin',combo);if(combo%20===0){sfx('combo');points+=250;say(combo+' 连击 +250',.66)}
  if(!shield&&++charge===5){charge=0;raiseShield()}
  else burst(3,4);
 }else{
  if(e.type==='magnet'){magnet=6;say('磁铁吸附 · 6 秒');burst(5,14)}
  if(e.type==='boost'){boost=3;say('冲刺 · 闪电双倍分');burst(4,16)}
  if(e.type==='med'){say(life<3?'生命 +'+min(1,3-life):'满血奖励 +100');if(life<3)life=min(3,life+1);else points+=100;burst(6,14)}
  sfx(e.type)
 }
}
function collide(e){
 e.group.failed=true;inv=1.35;combo=0;sideHit=lane>=e.z?1:-1;
 if(e.type==='cone'||e.type==='crate'){e.toss=clock;e.sign=-sideHit}
 else if(e.type!=='pool')e.gone=true;
 if(e.type==='pool')burst(2,23,.19);
 if(e.all)for(let other of rows)if(e.group===other.group&&!other.pickup&&other.type!=='pool')other.gone=true;
 if(e.type==='crate')burst(0,12,.88)
 let saved=shield;shock=saved?.21:.46;
 if(saved){
  shieldTime=0;shield=false;say('护盾碎裂 · 免伤');burst(1,36);
  sfx('break')
 }else{
  let strong=form===3,reduce=strong&&!halfCD;
  if(reduce)halfCD=5;
  life=max(0,life-(reduce?.5:1));damage=strong?.45:1.75;boost=0;v*=strong?.94:.51;
  say((e.type==='edge'?'撞到路沿':'碰撞减速')+(reduce?'　−½ ♥':'　−1 ♥'));burst(0,22,.56);
  sfx('crash',e.type);if(life>0&&life<=1)sfx('danger')
 }
 if(!muted&&navigator.vibrate)try{navigator.vibrate(saved?22:[44,28,38])}catch{}
 let tint=saved?'#4af8ff':'#ff3423';
 $('#hit').animate([{boxShadow:'inset 0 0 135px 22px '+tint,background:tint+'44'},{boxShadow:'inset 0 0 12px transparent',background:'transparent'}],420);
 if(!life){state='fall';$('#pause').disabled=true}
}
function tick(dt){
 if(state==='home'){clock+=dt;travel+=5*dt;pathAngle=travel/(radius-lane);frontTurn=travel/R;angle=.77+.105*sin(clock*.63);return}
 if(state==='fall'){
  clock+=dt;shock=max(0,shock-dt);tremor=shock/.46;kick=sideHit*.24*sin(21*shock);
  v*=exp(-10*dt);travel+=dt*v;pathAngle=travel/radius;frontTurn=travel/R;
  if(clock-elapsed>.42)panel('fail');return
 }
 if(state!=='play')return;
 clock+=dt;elapsed+=dt;updateAbilities(dt);inv=max(0,inv-dt);shock=max(0,shock-dt);damage=max(0,damage-dt);
 if((boost>0&&boost<=dt)||(magnet>0&&magnet<=dt))sfx('expire');
 boost=max(0,boost-dt);magnet=max(0,magnet-dt);
 tremor=shock/.46;kick=sideHit*tremor*.29*sin(24*shock);
 if(bits.length)bits=bits.filter(b=>clock-b.t<.57);
 let baseSpeed=paceAt(travel)/3.6;
 rush=mix(rush,boost?1:glory?.83:lightRush?.48:0,1-exp(-dt*5));
 let wanted=baseSpeed*(1+.22*rush)*(1-.22*lag)*(1-.49*(damage/1.75)**1.5);
 v=mix(v,wanted,1-exp(-dt*9));topSpeed=max(topSpeed,v*3.6);
 speedFx=mix(speedFx,clamp((v*3.6-45)/152),1-exp(-dt*4));
 let delta=to*2.7-lane,agility=glory?1.45:form===4?1.29:form===1&&jumping?1.24:form===2?1.16:1,limit=dt*(22+8*speedFx)*agility;
 lane+=clamp(delta*(1-exp(-(26+8*speedFx)*agility*dt)),-limit,limit);
 lean=mix(lean,clamp(delta*.23+(heading(travel+6)-heading(travel-3))*1.25,-.36,.36),1-exp(-19*dt));steer=lean*.48+.011;
 action(dt);
 travel+=dt*v;frontTurn=travel/R;pathAngle=travel/radius;
 let nowSector=floor(travel/500);
 if(sector!==nowSector){
  sector=nowSector;zone=(sector+tracks[stage].offset)%zones.length;day=zones[zone][1];
  points+=300;say(zones[zone][0]+'　+300',1.05);sfx('sector')
 }
 extendCourse();
 if(rows.length&&rows[0].x<travel-11){rows=rows.filter(e=>e.anchor>=travel-11);safeLine=safeLine.filter(e=>e.x>=travel-11)}
 notice='';bends=bends.filter(g=>travel<g.x+38);cornerTick();
 for(let group of safeLine){
  if(group.cleared)continue;
  let diff=group.x-travel;
  if(diff< -2.4&&!group.scored){
   group.scored=true;
   if(!group.failed&&!inv){
    if(glory&&abs(lane-2.7*group.route)<1.03){points+=150;burst(3,6,.3)}
    points+=glory?175:25;addLight(5);
    if(group.clean){points+=75;perfect++;addLight(9);sfx('perfect');if(clock>until)say('完美通过 +100',.48)}
   }
  }
  if(group.all&&abs(diff)<.48&&(group.kind==='duck'?duck>.91&&!jumping:height>1.04))group.clean=true;
  if(!teaching){
   if(form===4&&!group.alert&&diff>0&&diff/v<1.12&&(group.all||group.spec[1+to*group.sign]!=='.')){
    group.alert=true;sfx(group.kind==='duck'?'warnLow':'warnUp')
   }
   continue
  }
  if(diff>0&&diff/v<1.72&&!notice&&group.spec[1+to*group.sign]==='H'){
   notice=form===1?(second?'二段跳':jumping?'↑ 再跳一次':diff/v<.66?'↑ 起跳 · 再上滑':'高墙 · 二段跳或换道'):'紫色高墙 · 换道';cueClass='laneCue';
   if(!group.alert&&diff/v<.83){sfx('warnUp');group.alert=true}
  }
  if(!group.all&&diff>0&&diff/v<1.23+(form===4?.24:0)&&v>19&&!notice&&group.spec[1+to*group.sign]!=='.'){
   let dist=group.route-to;
   notice=dist<0?(dist===-2?'← 左移两道':'← 向左换道'):(dist===2?'右移两道 →':'向右换道 →');cueClass='laneCue'
  }
  if(!group.all||diff< -1.4)continue;
  let eta=diff/max(v,baseSpeed*.83),low=group.kind==='duck',ok=low?(duck>.65&&!jumping):height>.42;
  if(!notice&&eta<1.38+speedFx*.22+(form===4?.23:0)&&eta>.025&&!ok){
   let when=low?.49:.455;
   if(!group.alert&&eta<when+.15){group.alert=true;sfx(low?'warnLow':'warnUp')}
   notice=eta<when?(low?'↓ 现在俯身':'↑ 现在跳'):(low?({F:'横幅',Q:'管道',D:'蓝门'}[group.spec[0]]+' · 准备俯身'):({gap:'裂缝',pool:'积水',jump:'黄栏',log:'木桩'}[group.kind]+' · 准备跳跃'));
   cueClass=(eta<when?'now':'early')+(low?' low':'')
  }
 }
 for(let e of rows){
  if(e.gone||e.type==='end'||e.toss!=null)continue;
  if(e.type==='rail'||e.type==='tire'){
    let origin=e.baseZ,goal=2.7*e.group.route;
    e.z=origin+Math.sign(goal-origin)*min(1.46,abs(goal-origin)*.54)*smoothUnit(((e.anchor-travel)/v-.25)/1.18)
  }
  if(e.motion)e.x=e.anchor+e.motion*(travel-e.anchor);
  let d=e.x-travel,eta=(e.anchor-travel)/v,across=abs(lane-e.z);
  if(d< -3||d>97)continue;
  if(teaching&&!e.all&&firstTips[e.type]&&!noticed.has(e.type)&&eta>.57&&eta<1.68&&until<clock&&!notice){
   noticed.add(e.type);say(firstTips[e.type],.96)
  }
  if(e.pickup){
   let reach=glory?16:magnet?9:form===2?7:0;
   if(e.type==='coin'&&reach&&d>=0&&d<reach&&across<(glory?6:magnet?3.73:3.1))e.range=max(e.range||0,reach);
   if(e.range)e.pull=clamp(1-d/e.range,.001,1);
   if(abs(d)<.94&&(across<1||e.pull))collect(e);
   continue
  }
  let limit=(e.type==='car'||e.type==='truck')?2.21:e.type==='crate'?1.13:e.type==='pool'?1.08:.79;
  if(abs(d)>limit||across>(e.all?1.4:e.type==='crate'?1.06:e.type==='car'?1.21:1.27)||inv)continue;
  if(['duck','flag','pipe'].includes(e.type)&&duck>.78&&!jumping)continue;
  if(height>=({pool:.16,jump:.425,log:.49,gap:.24,tall:1.84}[e.type]||99))continue;
  if(e.type==='stone'||e.type==='leaves'){if(!glory&&height<.18){lag=form===3?.25:1;burst(0,8,.1);sfx('skid');say('路面打滑',.58)}e.gone=true;continue}
  if(tryPower(e))continue;
  collide(e);if(!life)return
 }
 if(travel>=lengthM){travel=lengthM;panel('win')}
}
let cueClass='';
function hud(){powerHUD();
 if(displayLife!==life){
  displayLife=life;let hearts=el('#hearts');
  hearts.innerHTML='♥'.repeat(floor(life))+(life%1?'<span class="half">♥</span>':'')+'♡'.repeat(3-Math.ceil(life));
  hearts.setAttribute('aria-label','生命 '+life+' / 3')
 }
 label('#coins','ϟ '+coins);label('#shield',shield?'盾 '+Math.ceil(shieldTime)+'s':charge+'/5');
 el('#stats').classList.toggle('ready',shield);
 label('#stage',stage===3?'∞  '+zones[zone][0]:'0'+(stage+1)+'  '+levels[stage]);
 label('#distance',stage===3?floor(travel)+' m':max(0,Math.ceil(lengthM-travel))+' m');
 el('#fill').style.transform='scaleX('+(stage===3?travel%500/500:clamp(travel/lengthM)).toFixed(3)+')';
 label('#msg',notice||(clock<until?tip:''));let tag=notice?cueClass:'';if(el('#msg').className!==tag)el('#msg').className=tag;
 show('#guide',clock<guideTime);
 label('#km',Math.round(v*3.6));
 label('#score',points+' 分');label('#combo',combo>1?combo+' 连击':'');
 for(let [name,remaining,label] of [['mag',magnet,'磁铁'],['turbo',boost,'冲刺 ×2'],['protect',inv,'保护']]){
  let id='#'+name;show(id,remaining>0);if(remaining>0){let s=label+' '+(Math.ceil(remaining*10)/10).toFixed(1)+'s';if(el(id).textContent!==s)el(id).textContent=s}
 }
}
const formDetails=[
 ['连击收集闪电时获得额外分数。','能量护罩，生成前方护盾，持续 5 秒或抵挡一次碰撞，冷却 24 秒。'],
 ['空中再次上滑可二段跳，空中换道更灵活。','滞空滑翔，延长滞空 2 秒，下滑可快速落地，冷却 20 秒。'],
 ['自动吸引附近闪电，骑行、收集和通过障碍积攒光能，充能过程中获得短暂加速。','闪耀领域，光能满后开启 7 秒无敌、全车道吸附和额外得分，冷却 22 秒。'],
 ['碰撞减速较轻，每 5 秒可将一次碰撞伤害减至半颗心。护盾挡住碰撞不消耗减伤。','烈焰火球，快速清除前方约 100 米全车道障碍，冷却 25 秒。'],
 ['换道更快，障碍和转弯的声音预警更早。','暗影穿行，5 秒内穿过一组普通障碍。高墙、车辆、施工车和裂缝仍需躲避，冷却 27 秒。']
];
function style(){
 let info=$('#identity');info.innerHTML='<div><strong>被动</strong> '+formDetails[form][0]+'</div><div><strong>主动</strong> '+formDetails[form][1]+'</div><small>局内切换形态冷却 5 秒</small>';
 $('#style span').textContent=palettes[form][0];$('#chip').style.background='#'+palettes[form][1].toString(16);if(state==='home'){defaultForm=form;save('Form',form)}
}
defaultForm=form=clamp(+pref('Form',0)||0,0,4);
for(let i of [3,0,1,2]){
 let b=document.createElement('button');b.dataset.stage=i;b.textContent=levels[i];b.onclick=()=>{stage=i;menu();sfx('coin',i+1)};$('#stages').append(b)
}
$('#style').onclick=()=>{form=(form+1)%5;style();sfx('coin',form+1)};
$('#start').onclick=$('#again').onclick=start;$('#pause').onclick=()=>{if(state==='play')panel('pause')};$('#back').onclick=menu;
$('#next').onclick=()=>{if(state==='pause')return resume();if(state==='win')stage++;start()};
canvas.onpointerdown=e=>{
 if(state!=='play'||e.button!==0)return;
 swipes.set(e.pointerId,{x:e.clientX,y:e.clientY,dir:null,lim:clamp(min(innerWidth,innerHeight)*.029,10,15)});
 canvas.setPointerCapture(e.pointerId)
};
function swipe(e){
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
canvas.onpointerup=e=>{swipe(e);swipes.delete(e.pointerId)};
canvas.onlostpointercapture=canvas.onpointercancel=e=>swipes.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='KeyM'){$('#mute').click();return}
 let d={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,Space:0,ArrowUp:0,KeyW:0,KeyS:2,ArrowDown:2}[e.code];
 if(d!=null&&state!=='pause'){e.preventDefault();if(state==='home'&&e.code==='Space')start();else input(d)}
 if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')panel('pause');else if(state==='pause')resume()}
 if(e.code==='KeyR')start()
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
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='play')panel('pause')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function loop(now){
 let dt=prev?clamp((now-prev)/1000,0,.16):0;prev=now;
 if(!forcePaint&&['pause','win','fail'].includes(state)){engineAudio();requestAnimationFrame(loop);return}
 if(state==='play'&&dt>0){
  frameCost+=dt;frameCount++;
  if(frameCount>=36){
   let targetQuality=frameCost>.82?max(.64,resFactor-.12):frameCost<.65?min(1,resFactor+.035):resFactor;
   if(targetQuality!==resFactor){resFactor=targetQuality;size()}
   frameCost=frameCount=0
  }
  if(warmStart>0){warmStart=max(0,warmStart-dt);dt*=1-.82*warmStart/.53}
 }
 let steps=Math.ceil(dt*144);for(let i=0;i<steps;i++)tick(dt/steps);
 if(state==='play'||state==='fall')hud();
 let blend=1-exp(-(state==='home'?4:.95)*dt);
 tColor=tColor.map((x,i)=>i<5?lerp(x,lighting[day][i],blend):mix(x,lighting[day][i],blend));
 engineAudio();render();motionOverlay();forcePaint=false;requestAnimationFrame(loop)
}
let logo=$('#mark');logo.width=88;logo.height=58;logo.style.width='44px';let ctx=logo.getContext('2d');ctx.fillStyle='#ffda46';ctx.fill(new Path2D('M0 2H88L43 57H25L58 16H13ZM12 23H45L36 34H23Z'));
style();menu();requestAnimationFrame(loop)
