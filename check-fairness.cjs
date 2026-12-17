// Controlled fixtures and generator scans. For complete input-only course
// replays (without repositioning the rider), run check-fair-runs.cjs as well.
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
  const stats=await p.evaluate(()=>{
   muted=true;
   let seed=0x23ea72c5;
   randRow=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const step=seconds=>{for(let i=0;i<Math.ceil(144*seconds)&&state==='play';i++)tick(1/144)};
   const reset=(s,t=112)=>{
    stage=s;defaultForm=0;start();elapsed=clock=t;
    rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity
   };
   function gate(s,x,j,kind,time,ducking=true){
    reset(s,time);v=paceAt(x)/3.6;travel=x-roadSpeed()*.35;
    const e=put(x,0,'wall',false,{j,route:1});setTraffic(e,kind);
    if(ducking)input(2);
    step(.65);
    return !!e.group.hit
   }
   const slopes={replays:0,duckHits:0,standingHits:0,generated:0,generatedHits:0};
   for(let s=0;s<5;s++){
    stage=s;defaultForm=0;start();
    let slope=0,peak=140;
    for(let x=140;x<lengthM-50;x++){
     const steepness=abs(incline(x));
     if(steepness>slope){slope=steepness;peak=x}
    }
    for(let j=30;j<125;j++)for(const kind of ['shutter','blade']){
     slopes.replays++;slopes.duckHits+=+gate(s,peak,j,kind,112)
    }
   }
   const routes={generated:0,groups:0,hazards:0,blocked:0,roofItems:0,crowded:0,roofHazards:0,brokenPaths:0};
   const samples=[];
   for(let s=0;s<5;s++)for(let run=0;run<50;run++){
    stage=s;defaultForm=run%5;start();routes.generated++;
    // Inspect full generated courses. No collision claims from this scan.
    for(let x=10;x<lengthM;x+=25){travel=x;elapsed=255*x/lengthM;v=paceAt(x)/3.6;extendCourse()}
    routes.groups+=safeLine.length;
    for(const e of rows){
     if(e.pickup)continue;
     routes.hazards++;
     if(!e.group.all&&e.baseZ===e.group.route*2.7)routes.blocked++;
     if(e.dynamic==='shutter'||e.dynamic==='blade')samples.push({s,x:e.anchor,j:e.group.j,kind:e.dynamic})
    }
    for(const r of diversions){
     if(r.kind!=='sky')continue;
     let last;
     for(const h of r.roofHazards){
      routes.roofHazards++;
      if(h.safe!=null&&(h.safe===h.k||last!=null&&(abs(h.safe-last)>1||h.k===last)))routes.brokenPaths++;
      last=h.safe
     }
     for(const item of [...r.roofPickups,...r.roofBoosts]){
      routes.roofItems++;
      if(r.roofHazards.some(h=>h.k===item.k&&abs(h.d-item.d)<8))routes.crowded++
     }
    }
   }
   for(const {s,x,j,kind} of samples){
    slopes.generated++;
    slopes.generatedHits+=+gate(s,x,j,kind,255*x/tracks[s].dist)
   }
   // Closed gates still reject a rider who stays upright.
   for(const s of [1,4]){
    for(let j=30;j<125;j++){
     slopes.standingHits+=+gate(s,tracks[s].dist*.52,j,'shutter',112,false)
    }
   }

   const flanks={scenarios:0,hits:0,missedCues:0};
   for(let s=0;s<5;s++)for(const k of [-1,1])for(let j=0;j<30;j++){
    // Enter the outside shoulder after missing the central ramp. A lateral
    // escape is blocked. React to the actual hint after about 105 ms.
    reset(s,120);
    travel=lengthM*.47;v=paceAt(travel)/3.6;to=k;lane=2.7*to;
    const r={kind:'trestle',track:0,bypass:-k,x:travel,len:72,hits:0};
    diversions=[r];
    const g={x:travel+36,route:-k,spec:'...',sign:mirror,kind:'lane',j};
    safeLine=[g];
    const e=put(g.x,k*mirror,'wall',false,g);setTraffic(e,'district');
    let t=null,pressed=false,dir;
    for(let i=0;i<175&&state==='play'&&travel<g.x+3;i++){
     tick(1/144);
     if(t===null&&notice.includes('现在')){
      t=elapsed;dir=notice.includes('俯身')?2:0
     }
     if(t!==null&&!pressed&&elapsed-t>.10){input(dir);pressed=true}
    }
    flanks.scenarios++;
    if(!pressed)flanks.missedCues++;
    if(e.group.hit||!life)flanks.hits++
   }
   const magnets={landings:0,lateCoins:0,normalCoins:0};
   const collectBefore=collect;
   collect=e=>{
    if(e.kind==='magnet'){
     if(e.x<travel-.98||droppingFlight)magnets.lateCoins++;
     else magnets.normalCoins++
    }
    collectBefore(e)
   };
   seed=0x23ea72c5;
   for(let i=0;i<50;i++){
    reset(i%5,125);travel=lengthM*.52;v=paceAt(travel)/3.6;
    collect({type:'magnet'});step(1.1);collect({type:'flight'});step(1.33);
    input(1);input(1);step(.425);
    if(!droppingFlight&&!flightActive()&&magnet>0)magnets.landings++
   }
   collect=collectBefore;
   const warnings={twins:0,drone:0};
   reset(3);travel=700;v=21;
   const group={x:travel+14,j:7,route:0,twins:true};
   const sound=sfx;
   sfx=()=>warnings.twins++;
   for(const side of [-1,1]){
    const e=put(group.x,side,'car',false,group);
    setTraffic(e,'counter',2);moveTraffic(e)
   }
   sfx=sound;
   for(const k of [-1,0,1]){
    notice='';to=k;
    checkAirHazard({x:travel+.48*roadSpeed(),k});
    if(notice.includes('无人机')&&notice.includes(k<0?'右移':k>0?'左移':'换道'))warnings.drone++
   }
   return {slopes,routes,flanks,magnets,warnings}
  });
  console.log(JSON.stringify(stats,null,2));
  const {slopes,routes,flanks,magnets,warnings}=stats;
  assert.equal(slopes.duckHits,0,'crouched clearance on slopes');
  assert(slopes.generated>100&&slopes.generatedHits===0,'generated gate clearances');
  assert(slopes.standingHits>40,'closed gates still stop upright riders');
  assert(routes.hazards>10000&&routes.blocked===0,'each lane group has a bypass');
  assert(routes.roofItems>500&&routes.crowded===0&&routes.brokenPaths===0,'roof path and reward spacing');
  assert.equal(flanks.hits+flanks.missedCues,0,'actionable cues on both sides of a raised route');
  assert(magnets.normalCoins>50&&magnets.landings===50&&magnets.lateCoins===0,'no retroactive magnet awards on descent');
  assert.deepEqual(warnings,{twins:1,drone:3});
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
