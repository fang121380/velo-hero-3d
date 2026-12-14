// Geometry-level visual regressions. No repository assets or network are required.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');

(async()=>{
 const executablePath=process.env.VELO_CHROMIUM;
 const b=await chromium.launch({...executablePath?{executablePath}:{channel:'chrome'},args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1100,height:660}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'releases/game.html')).href);
  const result=await p.evaluate(()=>{
   muted=true;
   const rawDraw=draw,rawTraffic=drawTraffic;
   const bounds=[];
   const glErrors=[];
   const fixture=()=>{
    start();rows=[];safeLine=[];diversions=[];bends=[];nextRow=Infinity;
   };
   const step=()=>tick(1/144);
   const inv=m=>Array.from(new DOMMatrix(m).inverse().toFloat64Array());
   let riderMatrix=null,volumes=[],kind='';
   const bound=(matrix,x,y,z)=>volumes.push({matrix:inv(matrix),x:x/2,y:y/2,z:z/2});
   gl.bindBuffer(gl.ARRAY_BUFFER,rider.vb);
   const vertices=new Float32Array(gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/4);
   gl.getBufferSubData(gl.ARRAY_BUFFER,0,vertices);
   const head=[];
   for(let i=0;i<vertices.length;i+=72)if(vertices[i+1]>.73)head.push([vertices[i],vertices[i+1],vertices[i+2]]);
   draw=(mesh,m=I)=>{
    if(mesh===rider)riderMatrix=m;
    if(kind==='gallery'&&mesh===gallery[stage])for(let j=0;j<16;j++){
     const t=P*(j+.5)/16;
     bound(M(m,tr(0,gallerySpringline+4.63*sin(t),4.63*cos(t)),rx(-t)),5.23,.97,.31)
    }
    if(kind==='bridge'&&mesh===arch){
     bound(M(m,tr(0,7.2,0)),.75,.65,10.5);bound(M(m,tr(0,10.8,0)),.75,.65,10.5)
    }
    if(kind==='neon'&&mesh===zoneModels[4])bound(M(m,tr(0,neonCeiling,0)),10.63,.44,10.4)
   };
   const ceilingFixtures=[[0,515,'gallery',.87],[1,515,'gallery',.87],[2,605,'bridge',.52],[3,3715,'neon',.87]];
   for(const [map,at,type,lead] of ceilingFixtures){
    stage=map;defaultForm=1;fixture();
    v=19;elapsed=clock=25;travel=at-roadSpeed()*lead;pathAngle=travel/radius;
    kind=type;collect({type:'shoes'});input(0);
    let peak=0,frames=0,intersections=0;
    for(let i=0;i<=245;i++){
     if(i===61)input(0);step();peak=max(peak,height);
     if(i%3||abs(travel-at)>20||height<5)continue;
     riderMatrix=null;volumes=[];render();
     if(!volumes.length)continue;
     frames++;
     for(const [x,y,z] of head){
      const frac=smoothUnit((y-.73)/(.861-.73)),turn=(.164+.096*cos(clock*.69)+1.23*glance())*frac;
      const location=tf(riderMatrix,[.076+(x-.076)*cos(turn)-z*sin(turn),y+frac*.0035*sin(clock*2.24),z*cos(turn)+(x-.076)*sin(turn)]);
      if(volumes.some(({matrix,x,y,z})=>{
       const [a,b,c]=tf(matrix,location);return abs(a)<x&&abs(b)<y&&abs(c)<z
      }))intersections++
     }
    }
    bounds.push({map,frames,intersections,peak});
   }
   const buses=[];
   let fadingInfo=null;
   for(stage=0;stage<4;stage++){
    defaultForm=0;fixture();kind='';
    travel=1000;pathAngle=travel/radius;v=19;elapsed=clock=40;speedFx=.67;lane=2.7;to=1;
    const bus=put(travel-1.32,0,'car',false,{route:1,j:20});
    setTraffic(bus,'counter',2);bus.x=travel-2.62;input(-1);
    let samples=0,hidden=0,partial=0,shadowRetained=0;
    drawTraffic=(e,pose,shadow)=>{
     if(e!==bus)return rawTraffic(e,pose,shadow);
     fadingInfo={count:0,alpha:1};
     rawTraffic(e,pose,shadow);
     if(shadow){if(fadingInfo.count)shadowRetained++;return}
     const base=M(pose,rz(Math.atan(incline(e.x))));
     const local=tf(inv(base),trafficEye);
     if(abs(local[0])<2.36&&local[1]>.36&&local[1]<3.98&&abs(local[2])<.965){
      samples++;if(!fadingInfo.count)hidden++
     }
     if(fadingInfo.alpha>0&&fadingInfo.alpha<1)partial++
    };
    draw=(mesh,m=I)=>{
     if((mesh===fleet[1]||mesh===trafficSkins.mesh(2,stage))&&fadingInfo){
      fadingInfo.count++;
      if(current===main)fadingInfo.alpha=gl.getUniform(main,loc('trafficFade'))
     }
    };
    for(let i=0;i<12;i++){step();render()}
    const aliveAfterPass=!!life;
    drawTraffic=rawTraffic;
    fixture();v=19;elapsed=clock=40;travel=1000;
    const ahead=put(travel+14,0,'car',false,{route:1,j:20});
    setTraffic(ahead,'counter',2);
    // The bus must remain visible ahead and the normal oncoming collision still ends the run.
    const visibleAhead=rearBusVisibility(ahead,onRoad(ahead.x,ahead.z),false)===1;
    for(let i=0;i<70;i++)step();
    buses.push({samples,hidden,partial,shadowRetained,visibleAhead,aliveAfterPass,lethal:!life});
    glErrors.push(gl.getError())
   }
   draw=rawDraw;drawTraffic=rawTraffic;
   return {bounds,buses,glErrors}
  });
  assert(result.bounds.every(x=>x.frames>=1&&x.peak>8&&x.intersections===0),JSON.stringify(result.bounds));
  assert(result.buses.every(x=>x.samples>=1&&x.hidden===x.samples&&x.partial>=1&&x.shadowRetained&&x.visibleAhead&&x.aliveAfterPass&&x.lethal),JSON.stringify(result.buses));
  assert(result.glErrors.every(e=>e===0),JSON.stringify(result.glErrors));
  assert.deepEqual(errors,[]);
  console.log('Four map ceilings clear at shoe-jump height; camera-occluding rear buses fade, retain shadows and stay lethal head on',result)
 }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
