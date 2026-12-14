// Verify the actual text a player sees for the generated ramp-jump window.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const chrome=process.env.CHROME_BIN||process.env.VELO_CHROMIUM;
 const b=await chromium.launch({...chrome?{executablePath:chrome}:{channel:'chrome'},args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:640,height:480}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve('releases/game.html')).href);
  const results=await p.evaluate(()=>{
   muted=true;
   const cue='#msg';
   const scenarios=[];
   for(const [f,x,needsDrop] of [[1,9712,false],[4,9707,false],[1,13230,true]]){
    let n=1;
    randRow=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    stage=3;defaultForm=f;start();
    for(travel=0;travel<lengthM;travel+=29){elapsed=255*travel/lengthM;extendCourse()}
    const r=diversions.find(r=>Math.abs(r.x-x)<1&&(r.kind==='truck'||r.kind==='trestle'));
    if(!r)throw Error('Missing deterministic ramp fixture '+[f,x]);
    travel=r.x-10;elapsed=clock=255*travel/lengthM;v=paceAt(travel)/3.6;to=r.track;lane=to*2.7;speedFx=clamp(roadSpeed()/65);
    rows=rows.filter(e=>e.anchor>=travel-5&&e.anchor<=r.x+r.len+9);
    safeLine=safeLine.filter(g=>g.x>=travel-5&&g.x<=r.x+r.len+9);
    diversions=[r];bends=[];nextRow=Infinity;
    let up=false,down=false;
    for(let i=0;i<1000&&travel<=r.x+r.len+15&&state==='play';i++){
     tick(1/144);hud();
     const tip=$(cue).textContent;
     if(!up&&tip==='↑ 现在跳'){up=true;input(0)}
     if(up&&!down&&tip==='↓ 现在落地'){down=true;input(2)}
    }
    const clear=!['↑ 现在跳','↓ 现在落地'].includes($(cue).textContent);
    scenarios.push({form:f,x:r.x,up,down,needsDrop,hits:r.hits,credit:routeCredit,clear,living:life})
   }
   return scenarios
  });
  console.log(results);
  assert(results.every(r=>r.up&&(!r.needsDrop||r.down)&&r.hits>=7&&r.credit===2&&r.clear&&r.living===1));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
