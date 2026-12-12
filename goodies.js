// Road furniture and collectibles, in meters. Travel is along local +X.
const coneMesh=batch(()=>{
 for(let z of [-.56,.56])under(tr(0,0,z),()=>{
  box([0,.052,0],[.71,.104,.71],graf);box([0,.118,0],[.64,.062,.64],0xff5609);
  let a=.14;
  for(let h of [.36,.49,.64,.76,.96]){
   cyl([0,a,0],[0,h,0],.303-.25*a,h===.49||h===.76?white:0xff4303,15,18,.303-.25*h);a=h
  }
 })
});
const crateMesh=batch(()=>{
 for(let i=0;i<5;i++)box([0,.119+.23*i,0],[1.2,.222,1.42],i%2?0xc6752c:0xe4923c);
 for(let s of sides){
  box([0,.575,s*.67],[1.27,1.16,.136],0xffc574);
  box([0,.58+s*.50,0],[1.29,.128,1.46],0xffc574);
  under(M(tr(-.642,.583,0),rx(s*.65)),()=>box([0,0,0],[.062,.123,1.56],0xffc574));
  for(let h of [.08,1.06])cyl([-.658,h,s*.66],[-.674,h,s*.66],.037,graf,1,8)
 }
 box([-.68,.58,0],[.028,.43,.46],0xd72c10,15);
 box([-.704,.643,0],[.026,.173,.06],white,15);box([-.704,.47,0],[.026,.06,.06],white,15)
});
const poolMesh=batch(()=>{
 for(let i=0;i<3;i++){
  const h=[.022,.033,.04][i],w=[1.28,1.20,1.08][i];
  grid(44,1,(u,t)=>{let a=u*T,r=t*w*(.96+.05*sin(5*a)+.03*sin(9*a));vertex([.81*r*cos(a),h,r*sin(a)],Y,[0x123851,0x5af1fd,0x087ccc][i],i===1?15:2)})
 }
 for(let z of [-.58,0,.58])under(M(tr(0,.054,z),rx(P/2)),()=>ring(O,.214,.02,0x6cdcff,15,22,6,1,.21,3.67));
});
const carMesh=batch(()=>{
 const paint=0xf04a21,glass=0x183652;
 function body(rings,color,k){
  const rows=rings.map(([h,x,l,b])=>[[l-.18,b],[l,b-.18],[l,.18-b],[l-.18,-b],[.18-l,-b],[-l,.18-b],[-l,b-.18],[.18-l,b]].map(([a,z])=>[a+x,h,z]));
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<8;j++){let a=rows[i],b=rows[i+1],n=(j+1)%8;face(a[j],a[n],b[n],b[j],color,k)}
  const cap=rows.at(-1);
  for(let j=1;j<7;j++)face(cap[0],cap[j],cap[j+1],null,color,k)
 }
 body([[.23,0,1.54,.72],[.4,0,1.69,.83],[.78,0,1.65,.846],[.94,-.1,1.48,.8]],paint,2);
 body([[.93,-.23,1.23,.775],[1.44,-.32,.86,.635]],glass,1);
 body([[1.43,-.32,.9,.667],[1.52,-.32,.83,.62]],cream,2);
 box([-1.66,.36,0],[.139,.17,1.41],graf);box([-1.689,.582,0],[.071,.217,.512],cream,15);
 box([-1.508,.979,0],[.18,.066,1.28],paint,2);
 for(let s of sides){
  box([-1.669,.733,s*.544],[.058,.169,.365],0xff160d,15);
  box([-1.71,.763,s*.54],[.036,.042,.31],0xff9754,15);
  box([1.645,.714,s*.47],[.073,.14,.36],cream,15);
  cyl([-.39,.92,.793*s],[-.39,1.46,.64*s],.042,graf);
  cyl([-1.406,.952,.621*s],[-1.02,1.46,.516*s],.053,paint,2);
  ball([.672,1,.84*s],[.17,.081,.149],paint,2);
  for(let x of [-1.07,1.07]){
   cyl([x,.306,.671*s],[x,.306,.883*s],.306,black,0,26);
   cyl([x,.306,.884*s],[x,.306,.892*s],.168,steel,1,16);
   cyl([x,.306,.893*s],[x,.306,.898*s],.105,graf,2,10)
  }
 }
});
function badge(color,make){
 return batch(()=>{
  cyl([0,0,-.098],[0,0,.098],.528,0x152145,2,8);
  for(let z of [-.08,.09])ring([0,0,z],.504,.042,color,15,8,8);
  make()
 })
}
const boostMesh=badge(0x36ff9d,()=>{
 for(let h of [-.135,.114])for(let s of sides)under(M(tr(.126*s,h,.134),rz(-s*.65)),()=>box(O,[.377,.127,.065],0x32ff85,15))
});
const magnetMesh=badge(0xd375ff,()=>{
 ring([0,.04,.15],.22,.087,0xff46c8,15,22,10,1,P,T);
 for(let s of sides){
  box([s*.22,.135,.15],[.17,.21,.16],0xfb3bbc,15);
  box([s*.22,.279,.15],[.17,.105,.16],white,15)
 }
});
const medMesh=badge(0xff424a,()=>{
 box([0,0,.13],[.647,.194,.08],0xff1b31,15);
 box([0,0,.131],[.194,.65,.081],0xff1b31,15);
 box([0,0,.178],[.51,.096,.02],white,15);box([0,0,.18],[.096,.51,.02],white,15)
});
const shieldMesh=batch(()=>{
 for(let i=0;i<8;i++)under(M(tr(0,.59,0),rx(P/2)),()=>ring(O,.813,.017,0x35edff,15,15,5,1,i*P/4,i*P/4+.59));
});
const particles=[0xffae2c,0x66ffff,0x138cfc,0xffe861,0x52ff9a,0xca70ff,0xff345f].map(c=>batch(()=>box(O,[.052,.14,.057],c,15)));
let bits=[];
function burst(c,n,h=1){
 for(let i=0;i<n;i++){
  let a=i*2.4,r=1.8+1.7*sin(i*19.2)**2;
  bits.push({base:place(pathAngle,lane),c,h,dx:r*cos(a)+v*.42,dz:r*sin(a),dy:1.5+3*sin(i*3.75)**2,t:clock,i})
 }
}
function effects(){
 if(shield)draw(shieldMesh,M(place(pathAngle,lane),tr(0,height+.074*sin(clock*5),0),ry(clock*2)));
 for(let b of bits){
  let t=clock-b.t,s=max(.01,1-1.75*t);
  draw(particles[b.c],M(b.base,tr(b.dx*t,b.h+b.dy*t-8*t*t,b.dz*t),rx(t*10+b.i),rz(t*8+b.i),scale(s,s,s)))
 }
}
