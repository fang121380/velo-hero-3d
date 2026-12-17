const starMesh=batch(()=>{
 cyl([0,0,-.07],[0,0,.07],.319,0xb77929,2,32);
 for(const sign of sides)for(let i=0;i<10;i++){
  const a=i*P/5;
  under(M(tr(.335*sin(a),.335*cos(a),sign*.081),rz(-a)),()=>box(O,[.042,.025,.016],i%2?0xffd38b:0xbb7928,2));
 }

 for(const z of [-.085,0,.085])ring([0,0,z],.36,.035,z===0?0xc47b0d:0xffc12e,15,32,6);
 for(let j=0;j<10;j++){
  const pt=i=>[sin(i*P/5)*(i%2?.15:.32),cos(i*P/5)*(i%2?.15:.32),0];
  for(let s of sides)face([0,0,.16*s],pt(j),pt(j+1),null,j%2?0xffad12:0xffeb58,15);
  const a=pt(j),b=pt(j+1);face([a[0],a[1],-.04],[b[0],b[1],-.04],[b[0],b[1],.04],[a[0],a[1],.04],0xc57b10,1)
 }
});
const bumpMesh=groundStagePiece('bump');
// Side-parted bob with a continuous curved fringe and a blunt hem.
const bobSkin=0xffd7c6;
const bobHead=batch(()=>{
 const hair=0x382922;
 ball([.026,.943,0],[.498,.54,.553],bobSkin,0,56,40);
 const skinX=(y,z)=>.026+.498*Math.sqrt(max(.001,1-((y-.943)/.54)**2-(z/.553)**2));
 function line(fn,r,c,n=14){
  for(let i=0;i<n;i++)cyl(fn(i/n),fn((i+1)/n),r(i/n),c,0,8,r((i+1)/n))
 }
 for(let s of sides){
  ball([.01,.861,s*.525],[.099,.123,.087],bobSkin);
  ball([.082,.864,s*.535],[.038,.075,.042],0xf1ae9c);
  const z=.205*s;
  under(M(tr(skinX(.84,z)-.018,.84,z),ry(-s*.32),rz(-.16)),()=>{
   ball([0,0,0],[.061,.103,.129],0xfffaf8,0,28,18);
   ball([.038,.003,-s*.005],[.044,.096,.091],0x241a1b,0,28,20);
   ball([.066,.009,-s*.005],[.022,.071,.07],0x110f17);
   ball([.087,.045,.025],.019,white,15);
   ball([.086,-.026,-.03],.007,white,15);
   line(t=>[.028,.099*sin(t*P)+.01*t,s*(t-.5)*.241],t=>.006+.009*t,0x281922);
   for(let j=0;j<2;j++)cyl([.026,.044+j*.022,s*(.112-.016*j)],[.031,.074+.023*j,s*(.144-.019*j)],.009,hair,0,7,.001)
  });
  line(t=>{let y=1.013+.034*sin(t*P)-t*.013,z=s*(.115+.244*t);return [skinX(y,z)+.003,y,z]},t=>.004+.019*sin(P*(.18+.82*t)),hair);
  under(M(tr(skinX(.725,.293)-.009,.725,s*.293),ry(-s*.55),rz(-.39)),()=>ball(O,[.016,.036,.074],0xffb7ae));
 }
 ball([.465,.713,0],[.028,.025,.041],0xffc8b2);
 line(t=>{let z=.223*(t-.5),y=.605+.026*(2*t-1)**2;return [skinX(y,z)+.004,y,z]},t=>.002+.007*sin(t*P),0xa14b4a,20);
 const part=-.29;
 function cut(a){
  let u=Math.sqrt((a-part)**2+.004),side=a>part?1:-1;
  return 1.325-.24*u-.115*u*u-.62*smoothUnit((u-(side>0?.71:1.2))/.61)
 }
 // Keep the long front locks, feather the back into a short, rounded nape.
 function hairPoint(u,v){
  const a=(u-.5)*T,back=smoothUnit((-.02-cos(a))/.68);
  const tips=.414+.026*sin(3*a)+back*(.33+.032*cos(13*a)+.017*sin(21*a));
  const y=mix(max(tips,cut(a)),1.617,v);
  const h=(y-.975)/.642,lower=min(0,h);
  const arc=Math.sqrt(max(0,1-max(0,h)**2));
  const wave=.012*cos(8*a+.9*y)+.009*sin(17*a-2*y)-.034*exp(-((a-part)**2)/.021);
  const r=arc*(1+wave*arc-.82*back*lower*lower);
  return [-.043+.608*r*cos(a),y,.626*r*sin(a)]
 }
 surf(144,44,(u,v)=>hairPoint(1-u,sin(v*1.57)),(u,v)=>cos(u*T*17+v*2)>.77?0x402e25:hair);
 grid(144,7,(u,v)=>{
  const a=(u-.5)*T,[x,y,z]=hairPoint(u,0),t=v*P/2,d=.17*(1-cos(t));
  vertex([x-d*cos(a),y-.032*sin(t),z-d*sin(a)],unit([cos(a)*cos(t),-sin(t),sin(a)*cos(t)]),hair)
 });
});
const bobFoot=batch(()=>{
 cyl([0,.095,0],[0,-.365,0],.115,bobSkin,0,20,.094);
 ball([.046,-.381,0],[.184,.094,.137],bobSkin);
 for(let i=-2;i<=2;i++)ball([.196-.009*abs(i),-.407,i*.052],[.064,.056,.035],bobSkin,0,12,9)
});
function drawPursuer(){
 if(!chase||usesFlightPose()||activeRide?.kind==='spring'||roofFall)return;
 const step=runPhase,windup=pulse(elapsed,.08,.49,.82),leap=pulse(elapsed,.49,.93,1.38);
 const land=pulse(elapsed,1.13,1.38,1.72),lost=1-chase;
 const gap=1.85+.26*windup-.58*leap+3.8*lost*lost;
 if(activeRide?.kind==='sky'&&travel-gap<activeRide.x+roofLanding)return;
 const run=M(onRoad(travel-gap,activeRide?lane:lane*.58+.92+.08*sin(step)),tr(0,rideLift(travel-gap),0));
 const lift=.056*abs(sin(step))+.26*leap-.079*(windup+land);
 const root=M(run,scale(.83,.83,.83),tr(.07,.1+lift,0));
 const tilt=.15*windup-.33*leap-.18*land+.14*lost;
 draw(bobHead,M(root,tr(0,.46,0),rz(tilt),tr(0,-.46,0),ry(-.31*(1-smoothUnit(elapsed/1.55))+.065*sin(step*.5)),rx(.08*cos(step))));
 for(let s of sides){
  const stride=mix(.65*sin(step)*s-.16,-.67+.47*s,leap);
  draw(bobFoot,M(root,tr(-.07,.375,.185*s),rz(stride),scale(1,1-.21*(windup+land),1)))
 }
}
const beacon=batch(()=>{
 cyl([0,-3,0],[0,.3,0],4,0x708da0,0,10,2.8);
 for(let j=0;j<5;j++)cyl([0,.3+j*2,0],[0,2.3+j*2,0],2-.18*j,j%2?0xf24736:0xfff3d7,0,20,1.82-.18*j);
 cyl([0,10,0],[0,10.34,0],1.85,0x193853);
 cyl([0,10.3,0],[0,12,0],1,0xffdd77,15);
 for(let j=0;j<12;j++){
  let x=1.6*cos(j*T/12),z=1.6*sin(j*T/12);
  cyl([x,10.3,z],[x,11,z],.048,0x163353);
  cyl([x*.64,10.3,z*.64],[x*.64,12,z*.64],.065,0x163353)
 }
 cyl([0,12,0],[0,13.45,0],1.66,0xdd4032,0,16,.05);
 ball([0,13.5,0],.16,0xffc53d)
});
const cottages=[0xff8655,0x3297b6,0x875043,0x135185].map((c,i)=>batch(()=>{
 let h=i%2?6:4;
 box([0,-.23,0],[9,.46,8],0xb99571);
 for(let x of [-4.22,0,4.22])for(let z of [-3.68,0,3.68]){
  cyl([x,-5,z],[x,.22,z],.26,0x60483c);
  cyl([x,.08,z],[x,.16,z],.23,0xf7dfb8)
 }
 box([0,h/2,0],[7,h,5],i===2?0xb0734c:0xffe8bb);
 // Gable ends face the approaching rider.
 for(let side of sides){
  const x=3.5*side;
  for(let winding of sides)face([x,h,-2.5*winding],[x,h,2.5*winding],[x,h+1.38,0],null,0xffdeb0,0);
  box([x,h-.08,0],[.2,.18,5.3],white);
  cyl([x,h+.42,0],[x+side*.14,h+.42,0],.39,white);
  cyl([x,h+.42,0],[x+side*.16,h+.42,0],.29,0x255878);
  for(let z of [-1.32,1.32]){
   box([x,h/2,z*1.84],[.22,h,.19],white);
   for(let y=1.54;y<h-.4;y+=2.28){
    box([x,y,z],[.19,1.66,1.46],white);
    box([x+side*.11,y,z],[.08,1.43,1.23],i>1?0xffc568:0x295072,i>1?15:17);
    box([x+side*.15,y,z],[.07,1.43,.075],white);
    box([x+side*.15,y+.19,z],[.07,.075,1.28],white);
    for(let a of sides)box([x,y,z+a*.89],[.17,1.52,.38],c);
    box([x+side*.22,y-.84,z],[.52,.31,1.65],0x96513c);
    for(let j=-2;j<=2;j++){
     ball([x+side*.26,y-.63,z+j*.31],[.24,.15,.24],0x52984d,10,10,6);
     ball([x+side*.38,y-.48,z+j*.31],.112,j%2?0xff4268:0xffcc48,0,9,6)
    }
   }
  }
 }
 for(let s of sides){
  under(M(tr(0,h+.67,s*1.41),rx(s*.46)),()=>box(O,[7.7,.28,3.35],i===3?white:c));
  for(let y=1.6;y<h;y+=2.3)for(let x of [-2.3,0,2.3]){
   box([x,y,2.53*s],[1.32,1.7,.15],c);
   box([x,y,2.64*s],[1.07,1.46,.09],i>=2?0xffc459:0x325779,i>=2?15:17);
   box([x,y,2.7*s],[.074,1.5,.09],white);
   box([x,y-.83,2.7*s],[1.54,.13,.43],white)
  }
  for(let j=-6;j<=6;j++)under(M(tr(j*.52,2.74,s*3),rx(s*.31)),()=>box(O,[.52,.13,1.16],j%2?white:c))
 }
 box([2,h+1,0],[.7,2.7,.69],0x994539);
 box([2,h+2.34,0],[.91,.26,.91],0xffe4c5);
 for(let j=-4;j<=4;j++)box([j,.45,3.84],[.12,.9,.12],white);
 box([0,.88,3.84],[8.3,.12,.14],white)
}));
const peaks=[false,true].map(snow=>batch(()=>{
 for(let j=-1;j<=1;j++){
  let h=j===0?32:19;
  cyl([j*15,-5,0],[j*15,h,0],17,snow?0x7797bc:0x387c76,0,7,.2);
  cyl([j*15,h-(h+5)*.42,0],[j*15,h+.5,0],7.5,snow?0xf4faff:0x8ecb92,0,7,.16)
 }
}));
const gantry=batch(()=>{
 for(let s of sides)box([2*s,8,0],[.65,16,.7],0xee703b);
 box([0,16,4],[7,1,22],0xff922a);box([0,15,-5],[4,2.5,4],0x2476aa);
 cyl([0,16,14],[0,8,14],.075,white);
 box([0,7,14],[6,2,2.4],0x24acbd);
 for(let k=-3;k<=3;k++)box([k,16.5,13],[.42,.22,.45],0xffdd61,15)
});
const roadTrim=[0x27d3c0,0xf5c055,0xf66541,0x3bdcff,0x69a2ff].map(c=>batch(()=>{
 for(let s of sides){
  box([0,.026,s*3.94],[10,.025,.17],c,15);
  for(let j=-2;j<=2;j++)box([j*2,.036,s*3.74],[.72,.034,.087],white);
  cyl([0,0,s*4.35],[0,.82,s*4.35],.062,0x263f5a);
  box([0,.73,s*4.35],[.19,.21,.16],c,15);
  box([0,.47,s*4.35],[.16,.11,.15],white,15);
  box([0,.22,s*4.35],[.16,.26,.15],0x172b45)
 }
}));
const sailboat=batch(()=>{
 for(let [y,w,c] of [[-.46,5,0x184573],[-.19,5.6,white],[0,5.75,0xff6547]])
  box([0,y,0],[w,.25,1.87],c);
 for(let s of sides){
  const x=s>0?0:-.2,base=[x,.34,0],top=[x,s>0?6:4.8,0],tip=[x+3*s,.34,0];
  const color=s>0?0xfff9dd:0xf46236;
  face(base,top,tip,null,color);
  face(base,tip,top,null,color)
 }
 cyl([0,0,0],[0,6.5,0],.068,0x714733);
 box([.56,6.24,0],[1.14,.49,.06],0xff4139);
 for(let j=-2;j<=2;j++)box([j,-.19,.94],[.32,.2,.06],0x224663)
});
const trailBanks=[false,true].map(snow=>batch(()=>{
 for(let s of sides){
  const z=s*5.58;
  box([0,-.48,s*8.6],[10.1,1,7.9],snow?0xcceaff:0x629348);
  for(let j=-4;j<=4;j++){
   let x=j+.23*sin(j*7+s),r=.36+.32*cos(j*2+s)**2;
   ball([x,.1,z+s*.53*sin(j)],[r,.84*r,r],snow?0x849bbc:j%3?0x377446:0x7d8069,0,13,8);
   if(snow)ball([x,.41*r+.15,z+s*.53*sin(j)],[r,.53*r,r],0xf4fcff,0,13,8);
   else for(let n=-1;n<=1;n++)ball([x+n*.19,.87*r+.1,z+s*(.53*sin(j)-.14)],.102,n?0xffcc3e:0xff7585,0,5,3)
  }
 }
}));
const bridgeLights=batch(()=>{
 for(let s of sides){
  let z=4.63*s;
  for(let y of [1,1.23])box([0,y,z],[10,.065,.09],0xffb457);
  for(let j=-4;j<=4;j+=2)box([j,.96,z],[.08,.62,.09],0x354665);
  cyl([0,.6,z],[0,4.36,z],.083,0x293954);
  cyl([0,4.36,z],[0,4.87,z-s*1.18],.083,0x293954);
  box([0,4.81,z-s*1.18],[.32,.14,.83],0xffec99,15)
 }
});
// Trim, banks and bridge rails are authored as two equal halves, -Z first.
// Use just the backdrop half when orbiting the rider on the title screen.
// Both sides of the route still render during play.
const farSide=mesh=>({...mesh,count:mesh.count/2});
const previewTrim=roadTrim.map(farSide),previewBanks=trailBanks.map(farSide),previewLights=farSide(bridgeLights);
function roadside(j,i,pose,shadow){
 const preview=state==='home';
 draw((preview?previewTrim:roadTrim)[stage],pose);
 let k=(j%24+24)%24;
 if(!shadow&&(i===0||i===2)&&k%6===2)
  draw(sailboat,M(onRoad(j*10+5),tr(0,.05*sin(clock*2+j)-elevation(j*10+5),i===0?-15:(k%12===2?15:-15)),ry(.83),rz(.035*sin(clock*2))));
 if(i===0){
  if(k===5)draw(beacon,M(pose,tr(0,0,10)));
  if(k%4<2)draw(cottages[k%2],M(pose,tr(0,0,-10)))
 }
 if(i===1||i===6){
  if(!shadow)draw((preview?previewBanks:trailBanks)[+(i===6)],pose);
  if(!shadow&&k%6===3)draw(peaks[+(i===6)],M(pose,tr(0,0,k%12===3?36:-36)));
  if(k%7===2)draw(cottages[i===6?3:2],M(pose,tr(0,0,-11)))
 }
 if(i===2)draw(preview?previewLights:bridgeLights,pose);
 if(i===5&&k%6===3)draw(gantry,M(pose,tr(0,0,-18)))
}
