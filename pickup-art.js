// Pickup faces point down the lane. Raised rims separate them from bright scenery.
const ink=0x101738;
function emblem(points,z,color,thickness=.06){
 const front=points.map(([x,y])=>[x,y,z]);
 for(let i=1;i<front.length-1;i++)face(front[0],front[i],front[i+1],null,color,15);
 for(let i=0;i<front.length;i++){
  const a=front[i],b=front[(i+1)%front.length];
  face(a,b,add(b,[0,0,-thickness]),add(a,[0,0,-thickness]),ink,2)
 }
}
function tokenBase(rim,fill,n=32){
 cyl([0,0,-.19],[0,0,.08],.79,ink,2,n);
 ring([0,0,.085],.728,.064,rim,15,n,8);
 cyl([0,0,.08],[0,0,.11],.64,fill,1,n);
 cyl([0,0,-.192],[0,0,-.189],.53,0x263545,2,n);
 ring([0,0,-.169],.63,.022,0xa7bdc0,2,n,5);
 for(let i=0;i<10;i++){
  const t=i*P/5;const c=i%2?0x4d6574:rim;
  under(M(tr(.74*sin(t),.74*cos(t),-.035),rz(-t)),()=>box(O,[.075,.054,.13],c,2));
 }

 for(const s of sides)ball([s*.722,0,.127],.051,white,15,9,6)
}
function strokeIcon(points,width,tint,z=.19){
 for(let i=0;i<points.length;i++){
  const p=[...points[i],z];
  if(i)cyl([...points[i-1],z],p,width,tint,15,10);
  ball(p,width,tint,15,10,7)
 }
}
const guardMesh=batch(()=>{
 const shape=[[0,.86],[.74,.59],[.68,-.1],[.48,-.52],[0,-.87],[-.48,-.52],[-.68,-.1],[-.74,.59]];
 for(const [factor,z,c] of [[1.07,0,ink],[1,.07,0x49eeff],[.87,.12,white],[.77,.16,0x0854cc]])
  emblem(shape.map(([x,y])=>[factor*x,factor*y]),z,c,.18);
 emblem([[0,.62],[.55,.43],[.47,-.13],[.3,-.38],[0,-.62]],.18,0x0777eb,.02);
 strokeIcon([[-.31,.03],[-.07,-.19],[.34,.28]],.092,white,.25);
 for(const s of sides){
  ball([s*.48,.43,.21],[.043,.043,.026],0xcbe6ec,2,8,6);
  ball([s*.42,-.19,.2],[.031,.031,.018],0x9fcdd3,2,8,6);
  strokeIcon([[s*.19,-.56],[s*.29,-.47]],.028,0x79d9e8,.17);
 }
});
const boostMesh=batch(()=>{
 tokenBase(0xff7a15,0x9b2217,8);
 emblem([[-.39,-.08],[-.04,.61],[.36,.61],[.07,-.08]],.21,0xffe525);
 emblem([[-.04,.14],[.41,.14],[-.25,-.62]],.23,0xffe525);
 strokeIcon([[.01,.51],[.22,.51]],.026,white,.25);
 for(const s of sides)for(let i=0;i<2;i++){
  under(M(tr(s*.47,.28-i*.53,.144),rz(-s*.35)),()=>box(O,[.035,.18,.03],0xe19c51,2));
 }
});
const coolToken=batch(()=>{
 tokenBase(0x3dffa8,0x02423d);
 ring([0,0,.16],.47,.047,0xc7ffec,15,30,6);
 for(let i=0;i<4;i++)under(rz(i*P/2),()=>box([0,.39,.2],[.05,.1,.039],white,15));
 strokeIcon([[0,.29],[0,0],[.23,-.15]],.062,white,.21);
 ball([0,0,.26],.086,0xffce32,15,12,8);
 for(const s of sides)for(let i=0;i<3;i++){
  strokeIcon([[s*.59,(i-1)*.15],[s*.53,(i-1)*.15],[s*.49,(i-1)*.1]],.017,0x70c1a4,.13);
  ball([s*.61,(i-1)*.15,.135],[.025,.025,.017],0xffbc68,2,7,5);
 }
 box([0,.81,0],[.36,.16,.28],0x29ff9a,15)
});
const activityIcons={
 shoes:batch(()=>{
  tokenBase(0xffc331,0x65204e);
  // Raised boot and a double spring sole.
  emblem([[-.47,.37],[-.07,.37],[.09,.02],[-.44,-.13]],.18,0xff521c);
  emblem([[-.47,.03],[.09,.13],[.41,-.014],[.51,-.19],[-.46,-.19]],.205,0xff851b);
  strokeIcon([[-.47,.4],[-.08,.4]],.054,white,.26);
  strokeIcon([[-.47,-.18],[.46,-.18]],.056,white,.26);
  for(let i=0;i<3;i++)strokeIcon([[-.12+.105*i,.22-.08*i],[-.18+.105*i,.1-.08*i]],.029,white,.25);
  strokeIcon([[-.32,-.33],[-.16,-.44],[0,-.33],[.16,-.44],[.32,-.33]],.044,0xffde57);
  for(let s of sides)strokeIcon([[.29,.5],[.29+s*.117,.36]],.038,0xffdc39);
  for(let i=0;i<5;i++)box([-.34+i*.157,-.22,.217],[.105,.043,.046],0x29364a,2);
  strokeIcon([[.11,.066],[.23,.038],[.39,-.058]],.023,0xffcd87,.228);
 }),
 flight:batch(()=>{
  tokenBase(0x35ecff,0x073c92);
  // A swept, upward-pointing aircraft with a split tail.
  for(const s of sides){
   emblem([[0,.6],[s*.112,.23],[s*.53,-.085],[s*.56,-.22],[0,-.08]],.2,white);
   emblem([[0,.55],[s*.085,.19],[s*.062,-.3],[0,-.44]],.23,white);
   emblem([[0,-.22],[s*.25,-.43],[s*.23,-.53],[0,-.44]],.21,0x5fffff)
  }
  ball([0,.22,.27],[.055,.113,.032],0x028eff,15,10,8);
  for(const s of sides){
   strokeIcon([[s*.165,.126],[s*.33,-.003],[s*.48,-.123]],.022,0x2771a5,.224);
   ball([s*.459,-.132,.23],[.031,.031,.018],s>0?0xe9a963:0x5ff5db,15,9,5);
  }
 })
};
const mysteryBox=batch(()=>{
 box([0,0,-.09],[1.32,1.32,.66],0x5526b9,2);
 box([0,0,.24],[1.21,1.21,.07],0x39127d);
 for(const s of sides){
  box([s*.62,0,.26],[.105,1.33,.1],0xc36aff,15);
  box([0,s*.62,.26],[1.33,.105,.1],0xc36aff,15);
  for(const t of sides)box([s*.59,t*.59,.315],[.21,.21,.1],0xffba21,15)
 }
 strokeIcon([[-.27,.21],[-.19,.36],[.04,.407],[.235,.34],[.265,.17],[.2,.06],[.015,-.046],[0,-.12]],.091,0xffed6a,.36);
 ball([0,-.37,.36],.11,white,15,14,9);
 for(const s of sides){
  box([s*.617,.05,-.11],[.09,.96,.53],0x342b51,2);
  for(let i=0;i<3;i++)box([s*.679,.045-i*.104,-.056],[.012,.05,.26],0x815fc0,2);
  for(const t of sides)box([s*.592,t*.592,-.366],[.136,.117,.105],0x9470bb,2);
 }
});
const windPad=batch(()=>{
 box([0,.026,0],[4.32,.064,2.22],0x06383b);
 // An upright pair of speed chevrons remains legible on rising slopes.
 under(M(tr(.4,1.1,0),ry(-P/2)),()=>{
  for(const y of [-.22,.22]){
   const points=[[-.56,y-.15],[0,y+.14],[.56,y-.15]];
   strokeIcon(points,.156,ink,.04);
   strokeIcon(points,.103,y>0?0x10ff98:white,.16)
  }
 });
 for(const s of sides){
  for(let i=0;i<6;i++){
   box([(i-2.5)*.67,.075,s*.756],[.34,.014,.088],0x4b7766,2);
   ball([(i-2.5)*.67,.09,s*.914],[.032,.012,.032],0xbdc9bb,2,8,5);
  }
  box([0,.08,1.045*s],[4.3,.08,.11],0x32ffbc,15);
  for(let j=-1;j<=1;j++)under(M(tr(j*1.24,.095,.43*s),ry(-s*.6)),()=>box(O,[.37,.06,1.19],j===0?white:0x1cff89,15));
  for(let j=-1;j<=1;j++)box([j*1.24,.21,s*1.05],[.29,.28,.13],0x50ffd8,15)
 }
});
