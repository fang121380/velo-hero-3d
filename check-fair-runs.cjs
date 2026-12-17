// Replay complete courses with the game simulation. A route-aware controller
// reads the nearest hazards, but only issues the same directions as a player.
// No rendering, teleports, invulnerability or edited obstacles.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const chrome=process.env.CHROME_BIN||process.env.VELO_CHROMIUM;
 const b=await chromium.launch({...chrome?{executablePath:chrome}:{channel:'chrome'},args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
  await p.goto(pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href+'?lab=1');
  const repetitions=Number(process.argv[3]||2);
  assert(Number.isInteger(repetitions)&&repetitions>0);
  const stats=await p.evaluate(async reps=>{
   muted=true;
   let runs=0,won=0,seconds=0,banked=0,perfectRows=0,collisions=0,inputs=0,skids=0,misses=0;
   let slowest=0,fastest=Infinity,peakRows=0,peakRoad=0,peakSpecial=0;
   const failures=[],mapStats=[],kinds={};
   let seed=1;
   randRow=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const hit=collide;
   collide=e=>{
    collisions++;kinds[e.type]=(kinds[e.type]||0)+1;
    hit(e);
   };
   for(const rider of ['','cow','titan']){
    menu();
    if(!await choosePilot(rider))throw Error('Missing rider '+rider);
    for(let f=0;f<(rider?1:5);f++)for(let m=0;m<5;m++)for(let r=0;r<reps;r++){
     const n=runs++,initial=seed=(0x8d5a5129+Math.imul(n+1,0x9e3779b1))>>>0;
     stage=m;defaultForm=f;start();
     if(form!==f||pilotId!==rider)throw Error('Wrong loadout '+[m,f,rider]);
     let lastSide=-1,lastAction=null;
     const before=collisions;
     const side=k=>{
      if(to!==k&&elapsed-lastSide>=.11){
       input(Math.sign(k-to));lastSide=elapsed;inputs++
      }
     };
     const jump=(g,low=false)=>{
      if(g===lastAction)return;
      input(low?2:0);inputs++;lastAction=g
     };
     const steerDrone=h=>{
      if(h&&!h.checked&&to===h.k&&(h.x-travel)/roadSpeed()<.61)side(h.k?0:1)
     };
     const dt=1/144;
     while(state==='play'&&elapsed<340){
      const c=atCorner(),g=safeLine.find(g=>!g.cleared&&g.x>travel);
      if(flightActive())steerDrone(flightHazards[0]);
      else if(droppingFlight){}
      else if(activeRide?.kind==='sky'){
       const deck=activeRide;
       if(deck.airHazard&&!deck.airHazard.checked&&!deck.landed)steerDrone(deck.airHazard);
       else{
        const h=deck.roofHazards.find(h=>!h.checked&&!h.gone&&h.d+deck.x>travel);
        if(h&&(h.d+deck.x-travel)/roadSpeed()<.61&&to===h.k)side(h.k?0:h.safe||1)
       }
      }else if(c){
       if(!c.accepted){input(c.dir);inputs++}
       if(c.accepted&&tide.mult<4&&!jumping&&(c.x-travel)/roadSpeed()<.28)jump(c)
      }else if(g){
       const eta=(g.x-travel)/roadSpeed();
       // Side walls block late lane changes, so commit before the entry.
       const deck=g.spec==='...'&&!g.challenge&&diversions.find(d=>g.x>d.x&&g.x<d.x+d.len);
       if(deck){
        if(travel<deck.x&&(deck.x-travel)/roadSpeed()<.62)side(deck.track);
        else if(travel>=deck.x&&!deck.entered){
         const e=rows.find(e=>e.group===g&&!e.pickup&&!e.gone);
         if(e&&Math.round(e.baseZ/2.7)===to){
          if(e.sideExit!=null)side(e.sideExit);
          else if(eta<.32)jump(g,m===2||m===3)
         }
        }
       }else{
        if(eta<.62)side(g.route);
        if(eta<.32&&g.all)jump(g,g.kind==='duck')
       }
      }
      const priorLag=lag,priorPenalty=damage;
      for(let k=0;k<6&&state==='play';k++)tick(dt);
      // Flight may end on the exact step a bypassed turn is removed.
      // Count actual penalties rather than turns without manual input.
      if(damage>priorPenalty)misses++;
      if(lag>priorLag)skids++;
      peakRows=max(peakRows,rows.length);peakRoad=max(peakRoad,bonusRoad.length);peakSpecial=max(peakSpecial,diversions.length);
      if(!Number.isFinite(travel+elapsed+v+height+points)||!Number.isSafeInteger(points)||points<0||tide.fish>5)throw Error('Invalid state '+[m,f,rider,initial,travel]);
     }
     seconds+=elapsed;banked+=tide.banks;perfectRows+=perfect;
     if(state==='win'){
      won++;slowest=max(slowest,elapsed);fastest=min(fastest,elapsed)
     }
     const t=mapStats[m]??={map:levels[m],runs:0,wins:0,collisions:0,score:0};
     t.runs++;t.wins+=+(state==='win');t.collisions+=collisions-before;t.score+=points;
     if((state!=='win'||collisions!==before)&&failures.length<18)failures.push({m,f,rider,initial,state,travel,crashName,collisions:collisions-before})
    }
   }
   return {runs,won,seconds:Math.round(seconds),fastest:+fastest.toFixed(2),slowest:+slowest.toFixed(2),inputs,banked,perfectRows,peakRows,peakRoad,peakSpecial,misses,skids,collisions,kinds,failures,mapStats}
  },repetitions);
  console.log(JSON.stringify(stats,null,2));
  assert.equal(stats.runs,35*repetitions);
  assert.equal(stats.won,stats.runs,'all generated rides reachable');
  assert.equal(stats.collisions,0,'a clear path remains through all observed hazards');
  assert.equal(stats.misses,0,'all required turns received in time');
  assert.equal(stats.skids,0,'no hidden rough terrain on these paths');
  assert(stats.peakRows<420&&stats.peakRoad<150&&stats.peakSpecial<10);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
