const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:process.env.CI?['--enable-unsafe-swiftshader']:['--enable-gpu']});
try{
const url=process.argv[2]||'file://'+process.cwd()+'/releases/game.html',errors=[];
const p=await b.newPage({hasTouch:true,isMobile:true,offline:url.startsWith('file:'),viewport:{width:390,height:844}});
// CI software rasterization stalls touch dispatch. Keep the simulation and DOM live.
if(process.env.CI)await p.addInitScript(()=>{
 for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[fn]=()=>{};
});
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
await p.goto(url,{timeout:26000});let ev=s=>p.evaluate(s),tap=s=>p.tap(s),wait=n=>p.waitForTimeout(n);
assert(await ev("journey.wallet===0&&(localPlay?journey.open===4&&journey.owned.join()==='0,1,2,3,4':journey.open===0&&journey.owned.join()==='0')"));
await tap('#start');assert(await ev("chase===1&&document.querySelector('#distance').textContent===lengthM+' m'"));
await ev("journey.owned=[0,1,2,3,4];elapsed=clock=3;v=13");await tap('#skill');await wait(240);
assert(await ev('shieldTime>0&&cds[0]>0'));
await tap('#switcher');await tap('#choices button:nth-child(2)');assert(await ev("form===1&&!document.querySelector('#switcher').disabled"));
const cd=await p.context().newCDPSession(p);
async function swipe(dx,dy){
 let {width,height}=p.viewportSize(),x=width*.46,y=height*.64;
 for(let [type,i] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]]){
  await cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*i,y:y+dy*i,id:1}]})
 }
}
await swipe(0,-80);await wait(95);await swipe(0,-78);assert(await ev('second&&jumping>0'));
await swipe(0,90);await wait(155);assert(await ev('duck>.3&&height===0'));
await tap('#pause');await tap('#next');await wait(170);
console.log('sound',await ev('Promise.all([0,1,2,3].map(k=>clip(k).then(b=>b.duration)))'));assert(await ev('trackNode&&audio.state==="running"'));
await ev("window.meter=audio.createAnalyser();musicBus.connect(meter);window.signal=()=>{let a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}");
await wait(120);assert(await ev('signal()>.0002'));
await tap('#mute');await wait(190);assert(await ev('master.gain.value<.001'));await tap('#mute');
await ev("panel('pause')");await wait(350);assert(await ev("signal()<.0008"));await tap('#next');await wait(280);assert(await ev("signal()>.001"));
await ev("window.voices=audio.createAnalyser();soundBus.connect(voices);life=0;playTake('fail');life=3");await wait(250);
assert(await ev('lineNode.buffer.duration>40&&lineNode.buffer.duration<41'));
assert(await ev('Promise.all([0,1,2,3].map(k=>clip(k).then(b=>b.duration<[41,11.5,61,18][k]))).then(a=>a.every(Boolean))'));
await ev("window.steadyGain=musicBus.gain.value;window.sameTrack=trackNode.s;for(let k of ['turnLeft','warnUp','shield','skill','jump','crash'])sfx(k);life=1;");
await wait(740);
assert(await ev('Math.abs(musicBus.gain.value-steadyGain)<.002&&trackNode.s===sameTrack&&trackNode.s.playbackRate.value===1'));
console.log('music recovery, trimmed audio, mute and pause verified');
for(let [width,height] of [[320,568],[844,390],[768,1024],[1024,768]]){
 await p.setViewportSize({width,height});await wait(160);await ev('menu()');await tap('#start');await ev("elapsed=clock=3;v=13");await wait(110);
 await swipe(-85,0);assert(await ev('to===-1'));await tap('#switcher');await tap('#choices button:nth-child(4)');await tap('#skill');assert(await ev('smash>0'));
 await tap('#pause');await tap('#next');
 await ev("journey.wallet=50;life=0;panel('fail')");
 assert(await ev("['#revive','#next','#back'].every(id=>{const r=document.querySelector(id).getBoundingClientRect();return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})"));
 await tap('#revive');assert(await ev("state==='play'&&journey.wallet===0&&inv>0"));
 console.log(width,height,'ok')
}
let results=await ev(`(()=>{
 muted=true;let stats=[],tests={};
 function pass(n){for(let j=0;j<n*150;j++)tick(1/150)}
 const random=randRow;let seed;function seeded(n){seed=n*751493+stage*85271;randRow=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
 function blank(){seeded(1);defaultForm=0;start();mirror=1;routeLane=0;nextTurn=Infinity;resetRides();elapsed=clock=4;v=13;nextRow=Infinity;rows=[];bends=[];safeLine=[]}
 function hazard(t,x=travel+2){return put(x,0,t,false,{})}
 for(let [name,action] of [['ride',null],['duck',2],['jump',0]]){
  blank();put(4,0,'coin');if(action!==null)input(action);pass(.54);
  tests['ground_'+name]=coins===(action===0?0:1)
 }
 for(let [name,action,track] of [['jump',true,0],['bypass',true,1],['ride',false,0]]){
  blank();v=48/3.6;lane=track*2.7;to=track;
  placeStars({x:roadSpeed()*.305,spec:'.J.',route:1,all:false},roadSpeed()*3.6);
  const arcStars=rows.slice();if(track)collect({type:'magnet'});
  if(action)input(0);
  pass(.65);tests['arc_'+name]=arcStars.length===11&&arcStars.filter(e=>e.gone).length===(action?11:0)
 }
 blank();v=0;pass(2.25);tests.launch=v<threshold&&v>8;pass(.1);tests.launch&&=v>threshold;
 tests.tiers=[[0,0],[20,12],[30,18],[31,30],[40,30],[41,40],[50,40],[60,50],[61,60],[80,70],[90,80],[91,90],[120,110],[134,130],[200,190]].every(([k,target])=>speedKmh(impactSpeed(k/3.6))===target);
 const oldStage=stage;
 stage=4;blank();travel=6000;nextTurn=Infinity;v=78/3.6;chase=0;hazard('wall');pass(.25);hud();
 tests.fastHit=speedKmh(v)===70&&chase===1&&document.querySelector('#hearts').textContent==='追赶中';
 pass(2.6);tests.fastRise=v*3.6>90&&chase>0&&chase<1;pass(1.5);tests.fastEscape=!chase;
 for(const k of [35,45,74,95]){
  blank();travel=6000;v=k/3.6;hazard('pool');pass(.16);
  tests['floor_'+k]=life===1&&speedKmh(v)===floor(k/10)*10;
  const reduced=v;hazard('wall');pass(.2);tests['repeat_'+k]=life===1&&v>0&&v<reduced;
 }
 blank();travel=6000;v=45/3.6;hazard('wall');pass(1.05);hazard('wall');pass(.2);
 tests.recoveredHit=life===1&&speedKmh(v)===40;
 stage=oldStage;
 blank();v=33/3.6;hazard('wall');pass(.4);tests.hit=v===threshold&&chase===1;pass(.5);hazard('truck');pass(1);tests.fail=state==='fail'&&v===0;
 const button=document.querySelector('#revive');
 revive();tests.noFunds=button.disabled&&state==='fail'&&journey.wallet===0;
 journey.wallet=115;points=432;coins=9;const checkpoint=travel;
 results('fail');button.click();revive();
 tests.revive=state==='play'&&life===1&&travel===checkpoint&&coins===9&&points===432&&journey.wallet===65&&JSON.parse(pref('Journey1','{}')).wallet===65;
 hazard('wall');pass(1);tests.protection=inv>0&&v>threshold;pass(2.1);tests.protection&&=!inv;
 v=5;hazard('truck');pass(1);tests.repeatedFail=state==='fail'&&!button.disabled;
 button.click();tests.repeatSpend=journey.wallet===15&&state==='play';
 blank();v=9;hazard('bump');pass(.4);tests.bump=v>0&&v<threshold&&chase===1;
 blank();v=33/3.6;hazard('wall');pass(1.35);tests.escape=v>threshold&&chase>0;pass(3);tests.safe=!chase;
 blank();useSkill();hazard('wall');pass(.5);tests.shield=state==='play'&&!shield&&v>threshold;pass(1.4);collect({type:'guard'});pass(4.9);tests.guard=shield;pass(.2);tests.expiry=!shield;
 blank();changeForm(1);input(0);hazard('tall',travel+4);pass(.48);tests.single=!life&&v===0;
 blank();changeForm(1);input(0);pass(.23);input(0);hazard('tall',travel+3.6);pass(.44);tests.double=state==="play"&&second;pass(.35);useSkill();pass(.68);tests.glide=height>0;changeForm(4);tests.freeSwap=form===4;changeForm(1);changeForm(4);tests.swap=form===4&&cds[1]>0;
 blank();changeForm(4);useSkill();
 for(const type of ['wall','car','truck','tall','bump']){
  const hit=hazard(type);pass(.6);tests['phase_'+type]=phase>0&&!inv&&!lag&&hit.phased===true
 }
 pass(2.1);hazard('wall');pass(.27);tests.phaseExpiry=!phase&&impactFloor>0;
 blank();changeForm(4);useSkill();hazard('gap');pass(.27);tests.phaseGap=life===1&&state==='play'&&recovery>0;
 blank();changeForm(0);input(1);input(0);pass(.06);const normal=[lane,height];
 blank();changeForm(4);input(1);input(0);pass(.06);tests.agility=lane>normal[0]*1.5&&height>normal[1]*1.5;
 pass(.46);tests.quickLanding=!jumping;
 blank();changeForm(3);useSkill();hazard('crate');pass(.46);tests.smash=state==="play"&&!rows.some(e=>e.type==="crate"&&!e.gone);
 blank();changeForm(2);for(let i=0;i<25;i++)collect({type:'coin'});useSkill();tests.glory=glory===7&&lightMeter===0;pass(7.2);tests.lightExpiry=glory===0;
 blank();bends=[{x:10,dir:-1}];input(-1);pass(1);tests.corner=turnStreak===1&&to===0;combo=3;bends=[{x:travel+10,dir:1}];pass(1);tests.miss=combo===0&&damage>0&&state==="play";
 stage=0;
 const rideStats=[];
 function advance(x,step){
  for(let n=0;travel<x&&n<1800&&state==='play';n++){if(step)step();tick(1/144)}
 }
 for(let i=0;i<5;i++)for(let variant=0;variant<2;variant++){
  blank();if(i)changeForm(i);
  const r={kind:'form',x:15,len:40,track:0,bypass:1,variant,hits:0};
  diversions.push(r);formChallenge(r);
  if(i===3&&!variant){lane=2.7*r.bypass;to=r.bypass}
  if(i===2&&variant)lightMeter=100;
  if(!variant&&[0,3,4].includes(i)||i===2&&variant)useSkill();
  let jump=0,boosted=false;
  advance(57,()=>{
   if(boost>0)boosted=true;
   if(i===1){
    const eta=(35-travel)/roadSpeed();
    if(variant&&!jump&&eta<1.03){useSkill();jump++}
    if(!variant&&!jump&&eta<.65){input(0);jump++}
    if(!variant&&jump===1&&eta<.39){input(0);jump++}
   }
   if(i===4&&variant){
    const star=rows.find(e=>!e.gone&&e.x>travel);
    if(star&&star.z/2.7!==to)input(Math.sign(star.z/2.7-to))
   }
  });
  rideStats.push([r.name,r.hits,routeCredit]);
  tests['route'+i+variant]=r.owner===i&&state==='play'&&routeCredit===2;
  if(!variant&&i===0)tests.bash=!shield&&boosted;
  if(!variant&&i===4)tests.shadowGate=r.triggered&&abs(cds[4]-(27-3-(elapsed-4)))<.01;
  if(!variant&&i===3)tests.fireBoxes=cds[3]<19
 }
 for(let i=0;i<5;i++){
  stage=i;blank();nextRow=20;nextTurn=700;offerRide();nextRow=Infinity;
  const r=diversions[0];let acted=false;
  advance(r.x+r.len+1,()=>{
   if(!activeRide||acted)return;
   const eta=(r.x+r.len/2-travel)/roadSpeed();
   if(['tube','ice'].includes(r.kind)){input(2);acted=true}
   else if(eta<.31){input(0);acted=true}
  });
  rideStats.push([r.kind,r.hits,routeCredit]);
  tests['ride_'+r.kind]=!activeRide&&routeCredit===2&&r.entered;
  blank();nextRow=20;nextTurn=700;offerRide();nextRow=Infinity;
  const bypass=diversions[0],stars=rows.filter(e=>e.ride===bypass&&e.type==='coin');
  lane=2.7;to=1;collect({type:'magnet'});advance(bypass.x+bypass.len+1);
  tests['bypass'+i]=stars.some(e=>e.gone)&&!bypass.entered&&!activeRide&&!routeCredit
 }
 stage=0;blank();
 const unguarded={kind:'form',x:15,len:40,track:0,bypass:1,variant:0,hits:0};
 diversions.push(unguarded);formChallenge(unguarded);advance(57);
 tests.noFreeCredit=!unguarded.triggered&&routeCredit===0&&!rideCompleted({...unguarded,hits:9});
 blank();rideIndex=12;nextRow=20;nextTurn=700;offerRide();nextRow=Infinity;
 const weave=diversions[0];
 advance(weave.x+weave.len+1,()=>{
  const star=rows.find(e=>!e.gone&&e.x>travel);
  if(star&&star.z/2.7!==to)input(Math.sign(star.z/2.7-to))
 });
 tests.weave=weave.kind==='weave'&&routeCredit===2&&boost>0;
 const balance=journey.wallet;
 panel('win');tests.credit=journey.wallet===balance+102;
 blank();rideIndex=1;nextRow=125;nextTurn=700;offerRide();nextRow=Infinity;
 changeForm(1);tests.adapt=diversions[0].owner===1&&rows.some(e=>e.type==='tall');
 travel=20;changeForm(3);tests.stable=diversions[0].owner===1;
 for(const kind of Object.keys(trafficLabels)){
  blank();const obstacle=put(23,0,'wall',false,{route:1,j:1});
  setTraffic(obstacle,kind);lane=2.7;to=1;pass(.12);
  const poses=new Set();
  advance(28,()=>poses.add([obstacle.x,obstacle.y,obstacle.z].join()));
  tests[kind]=poses.size>2&&!obstacle.group.failed&&life===1;
 }
 for(const mode of ['duck','single','double']){
  blank();changeForm(1);
  const gate={spec:'DDD',x:roadSpeed()*.65,route:0,kind:'duck',all:true};
  put(gate.x,0,'duck',true,gate);
  if(mode!=='duck')input(0);
  pass(.25);if(mode==='double')input(0);if(mode==='duck')input(2);
  pass(.6);tests['gate_'+mode]=!!gate.failed===(mode==='single')
 }
 blank();cds[1]=9;collect({type:'cool'});tests.cool=cds[1]===4;
 for(const mode of ['stars','jump','straight']){
  for(const speed of [26,49,90,134])for(const sign of [-1,1]){
   stage=speed>80?4:0;blank();changeForm(3);cds[3]=20;mirror=sign;
   travel=speed>80?lengthM*.91:150;v=speed/3.6;
   const r={kind:'form',x:travel+12,len:40,track:sign,bypass:0,variant:0,hits:0};
   diversions.push(r);formChallenge(r);
   const crates=rows.filter(e=>e.type==='crate'),box=crates[0];
   const safe=crates.length===1&&rows.filter(e=>e.type==='coin').every(e=>e.z===0);
   to=mode==='stars'?0:sign;lane=to*2.7;
   let jumped=false;
   advance(r.x+41,()=>{
    if(mode==='jump'&&!jumped&&(box.x-travel)/roadSpeed()<=.315){input(0);jumped=true}
   });
   tests['crate_'+mode+'_'+speed+'_'+sign]=safe&&!!box.group.failed===(mode==='straight')&&
    (mode!=='stars'||r.hits===9)&&!r.burned
  }
 }
 for(let model=0;model<3;model++)for(const move of ['straight','single','double','avoid']){
  for(const speed of [13,25,37]){
   stage=speed===13?0:4;blank();changeForm(move==='double'?1:0);v=speed;
   travel=speed===13?0:(speed===25?2200:8400);
   const g={route:1,j:1},e=put(travel+roadSpeed()*(move==='double'?.69:.305),0,'car',false,g);
   setTraffic(e,'counter',model);
   if(move==='avoid')input(1);
   else if(move!=='straight')input(0);
   if(move==='double'){pass(.27);input(0)}
   pass(.59);
   tests['vehicle_'+model+'_'+move+'_'+speed]=!!g.failed===(move==='straight'||move==='single'&&model>0||move==='double'&&model===2)
  }
 }
 changeForm(3);
 const mixStats=[],specials=[];
 for(let run=0;run<25;run++){
  const i=run%5;
  stage=i;seeded(1+floor(run/5));defaultForm=floor(run/5);start();let next=-1,misses=0,turns=0,nMed=0,nItems=0;
  const seen=new Set(),counts={tube:0,truck:0,twins:0,narrow:0};
  const kinds=new Set(),bins=[0,0,0,0,0],encounters=new Set();
  while(state==='play'&&travel<17000&&elapsed<900){
   let c=atCorner(),g=safeLine.find(a=>a.x>travel);
   if(c&&!c.accepted){input(c.dir);turns++}
   if(activeRide?.kind==='sky'){
    const h=activeRide.roofHazards.find(h=>!h.checked);
    if(h&&to===h.k)input(to===1?-1:1)
   }else if(g&&!c){let eta=(g.x-travel)/roadSpeed();
    if(eta<.7&&to!==g.route)input(Math.sign(g.route-to));
    if(eta<.32&&g.j!==next&&g.all){input(g.kind==='duck'?2:0);next=g.j}
   }
   for(let k=0;k<6;k++)tick(1/144);
   for(let q of safeLine)if(q.failed&&!q.seen){q.seen=1;misses++}
   for(const r of diversions)if(!seen.has(r)){
    seen.add(r);
    if(r.kind==='truck'||r.kind==='tube')counts[r.kind]++;
    if(r.narrow)counts.narrow++
   }
   for(const g of safeLine)if(g.twins&&!seen.has(g)){seen.add(g);counts.twins++}
   for(const q of rows)if(!q.pickup&&q.anchor<=travel&&q.group)encounters.add(q.group);
   for(let q of rows)if(q.dynamic&&!q.measured&&q.anchor<=travel){
    q.measured=true;kinds.add(q.dynamic);bins[Math.min(4,Math.floor(travel/lengthM*5))]++
   }
   for(let q of rows)if(q.pickup&&q.type!=='coin'&&!q.counted){q.counted=true;nItems++;if(q.type==='med')nMed++}
  }
  stats.push([i,state,Math.round(travel),turns,misses,nMed,nItems,life,Math.round(elapsed),crashName])
  mixStats.push([[...kinds],...bins])
  counts.rows=encounters.size+seen.size-counts.twins;counts.seconds=+(elapsed/counts.rows).toFixed(2);
  tests['density_'+run]=counts.seconds<=3&&kinds.has('district');
  specials.push(counts)
 }
 tests.duration=stats.every(a=>a[2]===tracks[a[0]].dist&&abs(a[8]-255)<=15);
 const observed=new Set(mixStats.flatMap(a=>a[0]));
 tests.ramp=[0,.25,.5,.75,1].every(f=>difficultyAt(f*lengthM)===f)&&mixStats.reduce((sum,a)=>sum+a[5]-a[1],0)>0;
 tests.trafficCoverage=[...Object.keys(trafficLabels),'district'].every(k=>observed.has(k));
 // A scheduled sky route can replace an individual tube. Check narrow routes across all forms per map.
 tests.variety=specials.every(c=>c.truck>=1&&c.tube>=1&&c.twins>=5)&&tracks.every((_,i)=>specials.some((c,j)=>j%5===i&&c.narrow>0));
 blank();travel=lengthM-100;elapsed=clock=315;tick(.01);
 tests.noEarlyFinish=state==='play'&&travel<lengthM;
 panel('pause');const frozen=elapsed;tick(.1,50);tests.frozen=elapsed===frozen;
 resume();travel=lengthM-.01;tick(.01);tests.distanceEnd=state==='win'&&travel===lengthM;
 tests.completed=journey.open===4&&journey.wallet>=500&&journey.records.filter(Boolean).length===5;
 randRow=random;return {stats,tests,rideStats,mixStats,specials}
})()`);
const failures=Object.keys(results.tests).filter(k=>!results.tests[k]);
console.log(JSON.stringify(results),errors);
assert.deepEqual(failures,[],'Failed checks: '+failures.join(', '));assert(results.stats.every(a=>a[4]===0&&a[3]>0&&a[1]==='win'&&a[5]===0));assert.deepEqual(errors,[])
}finally{await b.close()}
})()
