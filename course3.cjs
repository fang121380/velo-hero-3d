const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
 try{
 const p=await b.newPage({offline:true});p.on('pageerror',e=>console.error(e));await p.goto('file://'+process.cwd()+'/v3.html');
 const r=await p.evaluate(`(()=>{
 muted=true;let out=[],failures=[];
 for(let i of [0,1,2,3,3,3,3]){
  stage=i;start();let count=0,next=-1,t=0;
  while(state==='play'&&travel<17800&&elapsed<900){
   let g=safeLine.find(a=>a.x>travel);
   if(g){
    let eta=(g.x-travel)/v;
    if(eta<.75&&to!==g.route)input(Math.sign(g.route-to));
    if(eta<.358&&g.j!==next&&g.all){input(g.kind==='duck'?2:0);next=g.j}
   }
   let dt=1/12;
   for(let k=0;k<12;k++)tick(dt/12);
   for(let q of safeLine)if(q.failed&&!q.seen){q.seen=1;failures.push([i,q.j,q.kind,travel,q.x,lane,q.route,v,height,duck]);}
   count=Math.max(count,rows.length);
  }
  out.push({stage,state,travel,elapsed,count,perfect,coins,life,topSpeed,points})
 }
 return {out,failures:failures.slice(0,10)}
 })()`);
 console.log(r);assert(!r.failures.length);assert(r.out.every(o=>o.stage===3?o.travel>=17800:o.state==='win'));
 } finally{await b.close()}
})();
