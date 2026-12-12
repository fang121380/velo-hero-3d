const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const url=process.argv[2]||'file://'+process.cwd()+'/game.html',errors=[],requests=[];
const p=await b.newPage({offline:url.startsWith('file:'),hasTouch:true});
p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
p.setDefaultTimeout(4500);await p.goto(url);
let ev=s=>p.evaluate(s), tap=s=>p.tap(s),wait=d=>p.waitForTimeout(d);
for(let [width,height] of [[390,844],[844,390],[1280,720]]){
 await p.setViewportSize({width,height});await tap('#style');await tap('#start');await wait(160);
 assert(await ev("state==='play' && audio?.state==='running'"));
 await tap('#left');await wait(180);assert(await ev('lane<-1'));
 await tap('#right');await tap('#jump');await wait(160);assert(await ev('height>.1'));
 await tap('#pause');let x=await ev('[clock,travel,v,magnet,boost]');await wait(230);assert.deepEqual(x,await ev('[clock,travel,v,magnet,boost]'));
 await tap('#next');await wait(110);assert(await ev('clock')>x[0]);await p.keyboard.press('p');await tap('#back');
 console.log(width,'controls + audio + pause OK')
}
await tap('#mute');await tap('#start');
console.log(await p.evaluate(()=>{
 let report=[];
 function check(c,s){if(!c)throw Error(s)}
 function playOne(i,frame){
  stage=i;start();let fastest=0,jumps=0,boostJump=0,hitCount=0,untilInput=0;
  for(let time=0;time<110&&state==='play';time+=frame){
   const row=safeLine.find(r=>r.x>travel-10.6);
   if(row){
    if(to!==row.route&&time>=untilInput){input(Math.sign(row.route-to));untilInput=time+.2}
    if(row.all&&!jumping&&(row.x-travel)/v<=.47&&row.x>travel){
     input(0);jumps++;if(boost>0)boostJump++
    }
   }
   for(let j=0;j<Math.ceil(frame*100);j++)tick(frame/Math.ceil(frame*100));
   if(inv>0)hitCount++;fastest=Math.max(fastest,v*3.6)
  }
  check(state==='win'&&life===3&&hitCount===0,'failed '+JSON.stringify({stage,life,travel,state,hitCount}));
  check(coins>=totalCoins*.7,'coins');check(fastest<=tracks[i].cap*1.22+.01,'uncapped speed');
  return {stage,frame,lengthM,coins,totalCoins,points,jumps,boostJump,fastest,ending:v*3.6,time:elapsed}
 }
 for(let f of [.1,1/60])for(let i=0;i<3;i++)report.push(playOne(i,f));
 let stepN=n=>{for(let j=0;j<n;j++)tick(.01)};
 stage=0;start();stepN(9000);check(state==='fail'&&life===0,'idle loss '+state);
 start();rows=[];const before=v;
 const obstacle=type=>({type,z:0,x:travel+.4,anchor:travel+.4});
 rows.push(obstacle('cone'),obstacle('crate'));stepN(4);check(life===2&&v<before*.7&&inv>1&&tremor>0,'collision');
 render();stepN(235);check(v>before*.97,'speed recovery');
 collect({type:'med'});collect({type:'med'});check(life===3,'med');
 for(let i=0;i<5;i++)collect({type:'coin'});check(shield&&combo===5,'charge');rows.push(obstacle('wall'));stepN(2);check(!shield&&life===3&&!combo,'shield');
 collect({type:'magnet'});rows.push({type:'coin',pickup:true,z:2.7,x:travel+3});stepN(50);check(coins===6,'magnet pull');
 collect({type:'boost'});stepN(120);check(rush>.97,'boost');panel('pause');const buff=[boost,magnet,travel];stepN(150);check(String(buff)===String([boost,magnet,travel]),'frozen buffs');resume();stepN(520);
 check(!boost&&!magnet&&rush<.01,'expired');
 for(let type of ['pool','jump','wall','car','cone','crate']){start();rows=[obstacle(type)];stepN(3);check(life===2,'missed '+type)}
 for(let t of ['pool','jump']){start();rows=[];input(0);stepN(33);rows=[obstacle(t)];stepN(35);check(life===3,'jump failed '+t)}
 check(!gl.getError(),'graphics error');return report
}));
await p.reload();assert(await ev('muted&&best.length===3&&best.every(n=>n>0)'));assert.deepEqual(errors,[]);console.log('storage, immunity, all obstacles, powerups, failure OK',requests);await b.close()
}finally{await b.close()}})()
