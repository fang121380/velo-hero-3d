const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[390,844],[1024,576]]){
   const p=await b.newPage({viewport:{width,height}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
   await p.goto(pathToFileURL(process.cwd()+'/releases/game.html').href);
   const result=await p.evaluate(()=>{
    const check=(ok,name)=>{if(!ok)throw Error(name)};
    const reset=()=>{
     start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity;
     elapsed=clock=introEnd+1;v=17;form=0;teaching=true
    };
    const drive=seconds=>{for(let i=0;i<Math.round(seconds*144);i++)tick(1/144)};
    const sky=()=>{
     const r={kind:'sky',track:0,x:0,len:sceneLengths.sky,hits:0};
     diversions=[r];planScene(r);return r
    };
    const first=new Set(),types=new Set(),roofs=new Set(),stars=new Set();
    for(let i=0;i<40;i++){
     stage=i%5;start();
     const item=rows.find(e=>e.pickup&&e.type!=='coin');
     check(basicPickups.includes(item.type),'advanced starter');first.add(item.x.toFixed(2));types.add(item.type);
     reset();const r=sky();
     roofs.add(r.roofHazards.map(e=>e.k+e.kind).join());
     const line=rows.filter(e=>e.type==='coin'&&e.x>roofLanding);
     stars.add(line.map(e=>e.z).join());
     for(const e of [...line,...rows.filter(e=>e.roofPickup)]){
      check(!r.roofHazards.some(h=>h.k*2.7===e.z&&Math.abs(h.d-e.x)<5),'overlap')
     }
     check(r.roofHazards.length>=8&&r.roofPickups.length===4&&line.length>=20,'roof layout')
    }
    check(first.size>30&&types.size>=3&&roofs.size>35&&stars.size>35,'layout repeats');
    stage=0;
    for(const dir of [-1,1]){
     reset();collect({type:'flight'});drive(.8);hud();
     check(flightHazards.length&&flightLift>4&&$('#msg').textContent==='自由飞行 · 10 秒','free flight');
     input(dir);drive(.2);check(to===dir&&flightActive(),'first swipe');
     input(dir);drive(.45);check(!flightActive()&&!flightLift&&!flightHazards.length&&!usesFlightPose()&&life,'edge drop');
     reset();const r=sky();drive(.78);check(isFlying(),'roof flight');
     input(dir);drive(.15);input(dir);drive(.47);
     check(!activeRide&&!flightLift&&r.bypassed&&life,'roof approach drop');
     drive(1.2);check(!activeRide&&!usesFlightPose(),'no deck recapture');
    }
    reset();collect({type:'flight'});drive(1);
    const drone=flightHazards[0];drone.k=0;drone.x=travel+1;drive(.03);
    check(shock>0&&life&&flightActive()&&recovery>0,'drone slowdown');
    hud();check(!$('#slowdown').hidden&&$('#msg').parentNode.id==='paceNotes','air HUD');
    drive(8.9);check(flightActive(),'early expiry');drive(.09);
    check(!flightActive()&&!flightHazards.length&&!activityItems.length,'10 second cutoff');
    reset();const route=sky();route.airHazard.k=0;stepScene(route,0);travel=route.airHazard.x-.5;stepScene(route,travel);
    check(shock&&life&&isFlying(),'approach impact');
    reset();collect({type:'flight'});drive(.8);const dodge=flightHazards[0];
    dodge.k=1;dodge.x=travel+.5;drive(.05);check(!shock&&dodge.checked,'dodge');
    for(const roof of [false,true]){
     reset();
     if(roof){
      const deck=sky();stepScene(deck,0);deck.landed=true;deck.roofHazards=[];deck.roofBoosts=[];rows=[];travel=80
     }
     drive(1);collect({type:'shoes'});form=1;input(0);
     let last=null;
     for(let i=0;i<165;i++){
      if(i===25)input(0);
      for(let j=0;j<3;j++)tick(1/180);
      prepareRoad();
      const {eye,targetPos}=raceCamera(innerWidth/innerHeight);
      const pitch=-Math.asin(unit(sub(targetPos,eye))[1])*180/P;
      const y=eye[1]-elevation(travel);
      check(pitch>7&&(!last||abs(pitch-last.pitch)<.6&&abs(y-last.y)<.5),'camera discontinuity '+[roof,i,pitch,y]);
      last={pitch,y}
     }
     check(!jumping&&height===0,'regular landing')
    }
    reset();collect({type:'shoes'});form=1;input(0);drive(.42);input(0);
    let peak=0,angle=0;
    const original=view;
    view=(pos,dir)=>{if(!angle)angle=dir[1];return original(pos,dir)};
    while(jumping&&height>=peak){peak=height;tick(1/144)}
    size();hud();render();motionOverlay();view=original;
    check(peak>8&&angle<-.18,'camera at peak '+[peak,angle]);
    return {runs:40,starts:first.size,types:types.size,roofs:roofs.size,stars:stars.size,peak,angle}
   });
   console.log(width,result);
   const snap=name=>p.screenshot({path:'output/playwright/'+name+'-'+width+'.png'});
   await snap('jump');
   await p.evaluate(()=>{
    start();v=16;elapsed=clock=5;travel=40;pathAngle=travel/radius;
    collect({type:'flight'});flightLift=freeFlightHeight;updateActivities(.01,36);
    flightHazards[0].x=travel+13;flightHazards[0].k=0;hud();render();motionOverlay()
   });
   await snap('flight');
   await p.evaluate(()=>{
    start();v=17;elapsed=clock=5;travel=40;pathAngle=travel/radius;
    collide({type:'wall',z:0,group:{}});tick(.085);hud();render();motionOverlay()
   });
   await snap('impact');
   for(const mode of ['roof','air']){
    const ok=await p.evaluate(mode=>{
     start();elapsed=clock=5;v=17;travel=100;pathAngle=travel/radius;rows=[];diversions=[];bends=[];safeLine=[];nextRow=Infinity;
     if(mode==='roof'){
      const r={kind:'sky',x:0,len:sceneLengths.sky,track:0,hits:0};
      diversions=[r];planScene(r);stepScene(r,0);r.landed=true;r.name='屋顶骑行';
      for(const h of [...r.roofHazards,...r.roofBoosts])h.checked=h.d<215;
      rows=rows.filter(e=>!e.roofPickup||e.x>215)
     }else collect({type:'flight'});
     for(let i=0;i<240;i++)tick(1/144);
     if(mode==='roof'&&state!=='play')throw Error('fixture collision');
     collide({type:mode==='air'?'airDrone':'cone',z:0,group:{}});
     for(let i=0;i<46;i++)tick(1/144);
     hud();render();motionOverlay();
     const badge=$('#slowdown').getBoundingClientRect(),meter=$('#km').getBoundingClientRect();
     return !$('#slowdown').hidden&&badge.right<innerWidth*.34&&(badge.bottom<meter.top||badge.top>meter.bottom)&&!$('#msg').textContent.includes('减速')
    },mode);
    assert(ok,mode+' speed badge');
    await snap(mode+'-slow')
   }
   assert.deepEqual(errors,[]);await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
