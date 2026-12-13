// Each face has an inset flat centre and a shared rounded edge profile.
function bevelBox(p,r,c,k){
 const bevel=min(.108,min(...r)*.22);
 const half=r.map(x=>x*.5),core=half.map(x=>x-bevel);
 for(let axis=0;axis<3;axis++)for(let side of [-1,1]){
  const u=(axis+1)%3,v=(axis+2)%3;
  grid(3,3,(_,__,i,j)=>{
   const q=[0,0,0],normal=[0,0,0];
   q[axis]=side*core[axis];normal[axis]=side;
   q[u]=(i<2?-1:1)*core[u];q[v]=(j<2?-1:1)*core[v];
   normal[u]=i===0?-1:i===3?1:0;
   normal[v]=j===0?-1:j===3?1:0;
   const n=unit(normal);
   vertex(add(p,add(q,mul(n,bevel))),n,c,k)
  })
 }
}
function firLayer(x,y,z,r,h,seed,snow){
 const green=[0x165445,0x1b7356,0x20895e,0x5eaa62][seed];
 function skirt(cap){
  const size=cap?.95:1,offset=cap?.075:0;
  grid(30,7,(u,t)=>{
   const a=T*u,phi=a*6+seed*1.82+x;
   const lobes=.072*cos(phi)+.036*sin(2*phi);
   const ridge=1+lobes*(1-t);
   const shape=(1-t)**1.39;
   const radius=r*size*shape*ridge;
   const drop=(.12+.095*cos(phi))*(1-t)**3;
   const dy=offset+t*(1-offset)-drop*(cap?.65:1);
   const slope=1.39*r*size*(1-t)**.39/h;
   const n=unit([cos(a),slope,sin(a)]);
   const tint=.82+.18*t+.045*cos(phi);
   vertex([x+radius*cos(a),y+h*dy,z+radius*sin(a)],n,mul(rgb(cap?0xf1faff:green),tint),cap?0:10,0,.03*t)
  })
 }
 skirt(false);if(snow)skirt(true)
}
