/* Disposable browser diagnostics. Does not modify the tested HTML. */
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),{resolve,join}=require('node:path'),{mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const game=resolve(process.argv[2]||'releases/game.html');
const dir=resolve(process.argv[3]||'artifacts/qa/item-gallery');
const chrome=process.env.VELO_CHROMIUM;
const seen=process.argv.includes('--shots');
const five=process.argv.includes('--five');
const PICK=['coin','guard','shoes','flight','magnet','boost','cool','wind','mystery'];
const STATIC=['wall','crate','pool','cone','car','jump','duck','log','tire','tall','rail','truck','gap','flag','pipe','stone','leaves','bump'];
const DYN=['counter/0','counter/1','counter/2','sweep','piston','drum','drone','blade','shutter','buoy','hopper','district/0','district/1','district/2','district/3','district/4'];
(async()=>{
 mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({...(chrome ? {executablePath:chrome} : {channel:"chrome"}),args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--disable-background-networking']});
 try{
  const portrait=process.argv.includes('--mobile');
  const ctx=await browser.newContext({offline:true,viewport:portrait?{width:390,height:844}:{width:1140,height:680},isMobile:portrait,hasTouch:portrait});
  const page=await ctx.newPage(),errors=[],net=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await ctx.route(/^https?:/,r=>r.abort());
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
  await page.goto(pathToFileURL(game).href,{timeout:120000});
  const spawning=await page.evaluate(()=>{
   const byMap=[],status=(m,k)=>{m[k]=(m[k]||0)+1};
   const oldRand=randRow;
   const trafficKey=e=>e.dynamic==='district'?'district/'+stage:e.dynamic==='counter'?'counter/'+e.vehicle:e.dynamic;
   try{
    for(stage=0;stage<5;stage++){
     const out={stage,pickups:{},baseObstacles:{},traffic:{},rides:{},roofHazards:{},roofPickups:{},formRoutes:{},ghostTests:{}};
     for(let n=1;n<=5;n++){
      let seed=n*751493+stage*85271;
      randRow=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      form=n-1;travel=0;elapsed=clock=0;bends=[];generate();
      for(travel=25;travel<lengthM;travel+=31){
       elapsed=clock=255*travel/lengthM;
       extendCourse()
      }
      for(const e of rows){
       if(e.dynamic)status(out.traffic,trafficKey(e));
       else if(e.pickup)status(out.pickups,e.type);
       else if(!e.group.neck&&!e.challenge)status(out.baseObstacles,e.type)
      }
      for(const r of diversions){
       status(out.rides,r.kind);
       if(r.kind==='form')status(out.formRoutes,r.owner+'/'+r.variant);
       if(r.kind==='sky'){
        for(const h of r.roofHazards)status(out.roofHazards,h.kind);
        for(const p of r.roofPickups)status(out.roofPickups,p.kind)
       }
      }
      out.ghostTests.nonDynamicDistrict=rows.filter(e=>e.type==='district'&&!e.dynamic).length;
      out.ghostTests.randomAirDrone=rows.filter(e=>e.type==='airDrone').length;
      out.ghostTests.randomEdge=rows.filter(e=>e.type==='edge').length;
      out.ghostTests.randomFinish=rows.filter(e=>e.type==='end').length;
     }
     byMap.push(out);
    }
   }finally{randRow=oldRand;stage=0;menu();}
   return byMap
  });
  writeFileSync(join(dir,'seeded-spawns.json'),JSON.stringify(spawning,null,2));
  const union=key=>new Set(spawning.flatMap(row=>Object.keys(row[key])));
  const unobserved={pickups:PICK.filter(x=>!union('pickups').has(x)),baseObstacles:STATIC.filter(x=>!union('baseObstacles').has(x)),traffic:DYN.filter(x=>!union('traffic').has(x))};
  for(const row of spawning)assert(Object.values(row.ghostTests).every(x=>x===0),'logic alias accidentally became random row');
  await page.evaluate(()=>{
   const source={
    'counter/0':carMesh,'counter/1':fleet[0],'counter/2':fleet[1],sweep:barrier,piston:pistonBank,
    drum:barrelRoll,drone:motorPod,blade:swingBeam,shutter:loadingShutter,buoy:spinBuoy,hopper:cargoLift,
    warning:warningTile,roadClosure,challenge0:challengeDoors[0],challenge4:challengeDoors[1],wing:airPatrol,
    air0:airMarks[0].marker,air1:airMarks[1].marker,
    windGate:typeof windGate==='undefined'?null:windGate,
    truckRamp:rampTile,tube:tubeSlice,trestle:elevatedTiles[0],ice:elevatedTiles[1],
    roof:typeof roofModule==='undefined'?null:roofModule,
    roofPad:typeof flightPad==='undefined'?null:flightPad,
    roofSupport:typeof roofSupport==='undefined'?null:roofSupport,
    spring:typeof springPlate==='undefined'?null:springPlate,relay:turnRing,
    windway:typeof airGate==='undefined'?null:airGate,rotor:typeof windRotor==='undefined'?null:windRotor
   };
   const kitKey={roof:'roof',roofPad:'launch',roofSupport:'support',spring:'spring',relay:'relayRing',windway:'windGate',rotor:'rotor'};
   function catalogExpected(id){
    const s=id.split('/'),kind=s[0];
    if(kind==='district'){
     if(typeof dynamicRoadArt==='function')return dynamicRoadArt('district',localObstacles[stage]);
     return localObstacles[Number(s[1])]
    }
    if(typeof trafficSkins==='object'){
     const n=kind==='counter'?Number(s[1]):({car:0,truck:3,truckRamp:5,drone:6})[id];
     if(n!==undefined)return trafficSkins.mesh(n,stage)
    }
    if(typeof dynamicRoadArt==='function'&&['warning','sweep','piston','drum','blade','shutter','buoy','hopper'].includes(id))
     return dynamicRoadArt(id,source[id]);
    if(typeof challengeDoorsByStage!=='undefined'&&(id==='challenge0'||id==='challenge4'))return challengeDoorsByStage[stage][+(id==='challenge4')];
    if(id==='wing'&&Array.isArray(airPatrol))return airPatrol[stage];
    if(id==='windGate'&&typeof bonusWindKits!=='undefined')return bonusWindKits[stage];
    if(typeof currentRouteKit==='function'&&kitKey[id])return currentRouteKit()[kitKey[id]];
    return source[id]||meshes[id]
   }
   globalThis.catalogTests={
    setup(stageIndex=0,at=23){
     stage=stageIndex;defaultForm=0;bends=[];muted=true;start();
     // This diagnostic exercises real item renderer in a quiet background.
     // It does not modify, unlock or change the actual tested HTML.
     artWanted=stage;state='play';travel=at;pathAngle=travel/radius;clock=1.41;elapsed=11;
     v=21;speedFx=0.05;lane=0;to=0;chase=0;closeChase=0;impactFloor=0;
     rows=[];diversions=[];bends=[];safeLine=[];nextRow=Infinity;
     flightLift=0;activeRide=null;chaseView=null;nextTurn=firstTurn;
    },
    object(type,x=12,k=0,extra={}){
     const g={x:travel+x,route:0,all:!!extra.all,kind:type,spec:'...',sign:1,j:7,failed:false,scored:false,...extra.group};
     const e=put(travel+x,k*mirror,type,g.all,g);
     Object.assign(e,extra.entity);
     return e
    },
    traffic(id,x=12,k=0,open=false){
     const [tag,v]=id.split('/');
     const e=this.object('car',x,k);
     setTraffic(e,tag,Number(v)||0);e.open=open;
     if(tag==='hopper')e.y=.7;
     if(tag==='shutter')e.y=1.72;
     if(tag==='district'&&stage===3)e.y=1.18;
     if(tag==='drone')e.y=.105;
     return e
    },
    ride(kind,offset=6){
     const r={kind,x:travel+offset,len:sceneLengths[kind]||72,narrow:false,track:0,
       bypass:1,hits:0,roof:false,entered:true,decided:true};
     if(bonusRoutes.includes(kind))planScene(r);
     diversions.push(r);
     return r
    },
    expected(id){return catalogExpected(id)},
    drawCount(target,both=false){
     const old=draw,names=Array.isArray(target)?target:[target];const native=o=>o?.groundRouteMesh?o.groundRouteMesh(stage):o;
     const expected=names.map(id=>[id,native(this.expected(id))]);
     const calls=Object.fromEntries(names.map(id=>[id,0]));
     let drawCount=0,nativeGL=0;
     const d=gl.drawElements.bind(gl);
     gl.drawElements=(...a)=>{nativeGL++;return d(...a)};
     draw=function(u,m,w){
      const o=native(u);
      if(!o?.vao||!o.count)throw Error('unregistered or empty native mesh');
      drawCount++;
      for(const [id,mesh] of expected)if(o===mesh)calls[id]++;
      return old(u,m,w)
     };
     try{
      prepareRoad();if(both)render();
      else{
       gl.bindFramebuffer(gl.FRAMEBUFFER,null);
       use(main);num('opacity',1);num('trafficFade',1);course(false)
      }
     }finally{draw=old;gl.drawElements=d;}
     const err=gl.getError();if(err!==gl.NO_ERROR)throw Error('GL '+err);
     return {calls,drawCount,nativeGL}
    }
   }
  });
  const captures=await page.evaluate(({PICK,STATIC,DYN,five})=>{
   const g=globalThis.catalogTests,report=[];
   for(let map=0;map<(five?5:1);map++)for(const type of [...PICK,...STATIC]){
    g.setup(map);const low=['duck','flag','pipe'].includes(type);
    if(low){for(const k of [-1,0,1])g.object(type,12,k,{all:true});}
    else g.object(type);
    const r=g.drawCount(type,true);
    if(r.calls[type]!==1)throw Error('draw count '+map+' '+type+': '+JSON.stringify(r));
    report.push({section:PICK.includes(type)?'pickup':'static',map,id:type,...r})
   }
   for(const id of DYN){
    const maps=id.startsWith('district/')?[Number(id.split('/')[1])]:five?[0,1,2,3,4]:[0];
    for(const map of maps){
     g.setup(map);g.traffic(id);const r=g.drawCount([id,'warning'],true);
     if(r.calls[id]!==1||r.calls.warning!==1)throw Error('dynamic draw count '+map+' '+id+': '+JSON.stringify(r));
     report.push({section:'dynamic',map,id,...r})
    }
   }
   g.setup();g.traffic('piston',12,0,true);
   let r=g.drawCount(['piston','warning'],true);
   if(r.calls.piston!==0||r.calls.warning!==1)throw Error('piston visual when retracted');
   report.push({section:'variant',id:'piston/open',...r});
   g.setup();g.object('wall',12,1,{group:{neck:true}});
   r=g.drawCount(['wall','roadClosure'],true);
   if(r.calls.wall!==0||r.calls.roadClosure!==1)throw Error('closure override not used');
   report.push({section:'variant',id:'roadClosure',...r});
   for(const id of [0,4]){
    g.setup();g.object('wall',12,0,{entity:{challenge:{owner:id}}});
    r=g.drawCount(['wall','challenge'+id],true);
    if(r.calls.wall!==0||r.calls['challenge'+id]!==1)throw Error('challenge override not used '+id);
    report.push({section:'variant',id:'challenge/'+id,...r})
   }
   g.setup();shieldTime=5;shield=true;windTime=coreTime=sprintTime=boost=3;magnet=3;
   bonusRoad=['guard','wind','cool','boost','magnet'].map((kind,i)=>({kind,x:travel+9+i*3,z:(i%3-1)*2.7,lift:0,born:0,type:'coin'}));
   r=g.drawCount(['crate','guard','windGate','cool','coin'],true);
   for(const id of ['crate','guard','windGate','cool','coin'])if(!r.calls[id])throw Error('bonus '+id);
   report.push({section:'compound',id:'bonusRoad',...r});
   g.setup();flightHazards=[{x:travel+13,k:1,lift:2.8}];
   activityItems=[{x:travel+14,z:0,type:'coin',lift:1.23,kind:'shoes'},{x:travel+17,z:-2.7,type:'coin',lift:3.18,kind:'flight',flight:true}];
   r=g.drawCount(['wing','coin'],true);
   if(r.calls.wing<1||r.calls.coin!==2)throw Error('activities rendered separately '+JSON.stringify(r));
   report.push({section:'compound',id:'activityAerialAndShoes',...r});
   for(const [kind,targets] of [['truck',['truckRamp']],['tube',['tube']],['trestle',['trestle']],['ice',['ice']],['sky',['roofPad','roof']],['spring',['spring','relay']],['relay',['relay']],['windway',['windway','rotor']]]){
    g.setup();g.ride(kind);r=g.drawCount(targets,true);
    if(targets.some(id=>!r.calls[id]))throw Error('ride '+kind+' '+JSON.stringify(r));
    report.push({section:'compound',id:kind,...r})
   }
   return report
  },{PICK,STATIC,DYN,five});
  if(seen){
   for(const id of ['pickups-a','pickups-b','ground-a','ground-b','traffic-a','traffic-b','road-closure','sky-air','tube','rooftop','spring','windway']){
    await page.evaluate(id=>{
     const a=globalThis.catalogTests;a.setup();
     const items=(list)=>list.forEach((x,j)=>a.object(x,9+Math.floor(j/3)*8,j%3-1));
     if(id==='pickups-a')items(['guard','shoes','flight','magnet','boost','cool']);
     if(id==='pickups-b')items(['coin','mystery','wind']);
     if(id==='ground-a')items(['wall','crate','cone','car','truck','tall']);
     if(id==='ground-b')items(['pool','jump','log','stone','leaves','bump','rail','tire','gap']);
     if(id==='traffic-a')['counter/2','hopper','drone'].forEach((x,j)=>a.traffic(x,12,j-1));
     if(id==='traffic-b')['sweep','shutter','buoy','blade','drum','piston'].forEach((x,j)=>a.traffic(x,12+Math.floor(j/3)*8,j%3-1));
     if(id==='road-closure'){a.object('wall',14,-1,{group:{neck:true}});a.object('wall',14,1,{group:{neck:true}})}
     if(id==='sky-air'){
      flightHazards=[{x:travel+16,k:1,lift:2.8}];activityItems=[{x:travel+14,z:0,type:'coin',lift:1.23,kind:'shoes'},{x:travel+17,z:-2.7,type:'coin',lift:3.18,kind:'flight',flight:true}]
     }
     if(id==='tube'||id==='spring'||id==='windway')a.ride(id,8);
     if(id==='rooftop'){
      const r=a.ride('sky',-96);r.landed=true;activeRide=r;
      r.roofHazards=[{d:107,k:1,kind:'truck'},{d:111,k:-1,kind:'tube'},{d:116,k:0,kind:'pipe'},{d:126,k:-1,kind:'cone'},{d:134,k:1,kind:'barrier'}];
      r.roofBoosts=[{d:113,k:0}];rows=[];
     }
     a.drawCount([],true)
    },id);
    await page.screenshot({path:join(dir,id+'.png')});
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  writeFileSync(join(dir,'native-draws.json'),JSON.stringify({game,viewport:portrait?'touch portrait':'landscape',unobserved,captures,errors,net},null,2));
  console.log('ITEM_REFRESH_AUDIT_OK',JSON.stringify({game,scenarioCount:captures.length,unobserved,totalNativeGLDraws:captures.reduce((n,r)=>n+r.nativeGL,0)}));
  await ctx.close()
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
