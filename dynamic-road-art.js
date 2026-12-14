// Five-map roadside hardware. Mesh replacement only: all poses, bounds,
// warnings, spawning and score/collision paths stay in their native owners.
const localRoadHardware=[
 {shell:0x178993,shade:0x214e5a,dim:0x1b333b,metal:0xacc1ba,accent:0xff9a43,edge:0xffdeb2,alert:0xff9328},
 {shell:0x3d6d50,shade:0x344842,dim:0x2c3731,metal:0x929f89,accent:0xe7a84c,edge:0xe8d4a9,alert:0xffa531},
 {shell:0xa9432c,shade:0x454e60,dim:0x293443,metal:0xabc1c9,accent:0xffa33b,edge:0xffe1ab,alert:0xff941f},
 {shell:0x4d577b,shade:0x293750,dim:0x1e263e,metal:0xafb9cb,accent:0xf3879e,edge:0xffd6ae,alert:0xff893d},
 {shell:0x3c697c,shade:0x304758,dim:0x20313a,metal:0xb1c6ce,accent:0xff8131,edge:0xffe6bb,alert:0xff8c22}
];
const locationHardware=new Map();
function hardBolt(x,y,z,c,sz=.027){
 cyl([x-.012,y,z],[x+.012,y,z],sz,c,1,6)
}
function hardStripe(x,y,z,span,rows,tint,step=.36,rev=-1){
 for(let j=0;j<rows;j++){
  const q=z+(j-(rows-1)*.5)*step;
  face([x,y-.5*span,q-.105],[x,y-.5*span,q+.019],[x,y+.5*span,q+.143*rev+.105],[x,y+.5*span,q+.143*rev-.019],tint,0)
 }
}
const hardwareBuilders={
 piston(t){
  for(let i=-1;i<=1;i++){
   const z=i*.68;
   cyl([0,-.1,z],[0,.2,z],.313,t.dim,2,14);
   cyl([0,.2,z],[0,1.48,z],.264,t.metal,1,18);
   for(const h of [.31,.75,1.19]){
    cyl([0,h,z],[0,h+.09,z],.321,t.shell,2,18);
    cyl([0,h+.025,z],[0,h+.064,z],.323,t.accent,0,18)
   }
   cyl([0,1.46,z],[0,1.54,z],.31,t.shade,2,18,.248);
   cyl([0,1.535,z],[0,1.549,z],.149,t.alert,15,16);
   for(let k=0;k<3;k++)under(M(tr(0,0,z),ry(k*T/3)),()=>cyl([.193,1.539,0],[.193,1.55,0],.024,t.dim,1,7))
  }
 },
 blade(t){
  box(O,[.21,.324,2.20],t.shell,2);
  for(let s of sides){
   box([0,.018,s*1.053],[.224,.299,.14],t.shade,2);
   box([-.116,.028,s*1.013],[.017,.103,.071],t.alert,15);
   for(let z of [.12,.53,.84])hardBolt(-.112,-.099,s*z,t.metal)
  }
  box([-.107,.011,0],[.025,.115,1.72],t.dim);
  hardStripe(-.122,.012,0,.103,5,t.edge,.325,1);
  box([0,.164,0],[.11,.012,2.11],t.metal,1);
  box([0,-.168,0],[.174,.023,1.84],t.dim,0)
 },
 drum(t){
  cyl([0,0,-.994],[0,0,.994],.365,t.shell,1,20);
  for(let s of sides){
   cyl([0,0,s*.958],[0,0,s*1.0],.366,t.shade,2,20);
   cyl([0,0,s*.995],[0,0,s*1.0],.255,t.metal,1,20);
   cyl([-.121,.087,s*.996],[-.121,.087,s*1.0],.078,t.dim,1,12)
  }
  for(let z of [-.93,-.60,.6,.93]){
   cyl([0,0,z-.028],[0,0,z+.028],.389,t.metal,1,20);
   cyl([0,0,z-.014],[0,0,z+.014],.391,t.accent,0,20)
  }
  for(let j=0;j<6;j++)under(rz(P*j/3),()=>{
   box([0,.366,0],[.12,.027,.60],t.shade,2);
   box([0,.379,0],[.091,.009,.42],t.edge,0);
   box([0,.38,-.16],[.053,.008,.052],t.accent,15)
  })
 },
 buoy(t){
  cyl([0,-.32,0],[0,-.17,0],.59,t.dim,2,24,.63);
  cyl([0,-.17,0],[0,.24,0],.61,0xbd4f27,2,24,.60);
  cyl([0,.24,0],[0,.32,0],.60,t.accent,2,24,.50);
  for(const y of [-.24,.15])cyl([0,y,0],[0,y+.105,0],.638,t.edge,1,24,.637);
  for(const s of sides){
   box([0,-.025,s*.73],[.32,.24,.46],t.dim,2);
   box([0,.031,s*.889],[.19,.092,.043],t.accent,15)
  }
  cyl([0,.315,0],[0,.352,0],.19,t.shade,2,16);
  box([0,.353,0],[.18,.052,.10],t.metal,1);
  for(let k=0;k<4;k++)under(ry(k*P/2),()=>cyl([.33,.316,0],[.33,.337,0],.044,t.metal,1,7))
 },
 hopper(t){
  box([0,.40,0],[1.19,.77,1.86],t.shell,2);
  box([0,.066,0],[1.24,.132,1.91],t.dim,2);
  box([0,.796,0],[1.21,.105,1.90],t.shade,2);
  for(const s of sides){
   for(const x of sides){
    box([x*.553,.42,s*.862],[.126,.79,.147],t.metal,1);
    box([x*.59,.122,s*.866],[.064,.18,.124],t.accent,0)
   }
   for(let j=-2;j<=2;j++)box([j*.204,.457,s*.932],[.078,.481,.051],t.shade,2);
   box([0,.79,s*.928],[.94,.064,.066],t.accent,0);
   box([0,.26,s*.931],[.82,.072,.039],t.edge,15);
  }
  box([-.609,.451,0],[.025,.302,.96],t.dim,2);
  hardStripe(-.625,.451,0,.16,4,t.edge,.213,1)
 },
 shutter(t){
  for(let j=0;j<5;j++){
   const y=.15+j*.3,c=j===0?0xc94a29:t.shell;
   box([0,y,0],[.24,.282,2.16],c,2);
   box([-.123,y+.093,0],[.026,.057,2.05],j===0?t.alert:t.metal,j===0?15:1);
   box([-.123,y-.044,0],[.019,.033,2.01],t.shade,2)
  }
  for(let s of sides){
   box([0,.756,s*1.031],[.278,1.462,.103],t.shade,2);
   for(let j=0;j<4;j++)hardBolt(-.131,.25+j*.346,s*.947,t.metal)
  }
  box([-.122,.145,0],[.018,.119,1.98],t.dim,2);
  hardStripe(-.134,.145,0,.11,5,t.edge,.37,1)
 },
 sweep(t){
  for(const s of sides){
   box([0,.075,s*.72],[.70,.14,.26],t.dim,2);
   box([0,.55,s*.72],[.14,1,.133],t.shade,2);
   box([0,1.10,s*.72],[.112,.15,.155],t.alert,15);
   for(const x of sides)box([x*.267,.045,s*.72],[.10,.065,.24],t.metal,1)
  }
  for(const h of [.36,.84]){
   box([0,h,0],[.171,.341,2.04],t.shell,2);
   box([-.083,h,0],[.025,.234,1.959],t.dim);
   hardStripe(-.098,h,0,.196,5,t.edge,.37,1);
   for(const z of [-.91,.91])hardBolt(-.099,h,z,t.metal)
  }
 },
 warning(t){
  for(const s of sides){
   box([0,.020,s*1.02],[3.82,.035,.083],t.dim,2);
   box([0,.032,s*1.02],[3.76,.016,.043],t.alert,15);
   for(let j=-1;j<=1;j++)box([j*1.19,.035,s*.54],[.105,.015,.37],t.edge,15)
  }
 },
 finish(t){
  for(const s of sides){
   box([0,2.08,s*4.044],[.26,4.16,.252],t.shade,2);
   box([0,.127,s*4.045],[.45,.25,.41],t.metal,1);
   box([-.129,2.07,s*4.042],[.025,3.79,.127],t.accent,15);
   box([0,4.17,s*4.04],[.25,.16,.25],t.edge,15)
  }
  box([0,3.87,0],[.231,.684,8.17],t.shade,2);
  for(let j=0;j<24;j++)for(let k=0;k<2;k++){
   const z=(j-11.5)*.34,c=(j+k)%2?white:black;
   box([-.115,3.70+.34*k,z],[.022,.324,.329],c,k&&j%4===1?0:1);
   box([k*.34,.014,z],[.34,.016,.34],c,0)
  }
 }
};
function buildDistrictHardware(t,index){
 if(index===0){
  // Marine floating buoy: retain the original stepped shoulder and height.
  cyl([0,.005,0],[0,.24,0],.66,t.dim,2,24,.6);
  cyl([0,.24,0],[0,.52,0],.604,0xe65c27,2,24,.472);
  cyl([0,.52,0],[0,.828,0],.469,0xd24a24,2,24,.225);
  for(let y of [.268,.41])cyl([0,y,0],[0,y+.061,0],.585-.40*(y-.25),t.edge,15,24,.567-.40*(y-.25));
  under(M(tr(0,.18,0),rx(P/2)),()=>ring(O,.786,.112,t.accent,1,28,8));
  cyl([0,.829,0],[0,.862,0],.152,t.metal,1,16)
 }else if(index===1){
  // Timber raft: raw end grain, curved saddles and forged bands.
  box([0,.154,0],[1.58,.30,2.18],t.dim,2);
  for(let s of sides)box([0,.83,1.03*s],[1.25,1.66,.11],t.shell,2);
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
   const z=(i-1+j*.5)*.64,y=.37+j*.56;
   cyl([-.824,y,z],[.824,y,z],.32,(j+i)%2?0x735137:0x5c4233,0,18);
   for(let s of sides){
    cyl([s*.822,y,z],[s*.835,y,z],.29,(i+j)%2?0xc89961:0xe4be89,0,18);
    for(let q=.07;q<.24;q+=.048)
     under(M(tr(s*.837,y+.014,z-.014),ry(P/2)),()=>ring(O,q,.007,0x946039,0,18,5))
   }
   for(let x of [-.41,.41])cyl([x-.037,y,z],[x+.037,y,z],.325,t.shade,1,18)
  }
 }else if(index===2){
  // Underpass inspection beam: maintain 1.6m underside and existing supports.
  box([0,2.05,0],[.593,.921,2.53],t.shell,2);
  for(let s of sides){box([0,1.01,s*1.21],[.286,2.02,.129],t.shade,2);
   box([0,.145,s*1.21],[.357,.28,.18],t.dim,2);box([-.296,2.44,s*.91],[.062,.113,.228],t.alert,15)}
  box([-.302,2.05,0],[.058,.508,2.16],t.dim,2);
  hardStripe(-.334,2.05,0,.427,6,t.edge,.346,1);
  for(let z of [-.99,.99])for(let y of [1.67,2.42])hardBolt(-.312,y,z,t.metal,.033)
 }else if(index===3){
  // Suspended cargo: hollow panel depth implied by exterior fittings only.
  box([0,1.17,0],[1.822,2.321,2.265],t.shell,2);
  for(let j=-4;j<=4;j++)box([-.927,1.17,j*.224],[.072,2.0,.093],t.shade,2);
  for(let s of sides){
   box([-.918,1.17,s*1.094],[.117,2.311,.123],t.metal,1);
   box([-.952,1.17+s*1.064,0],[.117,.144,2.30],0xffa531,0);
   cyl([0,2,s*.87],[0,7,s*.87],.039,t.metal,1,8);
   box([0,2.267,s*.869],[.18,.147,.21],t.shade,2);
   box([-.957,.25,s*.939],[.031,.163,.175],t.alert,15);
  }
  box([-.972,1.18,0],[.017,.38,.65],t.dim,2);
  for(let i=-2;i<=2;i++)box([-.983,1.18,i*.105],[.008,.122,.048],t.edge,0)
 }else{
  // Small facets and realistic melt glaze without increasing sphere radius.
  ball(O,[.992,.992,.992],0xd9edf1,0,26,17);
  for(let i=0;i<14;i++)under(M(rz(i*2.39),rx(sin(i))),()=>{
   ball([0,.881,0],[.242,.123,.223],i%3?0xe7f5fa:0x94bdcb,0,10,7);
   ball([0,.943,.09],[.143,.064,.117],0xc6dfe8,0,9,6);
  })
 }
}
function dynamicRoadArt(kind,fallback,index=stage){
 const i=Math.max(0,Math.min(4,index|0)),factory=hardwareBuilders[kind];
 if(!factory&&kind!=='district')return fallback;
 const id=kind+'-'+i;
 if(!locationHardware.has(id))locationHardware.set(id,batch(()=>{
  const t=localRoadHardware[i];
  if(kind==='district')buildDistrictHardware(t,i);else factory(t)
 }));
 return locationHardware.get(id)
}

