const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const url=process.argv[2]||'file://'+process.cwd()+'/releases/game.html',errors=[];
const p=await b.newPage({hasTouch:true,isMobile:true,offline:url.startsWith('file:'),viewport:{width:390,height:844}});
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
await p.goto(url,{timeout:26000});let ev=s=>p.evaluate(s),tap=s=>p.tap(s),wait=n=>p.waitForTimeout(n);
await tap('#start');await tap('#skill');await wait(240);
assert(await ev('shieldTime>0&&cds[0]>0'));
await tap('#switcher');await tap('#choices button:nth-child(2)');assert(await ev('swapCD>0&&form===1'));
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
await ev("window.voices=audio.createAnalyser();soundBus.connect(voices);voiceUntil=0;lastLine=-10;playTake('crash')");await wait(250);
assert(await ev('lineNode.buffer.duration>40&&lineNode.buffer.duration<41'));
assert(await ev('Promise.all([0,1,2,3].map(k=>clip(k).then(b=>b.duration<[41,11.5,61,18][k]))).then(a=>a.every(Boolean))'));
await ev("window.steadyGain=musicBus.gain.value;window.sameTrack=trackNode.s;for(let k of ['turnLeft','warnUp','shield','skill','jump','crash'])sfx(k);life=1;");
await wait(230);
assert(await ev('Math.abs(musicBus.gain.value-steadyGain)<.002&&trackNode.s===sameTrack&&trackNode.s.playbackRate.value===1'));
console.log('music independence, trimmed audio, mute and pause verified');
for(let [width,height] of [[320,568],[844,390],[768,1024],[1024,768]]){
 await p.setViewportSize({width,height});await wait(160);await ev('menu()');await tap('#start');await wait(110);
 await swipe(-85,0);assert(await ev('to===-1'));await tap('#switcher');await tap('#choices button:nth-child(4)');await tap('#skill');assert(await ev('smash>0'));
 await tap('#pause');await tap('#next');console.log(width,height,'ok')
}
let results=await ev(`(()=>{
 muted=true;let stats=[],tests={};
 function pass(n){for(let j=0;j<n*150;j++)tick(1/150)}
 function blank(){start();nextRow=Infinity;rows=[];bends=[];safeLine=[]}
 function hazard(t,x=travel+2){put(x,0,t,false,{})}
 blank();hazard('wall');pass(.4);tests.hit=life===2;pass(1.5);hazard('wall');pass(1.9);hazard('wall');pass(.99);tests.fail=state==='fail'&&life===0;
 blank();useSkill();hazard('wall');pass(.5);tests.shield=life===3&&!shield;pass(1.4);for(let j=0;j<5;j++)collect({type:'coin'});pass(4.9);tests.five=shield;pass(.2);tests.expiry=!shield;
 blank();changeForm(1);input(0);hazard('tall',travel+4);pass(.48);tests.single=life===2;
 blank();changeForm(1);input(0);pass(.23);input(0);hazard('tall',travel+3.6);pass(.44);tests.double=life===3&&second;pass(.35);useSkill();pass(.68);tests.glide=height>0;changeForm(4);tests.swapLock=form===1;pass(5);changeForm(4);tests.swap=form===4&&cds[1]>0;
 useSkill();hazard('wall');pass(.49);tests.phase=life===3&&!phase;
 blank();changeForm(3);useSkill();hazard('crate');pass(.46);tests.smash=life===3&&rows[0].gone;
 blank();changeForm(2);for(let i=0;i<25;i++)collect({type:'coin'});useSkill();tests.glory=glory===7&&lightMeter===0;pass(7.2);tests.lightExpiry=glory===0;
 blank();bends=[{x:10,dir:-1}];input(-1);pass(1);tests.corner=turnStreak===1&&to===0;combo=3;bends=[{x:travel+10,dir:1}];pass(1);tests.miss=combo===0&&damage>0&&life===3;
 for(let i of [0,1,2,3,3]){
  stage=i;start();let next=-1,misses=0,turns=0,nMed=0,nItems=0;
  while(state==='play'&&travel<17000&&elapsed<900){
   let c=atCorner(),g=safeLine.find(a=>a.x>travel);
   if(c&&!c.accepted){input(c.dir);turns++}
   if(g&&!c){let eta=(g.x-travel)/v;
    if(eta<.78&&to!==g.route)input(Math.sign(g.route-to));
    if(eta<.358&&g.j!==next&&g.all){input(g.kind==='duck'?2:0);next=g.j}
   }
   for(let k=0;k<12;k++)tick(1/144);
   for(let q of safeLine)if(q.failed&&!q.seen){q.seen=1;misses++}
   for(let q of rows)if(q.pickup&&q.type!=='coin'&&!q.counted){q.counted=true;nItems++;if(q.type==='med')nMed++}
  }
  stats.push([i,state,Math.round(travel),turns,misses,nMed,nItems,life])
 }
 return {stats,tests}
})()`);
console.log(results,errors);assert(Object.values(results.tests).every(Boolean));assert(results.stats.every(a=>a[4]===0&&a[3]>0&&(a[0]===3?a[2]>=17000:a[1]==='win')));assert.deepEqual(errors,[])
}finally{await b.close()}
})()
