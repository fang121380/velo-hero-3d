const {chromium}=require('playwright-core'), assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
const b=await chromium.launch({...process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'},args:['--enable-unsafe-swiftshader',...(process.env.SOFTWARE_GPU?['--use-angle=swiftshader']:[])]});
try{
const p=await b.newPage({offline:true,viewport:{width:480,height:360}});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto(pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href);
const count=+process.argv[3]||120;
const result=await p.evaluate(count=>{
 const stats=[];const med=(arr)=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)];
 for(let i=0;i<4;i++){
  let threeInRow=0, firstPastSafeWindow=0;const first=[],gaps=[],positions=new Set(),fullFingerprints=new Set(),types={},countRoad=[],countRoof=[],sparse=[],overflow=[],beginStars=new Set(),minGap={flight:1,shoes:1},bins=[0,0,0,0],flightRounds=[0,0,0,0,0,0],strips=[];
  for(let run=0;run<count;run++){
   stage=i;defaultForm=run%5;start();v=paceAt(0)/3.6;
   // Run the real procedural generator with browser entropy; no seeded override.
   for(let x=0;x<lengthM;x+=25){travel=x;elapsed=255*x/lengthM;v=paceAt(x)/3.6;extendCourse()}
   const items=rows.filter(e=>e.pickup&&e.type!=='coin').sort((a,b)=>a.x-b.x);
   const road=items.filter(e=>!e.ride),roof=items.filter(e=>e.roofPickup);
   if(rows.some(e=>e.pickup&&e.x>lengthM))overflow.push(run);
   countRoad.push(road.length);countRoof.push(roof.length);if(!road.length)continue;
   const f=road[0];first.push(f.x);
   if(f.x<74||f.x>97)firstPastSafeWindow++;
   for(let j=2;j<road.length;j++)if(road[j].type===road[j-1].type&&road[j].type===road[j-2].type)threeInRow++;
   positions.add(Math.round(f.x));beginStars.add(rows.filter(e=>e.type==='coin'&&e.x<74).map(e=>Math.round(e.x*10)).join(','));
   fullFingerprints.add(road.map(e=>[e.type,Math.round(e.x),e.z].join(':')).join('|'));
   const flight=items.filter(e=>e.type==='flight'),shoes=items.filter(e=>e.type==='shoes');
   flightRounds[flight.length]=(flightRounds[flight.length]||0)+1;
   for(const e of items){types[e.type]=(types[e.type]||0)+1;if((e.type==='flight'&&e.x<lengthM*.25)||(e.type==='shoes'&&e.x<lengthM*.10))sparse.push([e.type,e.x])}
   for(const xs of [flight,shoes])for(let j=1;j<xs.length;j++)minGap[xs[j].type]=Math.min(minGap[xs[j].type],(xs[j].x-xs[j-1].x)/lengthM);
   for(let j=1;j<road.length;j++)gaps.push(road[j].x-road[j-1].x);
   for(const e of road)bins[Math.min(3,Math.floor(e.x/lengthM*4))]++;
   strips.push(road.slice(0,4).map(e=>Math.round(e.x)));
  }
  stats.push({map:levels[i],firstRange:[+Math.min(...first).toFixed(1),+Math.max(...first).toFixed(1)],uniqueFirstMeters:positions.size,distinctRuns:fullFingerprints.size,startStarLayouts:beginStars.size,medianRoad:med(countRoad),medianRoof:med(countRoof),medianRoadGap:+med(gaps).toFixed(1),roadGap:[+Math.min(...gaps).toFixed(1),+Math.max(...gaps).toFixed(1)],minFlightGapPct:+(100*minGap.flight).toFixed(2),minShoeGapPct:+(100*minGap.shoes).toFixed(2),types,bins,flightRounds,threeInRow,firstPastSafeWindow,overflow:overflow.length,early:sparse.length,samples:strips.slice(0,3)});
 }
 return {crypto:!!globalThis.crypto?.getRandomValues,count,stats};
},count);
console.log(JSON.stringify(result,null,2));assert.equal(result.stats.length,4);assert(result.stats.every(x=>x.distinctRuns===count&&x.startStarLayouts===count&&x.early===0&&x.overflow===0&&x.minFlightGapPct>=27&&x.firstPastSafeWindow===0&&x.threeInRow===0));assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
