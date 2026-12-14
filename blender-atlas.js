// Read-only runtime for baked Blender scenery; no course or collision data.
const BLENDER_ART_GZIP=/*BLENDER_ART_BANK*/[];
const ART_STEPS=[2,.25,2,1,1];
const ART_KIND=new Set([0,1,2,15]);
const ART_TILE_CAP=mobileGPU?42000:100000,ART_FRAME_CAP=mobileGPU?122000:255000;
const ART_PACKED_STRIDE=24,ART_BUILD_CHUNK=mobileGPU?6800:14000;
let artStage=null,artWanted=-1,artTicket=0,artState='unavailable',artTransition=false,artJob=null,artVisible=[];
const artErrors=new Set();
const artHorizon=[
 [0x2e91b3,-2.34],[0x80936d,-1.85],[0x276891,-2.9],[0x25455f,-2.5],[0xc1d6e0,-2.4]
].map(([c,h])=>batch(()=>face([-500,h,-500],[-500,h,500],[500,h,500],[500,h,-500],c,0)));
function artTelltale(value){
 if(artState===value)return;
 artState=value;document.documentElement.dataset.mapArt=value;
}
function artDisposeTile(tile){
 if(tile?.vb)gl.deleteBuffer(tile.vb);
 if(tile?.vao)gl.deleteVertexArray(tile.vao);
}
function artDrop(){
 if(artStage)for(const tile of artStage.cache.values())artDisposeTile(tile);
 artStage=null;artJob=null;artTransition=false;artVisible=[];
}
function artRoute(stageIndex,length){
 const step=ART_STEPS[stageIndex],a0=heading(0,stageIndex);
 const n=Math.ceil(length/step)+2,data=new Float64Array(2*n);
 for(let i=1;i<n;i++){
  const h=heading((i-.5)*step,stageIndex);
  data[i*2]=data[i*2-2]+step*Math.cos(h);
  data[i*2+1]=data[i*2-1]+step*Math.sin(h)
 }
 const c=Math.cos(a0),s=Math.sin(a0);
 return {data,step,c,s,stageIndex}
}
function artCenter(path,station){
 const t=Math.max(0,station)/path.step,i=2*Math.min(path.data.length/2-2,Math.floor(t)),q=t-i/2;
 if(station<0)return [station*path.c,station*path.s];
 return [path.data[i]+(path.data[i+2]-path.data[i])*q,path.data[i+1]+(path.data[i+3]-path.data[i+1])*q]
}
async function artReadBank(index,bs,ticket){
 // Native browser API, works on file://; no request or CDN dependency.
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(bs):Uint8Array.from(atob(bs),x=>x.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const text=await new Response(stream).text();
 if(ticket!==artTicket)return;
 const a=JSON.parse(text);
 if(a.stage!==index||a.length!==tracks[index].dist||!Number.isFinite(a.tileMeters)||a.tileMeters<16||a.tileMeters>128
    ||!Array.isArray(a.meshes)||!Array.isArray(a.materials)||!Array.isArray(a.tiles)||a.tiles.length<Math.floor(a.length/a.tileMeters))throw Error('invalid atlas header');
 const mat=a.materials.map(x=>[0,1,2].map(j=>Math.round(255*Math.max(0,Math.min(1,Number(x?.c?.[j])||0)))).concat(ART_KIND.has(x?.k)?x.k:0));
 artStage={a,mat,path:artRoute(index,a.length),cache:new Map(),index};
 artTelltale('staging');forcePaint=true
}
function artWant(index){
 if(index===artWanted)return;
 artWanted=index;const ticket=++artTicket;
 artDrop();
 const body=BLENDER_ART_GZIP[index];
 if(!body||typeof DecompressionStream!=='function'){
  artTelltale(body?'unsupported':'unavailable');return
 }
 artTelltale('loading');
 artReadBank(index,body,ticket).catch(error=>{
  if(ticket!==artTicket)return;
  artDrop();artTelltale('fallback');
  if(!artErrors.has(index)){artErrors.add(index);console.warn('Blender stage art unavailable; keeping original scenery',index,error?.message)}
  forcePaint=true
 })
}
function artJobFor(bank,tileIndex){
 const list=bank.a.tiles[tileIndex];
 if(!Array.isArray(list)||!list.length)return null;
 const origin=artCenter(bank.path,tileIndex*bank.a.tileMeters),job={tileIndex,origin,parts:[],total:0,cursor:0,used:0,solid:0,list,partIndex:0,xp:null};
 // Large world floor/water meshes take first priority. Keep an entire instance
 // whenever possible, favour its dense silhouette over half-built geometry.
 const choices=[];
 for(const e of list){
  const mesh=bank.a.meshes[e?.i];
  if(!mesh||!Array.isArray(e.a)||e.a.length!==12||!e.a.every(Number.isFinite)||!Array.isArray(mesh.p)||!Array.isArray(mesh.t)||mesh.t.length<3)continue;
  const tris=Math.floor(mesh.t.length/3);
  const a=e.a,mid=Math.min(bank.a.length,(tileIndex+.5)*bank.a.tileMeters);
  // The exporter gives the aggregate floor/terrain an identity rotation,
  // integer XYZ anchor and exact 64m midpoint. Protect this continuous base
  // under mobile budgets, before smaller linked props.
  const ground=!e.h&&e.s===mid&&a[0]===1&&a[5]===1&&a[10]===1&&
    a[1]===0&&a[2]===0&&a[4]===0&&a[6]===0&&a[8]===0&&a[9]===0;
  choices.push({e,mesh,tris,priority:Number.isFinite(e.p)?e.p:ground?3:e.h?-1:0})
 }
 choices.sort((a,b)=>b.priority-a.priority);
 for(const item of choices){
  const max=ART_TILE_CAP-job.total;if(max<1)break;
  if(item.tris>max&&job.total>0)continue;
  const count=Math.min(max,item.tris);
  if(count===0)continue;
  job.parts.push({...item,count});job.total+=count
 }
 if(!job.total)return null;
 job.parts.sort((a,b)=>Number(!!a.e.h)-Number(!!b.e.h));
 const b=new ArrayBuffer(job.total*3*ART_PACKED_STRIDE);
 job.f=new Float32Array(b);job.i=new Int16Array(b);job.u=new Uint8Array(b);return job
}
function artBuildTile(bank,job,triBudget){
 const {c,s}=bank.path;
 const f=job.f,nn=job.i,ui=job.u;
 while(triBudget>0&&job.partIndex<job.parts.length){
  const {e,mesh,count}=job.parts[job.partIndex],a=e.a,pp=mesh.p,it=mesh.t;
  // Transform local Blender XYZ into absolute game Y-up space, then subtract
  // this tile anchor horizontally. Per-frame modelling subtracts live travel.
  if(!job.xp){
   const xyz=new Float32Array(pp.length);
   for(let j=0;j+2<pp.length;j+=3){
    const x=pp[j],y=pp[j+1],z=pp[j+2],X=a[0]*x+a[1]*y+a[2]*z+a[3],Z=-(a[4]*x+a[5]*y+a[6]*z+a[7]);
    xyz[j]=c*X-s*Z-job.origin[0];xyz[j+1]=a[8]*x+a[9]*y+a[10]*z+a[11];
    xyz[j+2]=s*X+c*Z-job.origin[1]
   }
   job.xp=xyz
  }
  const world=job.xp,end=Math.min(count,job.cursor+triBudget),m=mesh.m;
  for(let tri=job.cursor;tri<end;tri++){
   const ta=tri*3,v0=it[ta]*3,v1=it[ta+1]*3,v2=it[ta+2]*3;
   if(!Number.isInteger(v0)||!Number.isInteger(v1)||!Number.isInteger(v2)||Math.min(v0,v1,v2)<0||Math.max(v0,v1,v2)+2>=world.length)continue;
   const ax=world[v0],ay=world[v0+1],az=world[v0+2],bx=world[v1],by=world[v1+1],bz=world[v1+2],cx=world[v2],cy=world[v2+1],cz=world[v2+2];
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   let l=Math.hypot(nx,ny,nz);if(!Number.isFinite(l)||l<.000000005)continue;
   l=32767/l;nx=Math.round(nx*l);ny=Math.round(ny*l);nz=Math.round(nz*l);
   const color=bank.mat[m?.[tri]]||bank.mat[0]||[165,171,174,0];
   let at=job.used*18,bAt=job.used*36,cAt=job.used*72;
   f[at]=ax;f[at+1]=ay;f[at+2]=az;f[at+6]=bx;f[at+7]=by;f[at+8]=bz;f[at+12]=cx;f[at+13]=cy;f[at+14]=cz;
   for(let i=0;i<3;i++,bAt+=12,cAt+=24){
    nn[bAt+6]=nx;nn[bAt+7]=ny;nn[bAt+8]=nz;
    ui[cAt+20]=color[0];ui[cAt+21]=color[1];ui[cAt+22]=color[2];ui[cAt+23]=color[3]
   }
   job.used++;if(!e.h)job.solid++
  }
  triBudget-=end-job.cursor;job.cursor=end;
  if(end===count){job.cursor=0;job.partIndex++;job.xp=null}
 }
 return job.partIndex>=job.parts.length
}
function artUpload(job){
 const out={vao:gl.createVertexArray(),vb:gl.createBuffer(),origin:job.origin,triangles:job.used,solid:job.solid};
 if(!out.vao||!out.vb){artDisposeTile(out);return {}}
 gl.bindVertexArray(out.vao);gl.bindBuffer(gl.ARRAY_BUFFER,out.vb);
 gl.bufferData(gl.ARRAY_BUFFER,job.u.subarray(0,job.used*3*ART_PACKED_STRIDE),gl.STATIC_DRAW);
 const stream=(at,len,t,u,offset)=>{gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,len,t,u,ART_PACKED_STRIDE,offset)};
 stream(0,3,gl.FLOAT,false,0);stream(1,3,gl.SHORT,true,12);
 stream(2,3,gl.UNSIGNED_BYTE,true,20);stream(3,1,gl.UNSIGNED_BYTE,false,23);
 gl.bindVertexArray(null);return out
}
function artTileIndex(x,bank=artStage){
 return Math.max(0,Math.min(bank.a.tiles.length-1,Math.floor(x/bank.a.tileMeters)))
}
function artPrepare(){
 artWant(stage);
 const bank=artStage;
 if(!bank)return;
 const x=state==='home'?0:travel,here=artTileIndex(x),top=bank.a.tiles.length-1;
 const last=Math.min(top,here+(mobileGPU?2:3));
 const order=[here,Math.min(top,here+1),Math.max(0,here-1),Math.min(top,here+2),last];
 for(const [key,value] of bank.cache){
  if(key<here-2||key>last+1){artDisposeTile(value);bank.cache.delete(key)}
 }
 if(artJob&&(artJob.tileIndex<here-1||artJob.tileIndex>last))artJob=null;
 if(!artJob){
  for(const i of order){
   if(bank.cache.has(i))continue;
   artJob=artJobFor(bank,i);
   if(!artJob){bank.cache.set(i,{});continue}
   break
  }
 }
 if(artJob&&artBuildTile(bank,artJob,ART_BUILD_CHUNK)){
  const tile=artJob.used>0?artUpload(artJob):{};
  bank.cache.set(artJob.tileIndex,tile);artJob=null;
 }
 const current=bank.cache.get(here),next=bank.cache.get(Math.min(top,here+1));
 // Flip collectively: never paint legacy and Blender on the same ready tile.
 artTransition=state!=='home'&&!!current?.vao&&(!!next?.vao||here===top||!!(next&&!next.vao));
 artVisible=[];
 if(artTransition){
  let budget=ART_FRAME_CAP;
  for(const i of [here,here+1,here-1,here+2,here+3]){
   if(i<0||i>top||(mobileGPU&&i>here+2))continue;
   const tile=bank.cache.get(i);
   if(!tile?.vao||tile.triangles>budget)continue;
   artVisible.push(i);budget-=tile.triangles
  }
 }
 artTelltale(artTransition?'active':current?'ready':'staging')
}
function blenderArtCovers(x){
 return artTransition&&artVisible.includes(artTileIndex(x))
}
function artProtected(tile,bank){
 const a=tile*bank.a.tileMeters,b=a+bank.a.tileMeters;
 for(let x=a;x<=b;x+=4)if(skySection(x)||clearOverhead(x)||inGallery(x))return true;
 return false
}
function drawBlenderAtlas(shadow){
 if(!artTransition)return;
 const bank=artStage,center=artCenter(bank.path,travel),here=artTileIndex(travel);
 if(!shadow)draw(artHorizon[stage]);
 const order=shadow?[here,here+1,here-1]:artVisible;
 let remaining=shadow?(mobileGPU?65000:132000):ART_FRAME_CAP;
 for(const i of order){
  if(i<0||i>=bank.a.tiles.length||(mobileGPU&&i>here+2))continue;
  const tile=bank.cache.get(i);
  if(!tile?.vao||tile.triangles>remaining)continue;
  if(shadow&&(i*bank.a.tileMeters>travel+30||(i+1)*bank.a.tileMeters<travel-24))continue;
  const tris=tile.solid===tile.triangles||!artProtected(i,bank)?tile.triangles:tile.solid;
  if(!tris)continue;
  mat('model',tr(tile.origin[0]-center[0],0,tile.origin[1]-center[1]));
  num('neck',0);
  gl.bindVertexArray(tile.vao);gl.drawArrays(gl.TRIANGLES,0,tris*3);
  remaining-=tris
 }
}
