const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href);
  const result=await p.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m)};
   const reset=(kmh=60)=>{
    start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity;
    elapsed=clock=introEnd+1;form=0;v=kmh/3.6
   };
   const hit=(e)=>{e.group??={};collide(e)};
   const slow=[];
   for(const e of [{type:'gap'},{type:'edge'},{type:'cone'},{type:'wall'},{type:'crate'},{type:'pool'},{type:'car',vehicle:0},{type:'car',vehicle:1},{type:'log'},{type:'jump'}]){
    reset();hit(e);slow.push({type:e.type,life,v:speedKmh(v),state})
   }
   check(slow.every(a=>a.life===1&&a.v>0&&a.state==='play'),'nonlethal slowdown '+JSON.stringify(slow));
   reset(60);hit({type:'wall'});check(speedKmh(v)===50&&life===1,'wall speed band '+speedKmh(v));
   for(const speed of [4,20,30,31,40,40.1,50,60,78,100,134]){
    reset(speed);to=1;lane=2.7;
    for(const dir of [1,1,1]){
     const before=v;input(dir);
     check(life===1&&state==='play'&&to===1&&v>0&&v<before,'edge slowdown '+speed)
    }
    hit({type:'cone'});check(life===1&&v>0,'repeat hit '+speed);
    for(let i=0;i<250;i++)tick(.01);
    check(v>threshold&&state==='play','speed recovery '+speed)
   }
   const fatal=[];
   for(const e of [
    {type:'car',vehicle:2},{type:'truck'},{type:'tall'},
    {type:'wall',group:{neck:true}},{type:'wall',challenge:{owner:0}},
    {type:'pipe'},{type:'duck'},{dynamic:'blade',type:'duck'},
    {dynamic:'district',type:'district',stage:2}
   ]){
    reset();stage=e.stage??0;hit(e);fatal.push({type:e.type,dynamic:e.dynamic||'',life,v,state})
   }
   check(fatal.every(a=>a.life===0&&a.v===0&&a.state==='fall'),'lethal impacts '+JSON.stringify(fatal));
   const drive=t=>{for(let i=0;i<Math.round(t*144);i++)tick(1/144)};
   const obstacle=(type,x=12,vehicle)=>{
    const e=put(travel+x,0,type,false,{j:0,route:1});
    if(vehicle!==undefined)setTraffic(e,'counter',vehicle);
    return e
   };
   stage=0;
   for(const type of ['stone','bump','leaves','gap','pool']){
    reset(20);obstacle(type,.2);tick(.005);
    check(v>0&&v<20/3.6&&life===1,'surface slowdown '+type)
   }
   for(const vehicle of [0,1,2]){
    reset();obstacle('car',18,vehicle);drive(.2);hud();
    check($('#msg').textContent.includes(vehicleNames[vehicle]),'vehicle prompt '+vehicle);
    drive(.85);
    if(vehicle===2){
     check(!life&&state==='fail'&&$('#panel h2').textContent.includes('双层巴士'),'bus failure screen');
     journey.wallet=reviveCost;revive();obstacle('truck',1);drive(.2);
     check(life&&inv&&!crashName,'revive protection')
    }else check(life&&v<60/3.6&&state==='play','small car '+vehicle)
   }
   reset();raiseShield();obstacle('car',10,2);drive(.45);
   check(life===1&&state==='play'&&!shield&&inv>0,'shield blocks fatal');
   drive(.7);obstacle('truck',1);drive(.01);check(!life,'single charge shield');
   reset();obstacle('car',22,2);input(-1);drive(1);check(life&&v>threshold,'bus lane change');
   reset();obstacle('duck',10);input(2);drive(.55);check(life,'duck under gate');
   for(const type of ['wall','cone','tall','truck','duck','pipe','flag','gap']){
    reset();collect({type:'shoes'});input(0);const e=obstacle(type,15);
    drive(.8);check(life&&!e.group.hit,'shoe clearance '+type)
   }
   reset();collect({type:'shoes'});input(0);obstacle('car',15,2);drive(.8);check(!life,'bus taller than single jump');
   reset();form=1;collect({type:'shoes'});input(0);drive(.4);input(0);
   const bus=obstacle('car',18,2);drive(.85);check(life&&!bus.group.hit,'clear bus above roof');
   reset();collect({type:'flight'});flightLift=freeFlightHeight;
   const truck=obstacle('car',2,2);
   drive(.2);check(life===1&&state==='play'&&!truck.group.hit,'free flight clears fatal car');
   const from=to;input(-1);check(to<from,'free flight lane control');
   const sky=()=>{
    const r={x:0,len:sceneLengths.sky,kind:'sky',track:0,hits:0};
    diversions=[r];planScene(r);return r
   };
   for(const kind of ['truck','barrier','cone','pipe']){
    reset();const r=sky(),h=r.roofHazards[0];h.kind=kind;
    stepScene(r,0);to=h.k;lane=to*2.7;travel=h.d-1;
    for(const prev of r.roofHazards)prev.checked=prev.d<h.d;
    drive(.05);
    check(h.checked&&!!life===['barrier','cone'].includes(kind)&&v<60/3.6,'roof '+kind)
   }
   reset();const r=sky();stepScene(r,0);r.landed=true;travel=191;to=1;lane=2.7;
   r.roofHazards=[{kind:'truck',d:203,k:1}];r.roofBoosts=[];
   rows=rows.filter(e=>!e.roofPickup);
   const pickup=put(193,mirror,'flight');pickup.ride=r;pickup.roofPickup=true;pickup.lift=roofHeight-.12;
   drive(.65);check(flightActive()&&life&&!activeRide&&flightLift>roofHeight,'roof pickup clears following truck');
   for(stage=0;stage<5;stage++){
    reset();collect({type:'flight'});sky();drive(4);
    check(flightLift>roofHeight&&!activeRide&&coins>0&&life,'flight over roof '+stage);
    drive(7);check(!activeRide&&life&&!flightActive()&&flightLift<.08,'flight descent '+stage)
   }
   return {slow,fatal,shield:true,freeFlight:true,roofs:5}
  });
  if(errors.length)throw Error(errors.join());
  console.log(JSON.stringify(result));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
