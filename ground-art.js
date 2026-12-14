// Ground challenge silhouettes, local +X travel, Y up. Mesh-only native replacements.
// Palettes change the surfacing, not the traffic semantics/collision windows.
const groundRoutePalettes=[
 // Safety coat, light band, deck paint, deep, steel, accent, bracing, timber, wet edge, water, grit, leaves
 [0xdf492a,0xffe7bf,0xaf4a39,0x163149,0x769499,0x3ecec6,0x5d4a3f,0xc18450,0x517b7a,0x288792,0x8b857c,0xb98e5c],
 [0xe08b28,0xffe5b4,0x715034,0x233b40,0x788c79,0x67d6d0,0x474a3a,0xa26b3b,0x548c7e,0x269493,0x6f7f76,0xbbaa46],
 [0xf38025,0xffe0a0,0x283f59,0x16243a,0x97a8aa,0x58cddc,0x566376,0xb48256,0x527d91,0x376a94,0x777b83,0xae8356],
 [0xea5236,0xffdfaa,0x48426e,0x25213f,0x6087a8,0x58e0ed,0x654577,0x9b5a4d,0x3c79a1,0x256c9f,0x7a7381,0xae656b],
 [0xff712e,0xffedc9,0x385775,0x253953,0xa5bfd4,0x68dfea,0x607992,0xc88d6a,0x73a2b1,0x437d9f,0x92afbb,0xb99668]
].map(p=>Object.freeze({warn:p[0],tape:p[1],coat:p[2],dark:p[3],metal:p[4],trim:p[5],brace:p[6],wood:p[7],shore:p[8],water:p[9],stone:p[10],leaf:p[11]}));
function groundTint(c,t){
 const weight=t<0?0:255,f=abs(t),q=d=>Math.round(((c>>d)&255)*(1-f)+weight*f);
 return(q(16)<<16)|(q(8)<<8)|q(0)
}
function groundStagePiece(id){
 const ms=Array(5);
 return {roadKit:id,groundRouteMesh(stageIndex){
   const a=max(0,min(4,stageIndex|0));
   return ms[a]||(ms[a]=batch(()=>groundParts[id](groundRoutePalettes[a],a)));
 }}
}
function groundBolt(x,y,z,c,side=1){
 cyl([x,y,z],[x+side*.016,y,z],.025,c,1,6)
}
function groundMark(x,y,z,s,c,up=false){
 const b=up?-1:1;
 // Solid retroreflective chevron with cap, avoids miniature emissive rods.
 const v=[[-.62,.21],[-.62,-.025],[0,-.57],[.62,-.025],[.62,.21],[0,-.325]];
 const a=v.map(([u,k])=>[x,y+k*s*b,z+u*s]);
 if(up){face(a[5],a[2],a[1],a[0],c,9);face(a[4],a[3],a[2],a[5],c,9)}
 else{face(a[0],a[1],a[2],a[5],c,9);face(a[5],a[2],a[3],a[4],c,9)}
}
function groundWarnStrip(x,y,z,w,h,c,n=5){
 for(let j=0;j<n;j++){
  const z0=z+(j-(n-1)/2)*(w/n),r=w/n;
  face([x,y-h/2,z0-.48*r],[x,y-h/2,z0-.066*r],[x,y+h/2,z0+.48*r],[x,y+h/2,z0+.066*r],c,9);
 }
}
function groundFeet(z,p,x=0,w=.67){
 box([x,.053,z],[w,.106,.24],p.dark);
 for(let side of sides)box([x+side*(w*.35),.104,z],[.072,.025,.19],p.coat);
 for(let i=-1;i<=1;i++)box([x+.101*i,.105,z],[.032,.033,.22],p.brace)
}
function groundUprights(p,h=2.5){
 for(let s of sides){
  let z=s*4.13;
  groundFeet(z,p,0,.54);
  box([0,h*.5,z],[.24,h,.25],p.coat,1);
  for(let j=0;j<3;j++)box([0,.27+j*.31,z],[.264,.095,.263],j===2?p.warn:p.metal,1);
  box([-.127,h*.54,z],[.028,h*.42,.065],p.trim,9);
  box([0,h-.10,z],[.285,.19,.286],p.metal,1);
  groundBolt(-.153,h-.115,z,p.tape,-1)
 }
}
function groundFaceBand(p,style,z=0){
 if(style===0)groundWarnStrip(-.118,.835,z,1.95,.223,p.tape,6);
 else if(style===1)groundWarnStrip(-.227,1.14,z,1.94,.39,p.tape,7)
}
const groundParts={
 cone(p){
  for(let z of [-.56,.56])under(tr(0,0,z),()=>{
   box([0,.052,0],[.70,.104,.70],p.dark);
   box([0,.104,0],[.63,.036,.63],p.warn);
   // Rubber mold webbing and two real wraparound retroreflective bands.
   for(let k=0;k<4;k++) under(ry(k*P/2),()=>{
    box([.278,.101,.232],[.107,.035,.071],p.brace);
    box([.27,.098,0],[.088,.032,.18],p.coat)
   });
   const tiers=[[.135,.30],[.32,.244],[.42,.213],[.59,.171],[.7,.146],[.90,.104],[.96,.093]];
   for(let j=1;j<tiers.length;j++){
    const [a,u]=tiers[j-1],[b,v]=tiers[j];
    cyl([0,a,0],[0,b,0],u,j===2||j===4?p.tape:p.warn,j===2||j===4?9:0,15,v,j===tiers.length-1)
   }
   cyl([0,.947,0],[0,.956,0],.049,p.dark,0,10)
  })
 },
 crate(p,map){
  box([0,.09,0],[1.21,.18,1.36],p.brace);
  for(let s of sides)box([.01,.16,s*.5],[1.28,.224,.195],p.wood);
  for(let j=0;j<5;j++){
   let h=.264+.17*j;
   box([0,h,0],[1.20,.159,1.36],groundTint(p.wood,(j%3-1)*.133));
   if(map===1||map===0) for(let k=0;k<3;k++){
    const z=(k-1)*.31+.034*sin(5*j);
    box([-.603,h+.042*cos(k*5+j*2),z],[.014,.013,.17],groundTint(p.wood,-.29))
   }
  }
  for(let s of sides){
   box([0,.579,s*.666],[1.27,1.151,.116],p.wood);
   box([0,.16+(s>0?.87:.049),0],[1.284,.119,1.447],p.wood);
   under(M(tr(-.624,.617,0),rx(s*.72)),()=>box([0,0,0],[.061,.106,1.375],groundTint(p.wood,.22)));
   for(let h of [.189,1.022]){
    box([-.654,h,s*.657],[.068,.149,.141],p.brace,1);
    groundBolt(-.697,h,s*.656,p.metal,-1)
   }
  }
  box([-.668,.593,0],[.029,.389,.509],p.coat,1);
  face([-.684,.437,-.213],[-.684,.438,.214],[-.684,.763,0],null,p.warn);
  box([-.687,.613,0],[.017,.121,.039],p.tape,9);
  box([-.687,.517,0],[.017,.029,.039],p.tape,9);
  for(let x of [-.52,.51])box([x,1.167,0],[.125,.055,1.38],p.brace,1)
 },
 wall(p){
  for(let s of sides){
   groundFeet(s*.73,p);
   box([0,.524,s*.73],[.17,.934,.128],p.metal,1);
   box([0,1.059,s*.73],[.16,.094,.16],p.dark);
   ball([0,1.108,s*.73],[.089,.076,.089],p.warn,15,10,7)
  }
  for(let j=0;j<2;j++){
   let y=j?.835:.356;
   box([0,y,0],[.215,.339,2.061],j?p.warn:p.coat);
   box([-.114,y+.149,0],[.029,.032,2.011],p.metal,1);
   if(!j)groundWarnStrip(-.131,y,0,1.95,.245,p.tape,6);
   for(let s of sides){
    groundBolt(-.117,y,s*.942,p.metal,-1);
    box([.003,y,s*1.027],[.242,.34,.055],p.brace,1)
   }
  }
  groundFaceBand(p,0)
 },
 jump(p){
  for(let s of sides){
   groundFeet(s*1.112,p,0,.43);
   box([0,.19,s*1.119],[.31,.231,.143],p.coat);
   box([-.165,.196,s*1.12],[.021,.087,.065],p.tape,9)
  }
  box([0,.289,0],[.231,.23,2.69],p.warn);
  box([.005,.4,0],[.251,.032,2.655],p.tape,9);
  for(let k=-3;k<=3;k++)box([-.121,.272,.399*k],[.024,.16,.155],p.dark);
  for(let z of [-.78,0,.78])groundMark(-.148,.475,z,.251,p.trim,true);
 },
 duck(p){
  groundUprights(p,2.56);
  box([0,2.04,0],[.31,.74,8.25],p.coat,1);
  box([-.156,1.69,0],[.042,.053,8.264],p.trim,9);
  box([-.157,2.39,0],[.05,.068,8.264],p.trim,9);
  for(let z of [-2.7,0,2.7]){
   box([-.162,2.039,z],[.029,.561,1.422],p.dark);
   groundMark(-.182,2.211,z,.594,p.trim);
   groundMark(-.182,2.001,z,.40,p.tape);
   for(let s of sides)groundBolt(-.184,2.233,z+s*.61,p.metal,-1)
  }
 },
 log(p,map){
  const a=.244,R=.238;
  // Bark ribs and growth rings are geometry so rolled ends still read in the shadow pass.
  grid(22,7,(u,v)=>{
   const q=u*T,z=(v-.5)*2.646;
   const r=R*(.97+.034*sin(11*q+.71*sin(z*4))+.023*sin(z*14+q*5));
   vertex([r*cos(q),a+r*sin(q),z],[cos(q),sin(q),0],groundTint(p.wood,-.3+.16*cos(11*q+z)),0)
  });
  for(let s of sides){
   let z=s*1.323;
   cyl([0,a,z],[0,a,z+s*.023],R,groundTint(p.wood,.29),0,20);
   for(let j=1;j<5;j++)ring([.013*cos(j*2),a+.01*sin(j*6),z+s*.025],j*.043,.011,groundTint(p.wood,-.28),0,19,4,1);
  }
  for(let z of [-1.07,1.07]){
   cyl([0,a,z-.058],[0,a,z+.058],.246,p.warn,0,17,.246,false);
   box([-.244,a,z],[.044,.081,.13],p.metal,1);
  }
  cyl([-.14,.38,.24],[-.193,.525,.17],.065,p.wood,0,8,.041);
  cyl([.146,.363,-.64],[.179,.46,-.721],.068,p.brace,0,8,.043);
  for(let z of [-.43,.43])box([-.219,.13,z],[.14,.08,.19],p.dark)
 },
 tire(p){
  ring(O,.592,.207,p.dark,0,30,9,1.46);
  for(let s of sides){
   ring([0,0,.252*s],.596,.055,p.brace,0,30,6);
   ring([0,0,.282*s],.535,.018,p.metal,1,28,5);
   for(let j=0;j<4;j++)ring([0,0,.293*s],.616,.035,p.warn,9,7,5,1,.36+j*P/2,.78+j*P/2);
  }
  for(let j=0;j<18;j++)under(rz(T*j/18),()=>{
   for(let t of sides)under(M(tr(t*.015,.785,t*.105),ry(.26*t)),()=>box(O,[.10,.059,.135],groundTint(p.dark,.16)));
   box([0,.787,0],[.122,.047,.079],j%6===0?p.warn:p.brace)
  });
  for(let j=0;j<4;j++)under(rz(T*j/4),()=>{
   box([0,.24,0],[.092,.506,.185],p.metal,1);
   cyl([0,.23,-.093],[0,.23,.093],.044,p.dark,0,7)
  });
  cyl([0,0,-.159],[0,0,.159],.119,p.wood,1,9)
 },
 tall(p){
  for(let z of [-.947,.947]){
   groundFeet(z,p,0,.655);
   box([0,.9,z],[.46,1.714,.151],p.metal,1);
   box([-.239,1.4,z],[.041,.72,.094],p.warn,9)
  }
  for(let j=0;j<3;j++){
   const y=.31+.61*j;
   box([0,y,0],[.686,.565,2.081],j===2?p.coat:groundTint(p.coat,-.09));
   box([-.351,y,0],[.032,.363,1.578],p.brace,1);
   for(let s of sides){
    box([-.377,y,s*.823],[.042,.426,.086],p.warn,9);
    groundBolt(-.369,y+.129,s*.697,p.metal,-1);
    groundBolt(-.369,y-.13,s*.697,p.metal,-1)
   }
   groundMark(-.389,y-.033,0,.547,p.tape,true);
  }
  box([0,1.795,0],[.702,.061,2.105],p.warn,9)
 },
 rail(p){
  for(let j=-2;j<=2;j++){
   const z=.39*j;
   box([0,.074,z],[.353,.148,.349],p.dark);
   cyl([0,.158,z],[0,1.225,z],.164,j%2?p.coat:p.warn,1,12,.147);
   for(let y of [.457,.788,1.187])
    cyl([0,y,z],[0,y+.044,z],.174,y===1.187?p.tape:p.metal,1,12,.172,false);
   ball([0,1.245,z],[.150,.094,.15],p.metal,1,12,7)
  }
  box([-.155,.675,0],[.137,.192,1.836],p.dark);
  groundMark(-.229,.731,-.525,.32,p.tape,true);
  groundMark(-.229,.731,+.525,.32,p.tape,true);
 },
 flag(p){
  groundUprights(p,3.1);
  cyl([0,2.76,-4.19],[0,2.76,4.19],.087,p.metal,1,12);
  for(let i=0;i<7;i++){
   const z=(i-3)*1.18,g=.026*sin(i*31.5);
   // Wind folds across the cloth, but clearance stays at the sewn tab.
   const cloth=(u,v)=>[
    -.056-v*(.044+.025*sin(u*T+g*12))+(v+.22)*.022*sin(u*1.19*T+g*22),
    2.676-v*(.953-.083*u-.027*sin(u*T)),
    z+(u-.5)*(1.084-.063*v)
   ];
   surf(10,4,(u,v)=>cloth(1-u,v),(u,v)=>groundTint(p.coat,.117*sin(u*T+g*19)),0);
   for(let k=0;k<10;k++){
    const project=(u,v)=>{let c=cloth(u,v);c[0]-=.011;return c};
    face(project(k*.1,.897),project((k+1)*.1,.897),project((k+1)*.1,.957),project(k*.1,.957),p.trim,9)
   }
   groundMark(-.153,2.27,z,.53,p.tape);
   for(let s of sides)cyl([0,2.681,z+.36*s],[0,2.764,z+.36*s],.035,p.brace,1,6)
  }
 },
 pipe(p){
  groundUprights(p,3.10);
  cyl([0,2.02,-4.26],[0,2.02,4.26],.316,p.coat,1,18);
  for(let i=-3;i<=3;i++){
   const z=i*1.213;
   cyl([0,2.02,z-.071],[0,2.02,z+.071],.339,p.metal,1,14,.339,false);
   cyl([0,2.02,z-.021],[0,2.02,z+.021],.344,p.trim,9,14,.344,false);
   for(let a of [.57,2.03,3.59,5.10]){
    const x=.31*cos(a),y=2.02+.31*sin(a);
    cyl([x,y,z-.086],[1.105*x,2.02+1.105*(y-2.02),z-.075],.036,p.brace,1,6)
   }
  }
  for(let z of [-2.7,0,2.7]){
   box([-.315,2.02,z],[.109,.39,.934],p.dark,1);
   groundMark(-.377,2.074,z,.482,p.tape)
  }
 },
 pool(p,map){
  const edge=(r,a)=>r*(.945+.054*sin(5*a+.4)+.044*sin(8*a+1.9));
  for(let j=0;j<4;j++)grid(34,1,(u,t)=>{
   let a=u*T,w=[1.25,1.18,1.105,.71][j],r=edge(t*w,a);
   let h=[.014,.022,.034,.039][j];
   const c=[p.dark,p.shore,p.water,groundTint(p.water,.18)][j];
   vertex([.81*r*cos(a)+.041*sin(2*a)*t,h,r*sin(a)],Y,c,j<2?0:2,0,0)
  });
  for(let i=0;i<12;i++){
   const z=.76*sin((i+1)*3.1),x=.43*cos(i*8.91),l=.08+.1*(.5+.5*cos(i*13));
   face([x-l,.047,z],[x-l*.31,.049,z+.025],[x+l,.050,z+.043],[x+l*.43,.048,z+.011],i%3?groundTint(p.shore,.27):p.trim,i%4===0?9:2)
  }
 },
 gap(p){
  let stripe=[];
  for(let j=0;j<=14;j++){
   const z=(j-7)*.188,x=.19*sin(j*2.27)+.058*cos(j*6.4),l=.342+.079*sin(j*5.33);
   stripe.push([z,x-l,x+l])
  }
  for(let j=0;j+1<stripe.length;j++){
   let [z,l,r]=stripe[j],[w,o,p0]=stripe[j+1];
   face([l,.025,z],[o,.023,w],[p0,.024,w],[r,.026,z],0x10121e,0);
   face([l,.028,z],[o,.026,w],[o+.132,.027,w],[l+.132,.026,z],groundTint(p.dark,.29));
   face([r-.131,.03,z],[p0-.12,.031,w],[p0,.029,w],[r,.03,z],groundTint(p.dark,.21));
   if(j%3!==1){
    face([l-.065,.033,z],[o-.065,.033,w],[o+.014,.034,w],[l+.014,.034,z],p.warn,9);
    face([r-.012,.033,z],[p0-.012,.033,w],[p0+.069,.034,w],[r+.069,.034,z],p.warn,9)
   }
  }
 },
 stone(p){
  for(let i=0;i<19;i++){
   const x=.59*sin(i*5.23+.39),z=.96*cos(i*2.61+.57),s=.06+.082*(.5+.5*cos(i*13.4));
   rock([x,.048,z],[s,.056+s*.38,s*.69],groundTint(p.stone,.12*cos(i*8)),6,4,.21);
   if(i%2===0)box([x+.065,.02,z-.093],[s*.39,.04,s*.36],groundTint(p.stone,-.18))
  }
 },
 leaves(p,map){
  for(let j=0;j<26;j++){
   let x=.63*sin(j*13.21),z=.97*cos(j*2.3),a=.136+.056*sin(j*5.77),w=a*.54;
   const c=groundTint(p.leaf,.22*sin(j*11+1));
   under(M(tr(x,.027,z),ry(j*2.399)),()=>{
    const A=[-a,-.005,0],B=[-.09*a,.003,w],C=[a,.011,0],D=[-.1*a,.012,-w],E=[0,.027,0];
    face(A,B,E,null,c);face(B,C,E,null,groundTint(c,.18));face(C,D,E,null,c);face(D,A,E,null,groundTint(c,-.16));
    face(A,[0,.03,-.005],C,[0,.03,.012],p.brace)
   })
  }
 },
 bump(p){
  for(let j=-4;j<=4;j++){
   const z=j*.28,c=j%2?p.warn:p.dark;
   const h=[[-.415,.013],[-.294,.08],[-.143,.126],[.14,.126],[.29,.084],[.419,.014]];
   for(let i=1;i<h.length;i++){
    const [a,u]=h[i-1],[b,v]=h[i];
    face([a,u,z-.135],[a,u,z+.135],[b,v,z+.135],[b,v,z-.135],groundTint(c,i%2?.05:0));
   }
   for(let s of sides){
    box([s*.283,.086,z],[.06,.023,.127],p.tape,9);
    cyl([s*.11,.121,z],[s*.11,.126,z],.021,p.metal,1,6)
   }
  }
  for(let s of sides)box([s*.452,.024,0],[.063,.032,2.508],p.tape,9)
 },
 closure(p){
  for(let s of sides){
   let z=s*1.142;
   groundFeet(z,p,0,.42);
   box([0,1,z],[.41,1.91,.176],p.brace,1);
   box([0,1.911,z],[.189,.196,.205],p.dark);
   ball([0,2.034,z],[.097,.093,.107],p.warn,15,10,8)
  }
  box([0,1.04,0],[.31,1.56,2.30],p.warn);
  box([-.16,1.04,0],[.033,1.36,2.208],p.coat,1);
  for(let z of [-.81,.81]){
   box([-.181,1.04,z],[.031,1.199,.533],p.warn,9);
   groundWarnStrip(-.199,1.04,z,.51,.93,p.tape,3)
  }
  for(let s of sides)under(M(tr(-.217,1.07,0),rx(s*.68)),()=>box(O,[.065,.123,2.38],p.tape,9));
 }
};

