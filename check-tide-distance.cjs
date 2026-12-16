const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({offline:true});
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href);
 let stats=await p.evaluate(async()=>{
  muted=true;let peaks=[0,0,0,0,0,0,0],finishes=0,seconds=0,payouts=0;
  for(let id of ['cow','titan','']){
   menu();if(!await choosePilot(id))throw Error(id);
   for(let i=0;i<5;i++){stage=i;
    start();let seed=127+stage;
    randRow=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    let last=-1;
    while(state==='play'&&elapsed<360){
     const c=atCorner(),g=safeLine.find(g=>g.x>travel);
     if(c){if(!c.accepted)input(c.dir);
      if(tide.mult<4&&!jumping&&(c.x-travel)/roadSpeed()<.28)input(0)
     }else if(activeRide?.kind==='sky'){
      const h=activeRide.roofHazards.find(h=>!h.checked);
      if(h&&to===h.k)input(to===1?-1:1)
     }else if(g){
      const eta=(g.x-travel)/roadSpeed();
      if(eta<.7&&to!==g.route)input(Math.sign(g.route-to));
      if(eta<.32&&g.j!==last&&g.all){input(g.kind==='duck'?2:0);last=g.j}
     }
     for(let k=0;k<6;k++)tick(1/144);
     [rows,safeLine,bends,diversions,bits,activityItems,bonusRoad].forEach((a,i)=>peaks[i]=max(peaks[i],a.length))
    }
    if(state!=='win')throw Error([id,stage,state,travel,crashName].join());
    finishes++;seconds+=elapsed;payouts+=tide.banks
   }
  }
  return {peaks,finishes,seconds,payouts}
 });
 console.log(stats);assert(stats.peaks[0]<500&&stats.peaks[3]<10&&stats.payouts>30)
}finally{await b.close()}})()
