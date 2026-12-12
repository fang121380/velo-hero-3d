const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});try{
const url=process.argv[2]||'file://'+process.cwd()+'/v3.html';
const p=await b.newPage({offline:url.startsWith('file:'),hasTouch:true,isMobile:true,deviceScaleFactor:2,viewport:{width:390,height:844}});
let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
const cd=await p.context().newCDPSession(p);
let ev=s=>p.evaluate(s), tap=s=>p.tap(s),wait=d=>p.waitForTimeout(d);
p.setDefaultTimeout(4500);await p.goto(url,{timeout:18000});
async function swipe(dx,dy){
 let {width,height}=p.viewportSize(),x=width*.49,y=height*.68;
 for(let [type,i] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',1]]){
  await cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*i,y:y+dy*i,id:1}]})
 }
}
assert.equal(await ev('stage'),3);assert(!await p.locator('#controls,#jump,#left,#right').count());
for(let i=0;i<5;i++)await tap('#style');
assert.equal(await ev('form'),0);
for(let [width,height] of [[390,844],[844,390],[768,1024],[1024,768],[320,568],[667,375]]){
 await p.setViewportSize({width,height});await wait(130);
 await tap('#start');await wait(100);
 assert(await ev("state==='play' && audio?.state==='running'"));
 await swipe(-88,3);assert.equal(await ev('to'),-1);await swipe(93,-2);assert.equal(await ev('to'),0);
 await swipe(2,-93);assert(await ev('jumping>0'));
 await swipe(0,82);await wait(151);assert(await ev('duck>.4&&height===0'));
 await swipe(1,-92);assert(await ev('jumping>0'));
 await tap('#pause');let x=await ev('travel');await wait(135);assert.equal(await ev('travel'),x);
 await tap('#next');await wait(160);assert(await ev('travel')>x);
 await swipe(0,77);await p.setViewportSize({width:height,height:width});await wait(190);
 assert.equal(await ev('state'),'pause');await tap('#back');console.log(width,height,'swipes, pause and rotation ok')
}
await tap('#start');await ev(`window.an=audio.createAnalyser();master.connect(an);sfx('crash','car');sfx('magnet');sfx('med');sfx('break');sfx('boost');sfx('combo');sfx('perfect');sfx('expire');sfx('danger');sfx('sector');sfx('shield');sfx('finish');sfx('fail')`);
await wait(120);
let lev=await ev('(()=>{let a=new Float32Array(an.fftSize);an.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))})()');console.log('audio level',lev);assert(lev>0);
await tap('#mute');await tap('#pause');await ev("$('#fxvol').value=63;$('#fxvol').dispatchEvent(new Event('input'))");
console.log(await ev(`(()=>{
let checks={};start();
for(let j=0;j<5;j++)collect({type:'coin'});
checks.shield=shield&&coins===5;let hit=()=>collide({type:'crate',group:{},z:0});
hit();checks.absorb=!shield&&life===3&&combo===0&&inv>1;
rows=[];safeLine=[];nextRow=Infinity;for(let i=0;i<250;i++)tick(.006);
hit();checks.damage=life===2&&damage>1&&v<9;
collect({type:'med'});collect({type:'med'});checks.heal=life===3;
collect({type:'boost'});collect({type:'magnet'});checks.bonus=boost===3&&magnet===6;
for(let i=0;i<1100;i++)tick(.006);checks.expiry=boost===0&&magnet===0&&v<15;
start();rows=[];safeLine=[];nextRow=Infinity;points=9876;
for(let i=0;i<3;i++){let x=travel+1;for(let n=0;n<3;n++)put(x,0,'wall',false,{});for(let j=0;j<300;j++)tick(.006);checks['impact'+i]=life===2-i}
checks.fail=state==='fail'&&best[3]>=9876;
if(!Object.values(checks).every(Boolean))throw Error(JSON.stringify(checks));return checks
})()`));
await p.reload({timeout:18000});assert(await ev("muted && $('#fxvol').value==='63' && best[3]>=9876"));assert.deepEqual(errors,[]);console.log('refresh and settings OK',url);
}finally{await b.close()}
})();
