const lowGate=batch(()=>{
 for(let s of sides){
  box([0,1.28,4.11*s],[.32,2.56,.23],0x15335e,2);
  box([-.18,1.24,4.11*s],[.04,2.48,.094],0x37edff,15);
  for(let j=0;j<4;j++)box([0,.25+j*.33,4.11*s],[.39,.13,.3],0x137bea,15)
 }
 box([0,2.04,0],[.31,.74,8.25],0x0148cc,15);
 for(let h of [1.69,2.4])box([-.167,h,0],[.05,.056,8.28],0x32eaff,15);
 for(let z of [-2.7,0,2.7]){
  for(let h of [2,2.25])for(let s of sides)cyl([-.19,h+.086,z+.32*s],[-.19,h-.098,z],.061,white,15,8);
  for(let s of sides)box([-.186,2.055,z+.88*s],[.05,.105,.46],0x3bdaff,15);
 }
});
const logMesh=batch(()=>{
 cyl([0,.244,-1.33],[0,.244,1.33],.24,0xbf5420,0,14);
 for(let z of [-1.1,-.71,.71,1.1])cyl([0,.244,z-.073],[0,.244,z+.073],.251,0xffa400,15,14);
 for(let s of sides)cyl([-.23,.49,s*.23],[-.23,.67,0],.05,0xffda22,15)
});
const tireMesh=batch(()=>{
 ring(O,.589,.21,0x1a2232,0,32,9,1.5);
 for(let s of sides)ring([0,0,.25*s],.595,.072,0xe82914,15,32,6);
 for(let i=0;i<18;i++)under(rz(T*i/18),()=>box([0,.773,0],[.113,.083,.27],i%3?0x343c4a:0xff3622,i%3?0:15));
 for(let i=0;i<3;i++)under(rz(T*i/3),()=>box([0,.22,0],[.12,.48,.25],0xff6522,15))
});
const zones=[['晴海公路',0],['青松山谷',0],['落日大桥',1],['暮光街区',1],['流光隧道',2],['霓虹港湾',2],['云上雪岭',0]];
function pineAt(x,z,h,snow){
 cyl([x,-.3,z],[x,h*.56,z],.21,0x64442b,0,7,.115);
 for(let k=0;k<4;k++){
  let y=h*(.19+.165*k),r=h*(.215-k*.027);
  firLayer(x,y,z,r,h*.36,k,snow)
 }
}
const bridgeArchHeadroom=2.34,bridgeTrussHeadroom=2.15,neonCeiling=16.25;
const arch=batch(()=>{
 for(let s of sides){
  box([0,6,5.25*s],[.95,12,.88],0xe44326,1);
  box([0,11.96,5.25*s],[1.14,.38,1.05],0xffaa58,15);
  for(let i=0;i<6;i++){
   let x=i*2.5-7.5,y=8.4+3.3*(abs(x)/7.5)**2,yn=8.4+3.3*(abs(x+2.5)/7.5)**2;
   cyl([x,y,s*4.9],[x+2.5,yn,s*4.9],.102,0xe6572b,1,7);
   cyl([x,.45,s*4.9],[x,y,s*4.9],.045,0xff9756,1,6)
  }
 }
 for(let h of [7.2,10.8])box([0,h,0],[.75,.65,10.5],0xbd331c,1)
});
function zoneMesh(i,previewOnly=false){return batch(()=>{
 let glow=[0xffc744,0x86ffa9,0xffba42,0xff7554,0x39cdff,0xf142ea,0x6cafff][i];
 for(let s of previewOnly?[-1]:sides){
  let z=4.65*s;
  if(i===0){
   cyl([0,0,z],[0,3.3,z],.045,0x1f535f,1,8);
   for(let j=0;j<3;j++)box([0,2.97-.43*j,z],[.058,.451,.43],j===1?white:s<0?0x00b9cb:0xff6e29,0)
  }
  if(i===1||i===6){
   for(let j=0;j<3;j++)pineAt(-4+j*3.4,s*(6.42+(j%2)*1.5),4.5+3.6*sin(j*4+s)**2,i===6);
   if(i===6)box([0,.035,s*5.88],[10.05,.22,2.31],0xddfaff);
  }
  if(i===2||i===4||i===5){
   box([0,.37,z],[10.04,.76,.31],0x1e3045,2);
   box([0,.68,z-.17*s],[10.06,.06,.043],glow,15)
  }
  if(i===3||i===5){
   box([0,-.46,8.95*s],[10.1,1.25,8.6],0x283356);
   box([0,.18,5.52*s],[10,.13,1.79],0x566282);
   for(let j=-4;j<=4;j+=2)box([j,.25,s*5.52],[.044,.03,1.76],0x303955);
   for(let j of [-3,3]){
    box([j,.55,5.13*s],[2.14,.59,.52],0x202c4c);
    for(let a of [-.74,0,.74])ball([j+a,1,5.13*s],[.44,.33,.32],0x24777a,0,7,4)
   }
   cyl([0,0,z],[0,5.65,z],.08,0x262848,2,8);
   cyl([0,5.65,z],[0,5.65,z-1.38*s],.08,0x262848,2,8);
   box([0,5.54,z-1.27*s],[.35,.12,.78],0xffeecb,15)
  }
  if(i===4){
   cyl([0,neonCeiling-1.68,s*4.91],[0,neonCeiling-.09,s*3.3],.36,0x385178,2,6);
   cyl([0,neonCeiling-1.68,s*4.57],[0,neonCeiling-.36,s*3.21],.086,glow,15,6);
   for(let j of [-3,3])for(let a of sides)
    cyl([j,2.8+a*.49,s*4.88],[j+.62,2.8,s*4.88],.087,0x77efff,15,6);
   box([0,neonCeiling/2-.03,5.28*s],[10.57,neonCeiling+.06,.52],0x17253f,1);
   box([0,neonCeiling/2-.17,4.94*s],[.41,neonCeiling-.02,.26],0x263450);
   box([0,3.3,4.78*s],[.11,5.87,.076],glow,15);
   for(let h of [1.32,5.6,10.5,neonCeiling-.7])box([0,h,4.99*s],[10.43,.076,.11],h>2?glow:0xff8042,15)
  }
 }
 if(i===4){
  box([0,neonCeiling,0],[10.63,.44,10.4],0x202d4a);
  for(let s of sides)box([0,neonCeiling-.26,2.73*s],[8,.076,.28],0xb7eaff,15)
 }
 if(i===5)for(let s of sides)cyl([0,5.4,4.66*s],[0,7,3*s],.09,glow,15)
})}
const zoneModels=zones.map((_,i)=>zoneMesh(i));
const menuModels=[0,1,2,5,6].map(i=>zoneMesh(i,true));
const cables=batch(()=>{
 for(let x of [-10,10])box([x,5,-5.1],[.54,10,.54],0xca4327,1);
 for(let x=-10;x<10;x++){
  const point=u=>[u,2.8+.069*u*u,-5.1];
  cyl(point(x),point(x+1),.097,0xe6522a,1,8);
  if(x%2===0)cyl([x,.5,-5.1],point(x),.046,0xffbf66,1,6)
 }
});
function landscape(shadow){
 let n=floor(travel/10);
 for(let j=max(0,n-1);j<=n+(shadow?1:10);j++){
  let x=j*10+5,i=areaAt(x);
  let pose=M(onRoad(x),rz(Math.atan(incline(x))));
  // Open the flight corridor before takeoff and past the return to the road.
  if(skySection(x)||clearOverhead(x)){
   draw(roadTrim[stage],pose);
   if(i===2)draw(zoneModels[i],pose);
   continue
  }
  if(inGallery(x)){drawGallery(x);draw(roadTrim[stage],pose);continue}
  if(blenderArtCovers(x)){draw(roadTrim[stage],pose);continue}
  district(j,i,i===2?M(pose,scale(1,bridgeTrussHeadroom,1)):pose,shadow);
  roadside(j,i,pose,shadow);
  if(i===2&&j%3===0)draw(arch,M(pose,scale(1,bridgeArchHeadroom,1)));
  if(i===1||i===6)draw(zoneModels[i],M(pose,scale(1,1+.23*sin(j*2.3),j%2?1:1.14)));
  else if(i!==0||j%2===0)draw(zoneModels[i],pose)
 }
}
const fxCanvas=$('#fx'),paint=fxCanvas.getContext('2d');
function drawImpact(w,h){
 const age=clock-impactStart,t=clamp(age/.39);
 if(!shock||t>=1)return;
 const spread=min(w,h)*impactSize,ringSize=spread*(.055+.4*(1-(1-t)**3));
 paint.save();
 paint.translate(impactCenter[0]*w,impactCenter[1]*h);
 paint.globalCompositeOperation='lighter';
 // A short pressure ring followed by longer tapered fragments.
 paint.globalAlpha=.85*(1-t)**3;
 paint.strokeStyle=impactTint;paint.lineWidth=spread*.023*(1-t);
 paint.beginPath();paint.arc(0,0,ringSize,0,T);paint.stroke();
 paint.strokeStyle='#fff4be';paint.lineWidth=max(1,spread*.005);
 paint.beginPath();paint.arc(0,0,ringSize*.94,0,T);paint.stroke();
 for(let i=0;i<42;i++){
  const angle=i*2.4+sideHit*.35,dx=cos(angle),dy=sin(angle);
  const size=.62+.38*sin(i*74)**2,dist=ringSize*size*(.68+i%4*.31);
  const tail=spread*(.026+.13*(i%7)/7)*(1-t);
  const width=spread*(.002+.005*size)*(1-t);
  const x=dx*dist,y=dy*dist+spread*t*t*.29;
  paint.globalAlpha=1-t*t;paint.fillStyle=i%4?impactTint:'#fffbe4';
  paint.beginPath();paint.moveTo(x+dx*tail,y+dy*tail);
  paint.lineTo(x-dy*width,y+dx*width);paint.lineTo(x-dx*tail*.42,y-dy*tail*.42);
  paint.lineTo(x+dy*width,y-dx*width);paint.fill()
 }
 paint.restore()
}
function motionOverlay(){
 let w=innerWidth,h=innerHeight;
 if(fxCanvas.width!==w||fxCanvas.height!==h){fxCanvas.width=w;fxCanvas.height=h}
 paint.clearRect(0,0,w,h);
 if(shock)drawImpact(w,h);
 let intensity=clamp(speedFx*.83+rush*.78+drive()*.22)*smoothUnit((elapsed-1.25)/.95),rain=zone===5,snow=zone===6;
 paint.lineCap='round';
 if(intensity>.023){
  paint.strokeStyle='rgba(204,248,255,'+(.34*intensity)+')';paint.lineWidth=1.6;
  paint.beginPath();
  for(let i=0;i<76;i++){
   const a=i*2.4,phase=(i*.381+travel*(.034+.004*(i%5)))%1;
   const r=.355+phase*phase*.37,b=r+.014+intensity*(.048+.095*phase);
   paint.moveTo(w*(.5+cos(a)*r),h*(.39+sin(a)*r));paint.lineTo(w*(.5+cos(a)*b),h*(.39+sin(a)*b))
  }paint.stroke()
 }
 if(rain||snow){
  paint.strokeStyle=rain?'#aeeaff58':'#ffffffcb';paint.lineWidth=rain?1.2:2.6;paint.beginPath();
  for(let j=0;j<116;j++){
   let x=w*((j*.618+clock*.069)%1),y=h*((j*.3152+clock*(rain?1.27:.17)*(1+(j%5)/6))%1);
   if(snow)x+=sin(j+clock*.72)*21;
   paint.moveTo(x,y);paint.lineTo(x+(rain?3:1),y+(rain?13:1))
  }paint.stroke()
 }
}
function preview(shadow){
 let delta=travel%10;
 for(let i=shadow?-1:-7;i<=1;i++){
  let x=i*10-delta,p=place(pathAngle+x/radius);
  if(zone===2&&(floor(travel/10)+i)%2===0)draw(cables,p);
  roadside(floor(travel/10)+i,zone,p,shadow);draw(menuModels[stage],p)
 }
}
