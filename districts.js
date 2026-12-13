// District landmarks are static GPU batches. Only the moving parts get separate poses.
const palmPier=batch(()=>{
 box([0,-.43,0],[10.2,.8,3.1],0xa16542);
 for(let k=-6;k<=6;k++)box([k*.77,-.04,0],[.75,.1,3.08],k%2?0xffd487:0xf3b46d);
 for(let x of [-4,0,4]){
  cyl([x,-9,-1.2],[x,.85,-1.2],.12,0x764439,0,8);
  cyl([x,.68,-1.2],[x,.83,-1.2],.14,cream,0,8)
 }
 for(let h of [.35,.69])box([0,h,-1.2],[10,.043,.043],cream);
 for(let k=0;k<8;k++){
  const pt=n=>[-3+.018*n*n,.58*n,.1];
  cyl(pt(k),pt(k+1),.217-k*.01,k%2?0xb67042:0x8b5038,0,14,.18-k*.01)
 }
 for(let j=0;j<11;j++)under(M(tr(-1.85,4.62,.1),ry(j*2.4)),()=>{
  const l=1.9+.45*cos(j),h=j%2?.74:1.34;
  for(let s of sides)surf(24,3,(u,v)=>[l*u,h*sin(u*2.9)-.68*u-.16*v,s*.38*v*sin(P*u)*(1-.13*v*cos(u*P*20))],s>0?0x50b956:0x139660,10)
 });
 for(let j=0;j<3;j++)ball([-1.74+.23*cos(2*j),4.34,.12+.23*sin(2*j)],.18,0x836032,0,7,4);
 cyl([2,0,0],[2,2.68,0],.055,cream);
 box([2,.77,0],[1.2,.09,1.2],0xffe6bc);
 for(let j=0;j<12;j++){
  const paint=j%2?cream:0xff4835;
  surf(6,5,(u,v)=>{
   const a=(u+j)*T/12;
   return [2+1.4*v*cos(a),2.74-.59*v**1.5+.068*sin(u*P)*v,1.4*v*sin(a)]
  },paint);
  surf(6,1,(u,v)=>{
   const a=(u+j)*T/12;
   return [2+1.4*cos(a),2.15+.068*sin(u*P)-v*(.1+.15*sin(P*u)),1.4*sin(a)]
  },paint)
 }
 for(let s of sides){
  box([2+s,.46,0],[.5,.14,.56],0x25b6c9);
  cyl([2+s,0,0],[2+s,.46,0],.08,graf)
 }
});
const pierWheel=batch(()=>{
 for(let r of [7.3,7.9])ring(O,r,.129,white,0,48,5);
 for(let j=0;j<16;j++){
  const x=7.78*cos(j*T/16),y=7.78*sin(j*T/16);
  cyl(O,[x,y,0],.059,cream,0,5);
  ball([x,y,0],[.72,.68,.51],[0xff5538,0xffbb24,0x1bc1d1,0xfb7485][j%4],0,16,10);
  ball([x,y,.26],[.52,.4,.34],0x205487,17,14,9)
 }
 cyl([0,0,-.6],[0,0,.6],1.21,0xf6423b);ball([0,0,.62],.69,0xffcf33,15,8,5)
});
const wheelStand=batch(()=>{
 box([0,-.46,0],[14,.91,7],0x27597b);
 for(let s of sides)for(let a of sides)cyl([4*s,-8,2*a],[0,10,a],.28,cream,0,7);
 for(let s of sides)cyl([5*s,0,1],[0,10,1],.27,0xf7533d,0,8)
});
const rockyBluffs=[false,true].map(snow=>batch(()=>{
 for(let j=-3;j<=3;j++){
  let h=6+5*sin(j*4)**2;
  rock([2.65*j,-3,.9*cos(j*2)],[3.46,h,4],snow?0x7186a6:0x476763,9,6,.21);
  rock([2.65*j,h-3.83,.9*cos(j*2)],[3.3,1.7,3.9],snow?0xf6ffff:0x78b449,9,5,.13)
 }
 for(let j=-2;j<=2;j++)pineAt(j*3,3*sin(j)**2,2.38,7+cos(j*3)*2,snow)
}));
const millBase=batch(()=>{
 cyl([0,-2,0],[0,7,0],2.9,0xffebc7,0,14,1.97);
 cyl([0,6.91,0],[0,9.5,0],2.49,0xe64a34,0,14,.16);
 for(let y of [1,3.1,6.84])cyl([0,y,0],[0,y+.16,0],2.99-y*.1,0x783725);
 for(let j=0;j<9;j++)under(ry(T*j/9),()=>{
  box([0,4,2.4],[.81,1.2,.27],0x2b546c);box([0,4,2.56],[.065,1.2,.06],white)
 })
});
const millSails=batch(()=>{
 for(let j=0;j<4;j++)under(rz(j*P/2),()=>{
  box([2.85,0,0],[5.76,.18,.25],0x5c3928);
  box([3.42,.6,0],[4.42,1.11,.13],0xfff3d1);
  for(let k=0;k<6;k++)box([1.2+.87*k,.59,.09],[.09,1.23,.09],0xb97944)
 });
 ball(O,.51,0xf14f2b,0,9,6)
});
const bridgeTruss=batch(()=>{
 for(let s of sides){
  box([0,-6,s*4.41],[1.3,12,1.28],0x953f3c);
  box([0,6,s*5.25],[1.13,12,.45],0xcc3922);
  for(let y of [.9,2,6.78,7.64,10.36,11.22])box([0,y,s*5.25],[1.27,.21,1.16],0xf89b48);
  box([-.54,4.26,s*5.25],[.09,4.4,.18],0xffd789,15);
  for(let j=0;j<4;j++)cyl([0,7.5,-3.75+j*2.5+1.25*s],[0,10.6,-3.75+j*2.5],.129,0xff7c31,1,6)
 }
 for(let j=-6;j<=6;j++)ball([-.44,7.2,j*.78],.11,0xffec8b,15,6,4);
 for(let s of sides)cyl([-.5,8.27,1.36*s],[-.5,9.77,0],.18,cream,15,7)
});
const ferry=batch(()=>{
 cyl([-11,.5,0],[11,.5,0],1.9,0xd73f25,0,8);
 box([0,1.53,0],[21,1.68,4.96],0xffedcd);
 for(let j=0;j<3;j++){
  box([0,2.6+j*1.09,0],[18-2*j,1.12,4.3],0x1f5a79);
  box([0,3.1+j*1.09,0],[18.4-2*j,.19,4.68],cream);
  for(let x=-8+j;x<=8-j;x++)box([x,2.67+1.09*j,0],[.11,.85,4.41],white)
 }
 for(let x of [-3,1]){
  cyl([x,5,0],[x,7.62,0],.93,0xff503c);
  cyl([x,7.46,0],[x,7.9,0],.98,0x304455)
 }
});
const nightShops=[0xff5285,0x00eeff,0xffb539,0xb659ff].map((c,i)=>batch(()=>{
 const h=10+6*i;
 box([0,h*.5-2,0],[9.54,h+4,6],0x202849);
 for(let y=4.8;y<h;y+=1.54){
  for(let x=-4;x<=4;x++)if((x+floor(y))%3!==0)
   box([x,y,-3],[.69,.78,.12],x%2?c:0x4574b1,x%2?14:0);
  for(let a of sides)box([a*4.78,y,0],[.07,.23,5.2],c,14)
 }
 box([0,h+.28,0],[7,.7,5],0x132340);
 box([0,h+.69,0],[7.2,.12,5.1],c,15);
 box([0,2,-3.13],[9.2,3.7,.22],0x244f76);
 for(let x=-4;x<=4;x++){
  box([x,1.74,-3.32],[.099,3.35,.21],0x102542);
  box([x,3.24,-3.42],[.83,.14,.14],c,15);
  for(let k=0;k<3;k++)box([x+.32,.7+.56*k,-3.29],[.36,.23,.09],k%2?0xfba861:0x51b5d4,14)
 }
 box([0,3.72,-3.71],[9.8,.41,1.47],0x101336);
 box([0,3.66,-4.47],[9.83,.15,.15],c,15);
 box([2.91,5.3,-4.14],[.4,2.39,2.05],0x181541);
 under(M(tr(2.91,5.3,-4.14),ry(P/2)),()=>{
  ring(O,.83,.065,c,15,22,5);
  for(let j of [-1,0,1])box([0,j*.31,0],[j?.49:.93,.115,.52],0xffedbb,15)
 })
}));
const cableTower=batch(()=>{
 for(let s of sides){
  cyl([0,-6,s*7.3],[0,10.5,s*7.3],.31,0x4b5a78,0,9,.17);
  box([0,9.7,s*7.3],[1.21,.64,1.36],0xdd4c35);
  ball([0,10.41,s*7.3],.19,0xffad35,15,6,4)
 }
 box([0,10,0],[.43,.42,15.23],0x435875);
 for(let z of [-3,3])box([0,9.8,z],[.56,.18,3.4],0xfff2ba,15)
});
const gondola=batch(()=>{
 cyl(O,[0,-1.21,0],.076,graf);
 box([0,-2,0],[2,1.7,1.75],0x194562);
 for(let y of [-1.19,-2.69])box([0,y,0],[2.2,.47,1.98],0xe64233);
 for(let s of sides)for(let a of sides)box([.94*s,-2,.86*a],[.13,1.47,.14],0xffce47);
 box([0,-.89,0],[2.08,.16,1.83],white)
});
const wireSpan=batch(()=>cyl([0,0,0],[0,0,1],.045,graf,0,5));
function district(j,i,pose,shadow){
 const k=(j%36+36)%36,x=j*10+5;
 const ground=onRoad(x);
 if(i===0){
  if(k%4>=2)draw(palmPier,M(pose,tr(0,0,-6.4)));
  if(k%18===11){
   const hub=M(ground,tr(0,0,-15),ry(-.58));
   draw(wheelStand,hub);draw(pierWheel,M(hub,tr(0,10,0),rz(.12*clock)))
  }
 }
 if(i===1||i===6){
  if(!shadow&&k%2===0)draw(rockyBluffs[+(i===6)],M(ground,tr(0,-1,k%4?15:-15),ry(k%4?P:0)));
  if(i===1&&k%12===11){
   const tower=M(ground,tr(0,0,10.4),ry(-.93));
   draw(millBase,tower);draw(millSails,M(tower,tr(0,6.4,2.86),rz(clock*.83)))
  }
  if(i===6&&k%6===5){
   draw(cableTower,ground);
   for(let s of sides){
    const z=(clock*3%38)-19;
    draw(wireSpan,M(ground,tr(s,10.24,-20),scale(1,1,40)));
    draw(gondola,M(ground,tr(s,10.24,z*s),rx(.056*sin(clock*2))))
   }
  }
 }
 if(i===2){
  if(k%3===0)draw(bridgeTruss,pose);
  if(!shadow&&k%12===10)draw(ferry,M(ground,tr(0,-elevation(x),k%24===10?-25:25),ry(.63)))
 }
 if(i===3||i===5){
  for(let s of sides){
   if(i===5&&s<0&&k%6>=2)continue;
   draw(nightShops[(k+(s>0?1:0))%4],M(ground,tr(0,0,s*10.1),ry(s<0?P:0)))
  }
 }
}
