/* Read original interleaved mesh buffers in disposable Chrome only.
Use to spot accidental width/height/origin changes between art revisions. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const game=resolve(process.argv[2]||'releases/game.html');
const out=resolve(process.argv[3]||'baseline/mesh-bounds.json');
(async()=>{
 const b=await chromium.launch({...(process.env.VELO_CHROMIUM ? {executablePath:process.env.VELO_CHROMIUM} : {channel:'chrome'}),args:['--enable-unsafe-swiftshader','--disable-background-networking','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({offline:true});
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(game).href,{timeout:90000});
  const report=await p.evaluate(()=>{
   stage=0;
   const ride=typeof routeKit!=='undefined'?routeKit[0]:null;
   const skin=typeof trafficSkins!=='undefined'?trafficSkins:null;
   const hardware=(id,old)=>typeof dynamicRoadArt==='function'?dynamicRoadArt(id,old):old;
   const gates=typeof challengeDoorsByStage!=='undefined'?challengeDoorsByStage[stage]:challengeDoors;
   const entries={
    ...meshes,sportCounter:skin?skin.mesh(0,stage):carMesh,van:skin?skin.mesh(1,stage):fleet[0],bus:skin?skin.mesh(2,stage):fleet[1],
    piston:hardware('piston',pistonBank),drum:hardware('drum',barrelRoll),trafficDrone:skin?skin.mesh(6,stage):motorPod,
    propeller:skin?skin.rotor():propeller,blade:hardware('blade',swingBeam),shutter:hardware('shutter',loadingShutter),
    buoy:hardware('buoy',spinBuoy),hopper:hardware('hopper',cargoLift),roadClosure,warningTile:hardware('warning',warningTile),
    challengeGuard:gates[0],challengeDark:gates[1],airPatrol:Array.isArray(airPatrol)?airPatrol[stage]:airPatrol,
    windGate:typeof bonusWindKits!=='undefined'?bonusWindKits[stage]:windGate,
    rampTile:skin?skin.mesh(5,stage):rampTile,dumpBed:skin?skin.mesh(4,stage):dumpBed,tubeSkirt,tubeSlice,
    trestle:elevatedTiles[0],ice:elevatedTiles[1],bridgePier,roofModule:ride?ride.roof:roofModule,
    roofSupport:ride?ride.support:roofSupport,flightPad:ride?ride.launch:flightPad,
    springPlate:ride?ride.spring:springPlate,windRotor:ride?ride.rotor:windRotor,airGate:ride?ride.windGate:airGate,
    relay:ride?ride.relayRing:turnRing
   };
   if(typeof roofVent!=='undefined')entries.roofVent=roofVent;
   if(skin){entries.car=skin.mesh(0,stage);entries.truck=skin.mesh(3,stage)}
   for(let i=0;i<localObstacles.length;i++){
    stage=i;entries['district'+i]=hardware('district',localObstacles[i])
   }
   stage=0;
   for(let i=0;i<airMarks.length;i++)for(const key of Object.keys(airMarks[i]))entries['airMarks'+i+'/'+key]=airMarks[i][key];
   const cache=new Map(),result={};
   for(const [id,piece] of Object.entries(entries)){
    const o=piece?.groundRouteMesh?piece.groundRouteMesh(stage):piece;
    if(!o?.vb)throw Error('no GPU geometry '+id);
    if(cache.has(o.vb)){const old=cache.get(o.vb);result[id]={aliasOf:old,...result[old]};continue}
    cache.set(o.vb,id);gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);
    const len=gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE);
    if(len%48)throw Error('expected native 12 component interleaved geometry for '+id);
    const v=new Float32Array(len/4);
    gl.getBufferSubData(gl.ARRAY_BUFFER,0,v);
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<v.length;i+=12)for(let ax=0;ax<3;ax++){
     if(!Number.isFinite(v[i+ax]))throw Error('bad native bounds '+id);
     min[ax]=Math.min(min[ax],v[i+ax]);max[ax]=Math.max(max[ax],v[i+ax]);
    }
    result[id]={triangles:o.count/3,vertices:v.length/12,min:min.map(n=>+n.toFixed(4)),max:max.map(n=>+n.toFixed(4))};
   }
   if(gl.getError())throw Error('GPU bounds read failed');
   return result
  });
  fs.writeFileSync(out,JSON.stringify(report,null,2));console.log('NATIVE_BOUNDS_OK',Object.keys(report).length,'keys');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
