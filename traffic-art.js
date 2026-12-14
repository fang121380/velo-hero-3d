// Ride-ready traffic art. Display meshes only: units/pose remain those in traffic.js,
// race4.js and terrain.js. Meshes are built lazily per stage; no random numbers.
const trafficSkins=(()=>{
 const palettes=[
  // Body, highlight, dark enamel, lower casing, retroreflect stripe, seat/glass tint
  [0x147d94,0x45b5bf,0x1a4e67,0x294359,0xf5d997,0x305976], // Coastal utility
  [0x547759,0x89a46f,0x354b46,0x283e42,0xffc962,0x355764], // Forest service
  [0xd76829,0xf4a451,0x8d4135,0x39414e,0xffd28a,0x315064], // Bridge inspection
  [0xa35055,0xcc7a64,0x613846,0x2e364c,0xffbc58,0x35496d], // Harbor freight
  [0x2d739b,0x7db7d2,0x27526d,0x344452,0xffa74e,0x335672]  // Alpine safety
 ];
 const warm=0xffb645,whiteHot=0xffe7b8,tail=0xf93335,redGlass=0xa82637;
 const rubber=0x15202a,sidewall=0x293540,gunmetal=0x314050,alum=0x91a8b9,lightMetal=0xbebcc0,nightGlass=0x182e43;
 const undercoat=0x263641,blackSeal=0x101c27;
 // Cross section corners and multiple shoulders give rounded tooling without a bubble silhouette.
 function section(y,x0,x1,w,c=.1){
  return [[x1-c,y,w],[x0+c,y,w],[x0,y,w-c],[x0,y,-w+c],[x0+c,y,-w],[x1-c,y,-w],[x1,y,-w+c],[x1,y,w-c]]
 }
 function strip(sections,color,k=2,bands=null,closed=true){
  const r=sections.map(p=>section(...p));
  for(let i=0;i<r.length-1;i++)for(let j=0;j<8;j++){
   const n=(j+1)%8;face(r[i][j],r[i+1][j],r[i+1][n],r[i][n],bands?bands[i%bands.length][j%bands[0].length]:color,k)
  }
  if(closed){
   const top=r[r.length-1],bot=r[0];
   for(let j=1;j<7;j++){
    face(top[0],top[j+1],top[j],null,color,k);
    face(bot[0],bot[j],bot[j+1],null,color,k)
   }
  }
 }
 // Trim beams and panels are geometric, beveled lamps contain silhouette-neutral lens elements.
 function sideStroke(a,b,z,w,color,k=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),u=-dy*w/(n*2),v=dx*w/(n*2);
  const A=[a[0]+u,a[1]+v,z],B=[b[0]+u,b[1]+v,z],C=[b[0]-u,b[1]-v,z],D=[a[0]-u,a[1]-v,z];
  z<0?face(A,B,C,D,color,k):face(A,D,C,B,color,k)
 }
 function headLamp(x,y,z,wide,h,s){
  box([x-.028,y,z],[.09,h,wide],blackSeal,2);
  box([x+.018,y+.004,z],[.048,h*.64,wide*.89],alum,1);
  box([x+.045,y+.008,z],[.022,h*.34,wide*.78],whiteHot,15);
  box([x+.045,y-.02,z+s*wide*.24],[.013,h*.17,wide*.19],warm,15)
 }
 function rearLamp(x,y,z,w,h,s){
  box([x+.012,y,z],[.077,h,w],blackSeal,2);
  box([x-.031,y+.011,z],[.021,h*.70,w*.82],redGlass,2);
  for(let i=0;i<2;i++)box([x-.046,y+s*(i-.5)*h*.29,z],[.019,h*.12,w*.7],tail,15);
 }
 function grille(x,y,w,h,fins=5){
  box([x-.014,y,0],[.052,h,w],blackSeal,2);
  for(let i=0;i<fins;i++)box([x+.017,y+h*((i+.7)/fins-.5),0],[.021,h*.087,w*.86],alum,1)
 }
 function bumper(x,y,z,l,w){
  box([x,y,z],[l,.14,w],undercoat,2);
  box([x+Math.sign(x)*l*.48,y-.038,z],[.026,.046,w*.897],alum,1)
 }
 const digits=['abcedf','bc','abged','abgcd','fgbc','afgcd'];
 function tvStencil(x,y,z,stage,fac,ink,dir=1){
  const g=.139*fac,v=.112*fac,o=.066*fac;
  const pts={a:[-o,v,o,v],g:[-o,0,o,0],d:[-o,-v,o,-v],f:[-o,.009,-o,v],b:[o,.009,o,v],e:[-o,-v,-o,-.009],c:[o,-v,o,-.009]};
  for(let k of digits[stage+1]){
   const p=pts[k];if(p)sideStroke([x+p[0]*dir,y+p[1]],[x+p[2]*dir,y+p[3]],z,.031*fac,ink)
  }
 }
 function tvMark(x,y,z,t,B,S=1){
  // Distinct port-of-service emblems without external fonts.
  const s=Math.sign(z),m=.082*S;
  const pts=[ [[-4,1],[-2,0],[0,1],[2,0],[4,1]], [[-4,0],[-3,2],[-2,0],[0,3],[2,0],[3,2],[4,0]],
    [[-4,0],[-3,2],[3,2],[4,0]], [[-4,-1],[-4,2],[4,2],[4,-1],[-4,-1]], [[0,-1],[0,3],[-2,0],[2,2]] ][t];
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];sideStroke([x+m*a[0],y+m*a[1]],[x+m*b[0],y+m*b[1]],z,.035*S,B)
  }
  if(t===2)for(let i=-2;i<=2;i++)sideStroke([x+m*i,y],[x+m*i,y+m*2],z,.02*S,B);
  if(t===3)for(let i=-2;i<=2;i+=2)sideStroke([x+m*i,y-m],[x+m*i,y+2*m],z,.021*S,B);
  tvStencil(x+S*.59,y+S*.057,z,t,S,B,s)
 }
 function plate(x,y,w,stage,back=false){
  const s=back?-1:1;
  box([x,y,0],[.028,.14,w],blackSeal,2);
  box([x+s*.016,y,0],[.013,.103,w*.91],0xd8dac9);
  for(let j=-2;j<=2;j++)box([x+s*.025,y,j*w*.127],[.012,.059,.022+(j===stage-2?.01:0)],stage===3?0x703c36:0x315064)
 }
 function angled([ax,ay],[bx,by],z,w,color,k=2){
  const q=Math.atan2(by-ay,bx-ax);
  under(M(tr((ax+bx)*.5,(ay+by)*.5,z),rz(q)),()=>box(O,[Math.hypot(bx-ax,by-ay),w,w],color,k))
 }
 function compact(t){
  const [body,hi,dark,base,band,glass]=palettes[t];
  const shell=t===2?0xdc631f:t===3?0xb95455:body;
  strip([[.23,-1.54,1.54,.72,.16],[.4,-1.69,1.69,.83,.19],[.69,-1.657,1.654,.841,.19],[.783,-1.624,1.58,.831,.19],[.94,-1.58,1.38,.735,.17]],shell,2,[[base,dark,dark,base,dark,dark,base,base],[body,shell,hi,body,shell,hi,shell,hi],[body,hi,hi,body,hi,hi,shell,hi],[shell,shell,hi,shell,shell,hi,hi,hi]]);
  strip([[.925,-1.44,.98,.77,.20],[1.414,-1.20,.54,.63,.19]],glass,17);
  strip([[1.407,-1.215,.56,.66,.20],[1.478,-1.185,.522,.658,.18],[1.52,-1.137,.485,.608,.17]],t===4?hi:body,2);
  for(let s of sides){
   angled([.84,.956],[.49,1.426],.552*s,.058,hi);
   angled([-1.339,.95],[-1.087,1.427],.548*s,.055,shell);
   box([-.342,1.18,.69*s],[.063,.409,.021],undercoat,2);
   box([-.47,.515,.846*s],[1.81,.056,.026],band,1);
   box([-.669,.812,.802*s],[.29,.074,.031],gunmetal,2);
   box([-.63,.845,.813*s],[.183,.023,.014],lightMetal,1);
   box([.698,.98,.825*s],[.17,.066,.12],dark,2);
   ball([.738,1.,.86*s],[.121,.066,.124],hi,2,10,5);
   headLamp(1.659,.718,.541*s,.32,.128,s);
   rearLamp(-1.688,.722,.568*s,.35,.134,s);
   box([1.664,.48,.541*s],[.073,.061,.144],warm,15);
   for(let x of [-1.071,1.071])wheelSide(x,.306,.306,.679,.881,0,s,false);
   tvMark(-.146,.586,.867*s,t,band,.50)
  }
  bumper(1.668,.393,0,.151,1.39);bumper(-1.669,.363,0,.145,1.40);
  grille(1.705,.611,.63,.17,4);plate(-1.729,.558,.44,t,true);plate(1.73,.474,.387,t);
  box([-1.495,.971,0],[.177,.037,1.27],dark,2);
  box([-1.519,.991,0],[.104,.022,1.14],hi,2)
 }
 // Side-specific wheel uses one geometry path; both doubles use the same bounds.
 function wheelSide(x,y,r,z0,z1,style,s,ax=false){
  const cap=(a,b,h,c,k=0,r2=h,closed=false)=>cyl([x,y,a*s],[x,y,b*s],h,c,k,14,r2,closed);
  cap(z0,z1-.036,r*.94,rubber,0,r);cap(z1-.041,z1-.02,r,sidewall,0,r*.982);cap(z1-.022,z1,r*.958,rubber,0,r*.909);
  // Closed annular wheel cheek instead of stacking unseen full-disc caps.
  const rim=(j,w)=>[x-s*w*r*cos(j*T/14),y-w*r*sin(j*T/14),z1*s];
  for(let j=0;j<14;j++)face(rim(j,.908),rim(j+1,.908),rim(j+1,.622),rim(j,.622),rubber);
  cap(z1,z1+.009,r*.63,gunmetal,2);cap(z1+.006,z1+.017,r*.624,alum,1,r*.52,true);cap(z1+.017,z1+.024,r*.27,undercoat,2,r*.27,true);
  for(let i=0;i<5;i++){
   const q=i*T/5+(ax?.31:0),A=[x+.419*r*cos(q),y+.419*r*sin(q),s*(z1+.021)];
   box(A,[r*.10,r*.10,.006],style===0?lightMetal:blackSeal,style===0?1:2)
  }
 }
 function fleetCar(t,bus){
  const [b,hi,dark,base,band,glass]=palettes[t],h=bus?4.02:2.12,l=bus?2.36:1.79;
  // Taller body remains entirely filled: do not imply a passable window or wheel gap.
  const skin=bus?(t===4?0x487c9d:t===3?0x9e4f56:t===2?0xca6043:b):b;
  strip([[.36,-l+.07,l-.12,.91,.16],[.47,-l,l,.954,.153],[h-.27,-l,l,.966,.129],[h-.094,-l+.028,l-.035,.947,.121],[h,-l+.065,l-.075,.923,.143]],skin,2,[[dark,dark,dark,dark,dark,dark,base,base],[skin,skin,hi,skin,skin,hi,skin,hi],[skin,skin,hi,skin,skin,hi,hi,hi],[hi,hi,hi,hi,hi,hi,hi,hi]]);
  const baseRoof=h-.069;
  box([-.025,baseRoof,0],[2*l-.27,.057,1.69],hi,2);
  for(let s of sides){
   box([-.048,h-.006,.698*s],[2*l-.411,.012,.067],lightMetal,1);
   box([-.044,.71,.968*s],[2*l-.19,.105,.025],base,2);
   box([-.013,.901,.971*s],[2*l-.134,.088,.026],band,1);
   box([-.024,.818,.974*s],[2*l-.202,.032,.028],dark,2);
   headLamp(l+.043,.667,.665*s,.382,.164,s);
   rearLamp(-l-.045,.686,.666*s,.36,.194,s);
   box([-l-.035,1.013,.749*s],[.041,.139,.143],tail,15);
   for(let x of [-l*.64,l*.64])wheelSide(x,.38,.38,.77,1.036,1,s,x>0);
   const ax=bus?[-1.754,-.78,.19,1.16]:[.973];
   for(let y of bus?[1.65,3.12]:[1.601]){
    const win=bus?1.0:.63;
    for(let x of ax){
     box([x,y,.968*s],[bus?.895:.932,win,.037],blackSeal,2);
     box([x+.009,y+.007,.989*s],[bus?.815:.849,win-.073,.017],glass,17);
     box([x,y-win*.325,1.00*s],[bus?.778:.811,.032,.008],alum,1)
    }
    box([l+.036,y,0],[.066,win+.042,1.75],blackSeal,2);
    box([l+.077,y+.006,0],[.031,win-.054,1.66],glass,17);
    box([l+.096,y-.089,0],[.009,win-.118,.042],dark,2);
    for(let d of [-.55,.55]){
     under(M(tr(l+.095,y-win*.26,d),rx(d*.334)),()=>box(O,[.009,.036,.43],blackSeal,2));
    }
   }
   if(bus){
    for(let x of [l-.398,-l+.315]){
     box([x,1.365,.97*s],[.335,1.34,.036],dark,2);
     box([x,1.56,.995*s],[.259,.723,.01],glass,17);
     box([x,1.352,1.003*s],[.038,1.287,.012],base,2)
    }
    box([0,2.414,.972*s],[2*l-.245,.134,.034],dark,2);
    box([0,2.465,.994*s],[2*l-.27,.039,.015],band,1);
    box([-.036,2.233,.979*s],[1.489,.234,.043],base,2);
    tvMark(-.188,2.177,1.002*s,t,band,.73)
   }else{
    for(let x of [-1.41,-.393,.29]){
     box([x,1.394,.970*s],[.021,.748,.018],dark,2);
     box([x+.087,1.58,.985*s],[.134,.032,.03],alum,1);
     box([x+.12,1.53,.983*s],[.066,.029,.019],blackSeal,2)
    }
    box([-.734,1.222,.977*s],[1.38,.39,.032],dark,2);
    tvMark(-.992,1.161,1.000*s,t,band,.91);
   }
   box([-l-.029,bus?3.883:1.994,.795*s],[.031,.069,.115],warm,15);
  }
  bumper(l+.039,.425,0,.141,1.85);
  bumper(-l-.049,.451,0,.126,1.84);
  grille(l+.070,.589,.70,.181,4);
  plate(-l-.094,.560,.47,t,true);plate(l+.089,.414,.411,t);
  for(let y of bus?[1.498,3.11]:[1.514]){
   box([-l-.022,y,0],[.047,bus?.78:.61,1.65],blackSeal,2);
   box([-l-.055,y,0],[.022,bus?.70:.53,1.52],glass,17);
   box([-l-.071,y,0],[.015,bus?.724:.582,.041],dark,2)
  }
  for(let z of [-.679,.679]){
   box([-l-.048,.811,z],[.039,.095,.21],whiteHot,15);
   for(let j=0;j<3;j++)box([-l-.075,bus?2.349:1.928,z+j*.053*Math.sign(z)],[.015,.031,.024],band,1);
  }
  if(bus){
   box([l+.063,2.359,0],[.052,.244,1.207],dark,2);
   for(let j=-3;j<=3;j++)box([l+.093,2.363,j*.142],[.013,.096,.048+(j===t-2?.021:0)],warm,15);
  }else{
   box([.51,2.113,0],[.61,.012,.57],base,2);
   for(let y of [-.2,0,.20])box([.51,2.118,y],[.53,.004,.018],alum,1);
  }
 }
 function staticTr(t){
  const [body,hi,dark,base,band,glass]=palettes[t];
  const metal=t===4?0xb76e39:t===1?0x976128:t===3?0xb06639:t===0?0x4f7a83:0xc37330;
  strip([[.69,-1.71,1.70,.904,.12],[.91,-1.71,1.71,.97,.11],[1.23,-1.676,1.677,.957,.113]],base,2);
  strip([[1.132,.229,1.64,.875,.118],[1.383,.264,1.753,.96,.125],[2.031,.239,1.735,.963,.141],[2.402,.286,1.683,.919,.12],[2.447,.35,1.635,.895,.11]],body,2);
  strip([[1.909,.254,1.711,.926,.121],[2.302,.274,1.661,.885,.127]],glass,17);
  box([.99,2.423,0],[1.259,.062,1.81],hi,2);
  box([-.792,1.358,0],[1.949,.466,1.81],metal,2);
  for(let s of sides){
   box([-.79,1.758,.888*s],[1.928,.441,.155],metal,2);
   box([-.78,1.963,.888*s],[1.907,.061,.168],hi,2);
   box([-.79,1.334,.902*s],[1.905,.112,.136],dark,2);
   for(let x of [-1.573,-1.183,-.793,-.403,-.013]){
    angled([x-.092,1.39],[x,1.913],.956*s,.057,hi);
    box([x-.042,1.402,.971*s],[.11,.082,.029],base,2)
   }
   box([-.804,1.59,.995*s],[1.48,.078,.012],band,1);
   box([.904,1.667,.973*s],[.448,.094,.034],dark,2);
   box([.853,1.667,.997*s],[.177,.041,.017],lightMetal,1);
   tvMark(.898,1.479,.992*s,t,band,.49);
   angled([1.534,1.888],[1.434,2.334],.844*s,.061,body);
   headLamp(1.743,1.278,.68*s,.318,.172,s);
   rearLamp(-1.771,1.268,.697*s,.27,.156,s);
   cyl([1.002,2.427,.546*s],[1.002,2.491,.546*s],.134,gunmetal,2,10);
   cyl([1.002,2.491,.546*s],[1.002,2.641,.546*s],.115,warm,15,10,.087);
   for(let x of [-1.13,1.13])wheelSide(x,.43,.431,.735,1.026,1,s);
  }
  bumper(1.701,.885,0,.107,1.84);
  bumper(-1.706,.838,0,.156,1.85);
  grille(1.755,1.541,.695,.257,5);
  box([-1.733,1.539,0],[.115,.95,1.84],metal,2);
  for(let j=-3;j<=3;j++){
   const z=j*.252;
   under(M(tr(-1.793,1.522,z),rx(.408)),()=>box(O,[.015,.645,.14],j%2?band:dark,1));
  }
  plate(-1.781,1.074,.41,t,true)
 }
 function dump(t){
  const [body,hi,dark,base,band,glass]=palettes[t];
  const enamel=t===4?0x5487a6:t===1?0x8c854d:t===3?0xaa5a50:t===0?0x4a899a:0xd38438;
  const rib=t===4?0x66a8be:t===1?0xada364:t===3?0xc57960:t===0?0x6ab0b6:0xf4ae56;
  // No addition above the original rideable central bed. Cab/guards remain the original sidehouses.
  strip([[.595,-5.48,5.46,.99,.135],[.78,-5.5,5.48,1.085,.117],[1.145,-5.5,5.46,1.09,.139]],base,2);
  box([1,1.48,0],[7.73,.805,2.31],enamel,2);
  box([4.59,1.4,0],[2.48,1.21,2.37],body,2);
  box([4.73,1.59,0],[2.31,.61,2.44],glass,17);
  for(let s of sides){
   box([.08,2.337,1.169*s],[11.77,.732,.129],enamel,2);
   box([.08,2.77,1.17*s],[11.77,.08,.159],base,2);
   box([.08,2.755,1.239*s],[11.7,.045,.035],band,1);
   box([.08,1.994,1.211*s],[11.62,.132,.087],dark,2);
   box([.08,2.064,1.239*s],[11.56,.036,.023],lightMetal,1);
   box([-5.7,2.01,1.14*s],[.28,1.72,.32],enamel,2);
   box([-5.872,2.034,1.116*s],[.055,.679,.281],blackSeal,2);
   for(let y of [1.78,2.018,2.245])box([-5.903,y,1.113*s],[.012,.102,.203],y===2.018?whiteHot:tail,15);
   for(let j=-5;j<=4;j++){
    angled([j-.099,2.031],[j+.025,2.65],1.247*s,.118,j%2?enamel:rib);
    box([j-.032,2.093,1.291*s],[.091,.073,.035],alum,1)
   }
   box([-.173,2.385,1.267*s],[1.402,.284,.039],dark,2);
   tvMark(-.433,2.326,1.29*s,t,band,.76);
   box([4.32,2.48,1.09*s],[2.92,1.22,.41],body,2);
   box([4.4,2.87,1.09*s],[2.87,.65,.44],glass,17);
   box([4.36,3.28,1.09*s],[3.1,.18,.57],hi,2);
   box([4.04,2.857,1.313*s],[.061,.541,.024],base,2);
   box([4.51,2.863,1.314*s],[.065,.558,.024],base,2);
   box([4.219,2.376,1.311*s],[.27,.054,.037],lightMetal,1);
   cyl([3.47,3.337,1.10*s],[3.47,3.429,1.10*s],.131,base,2,10,.122);
   cyl([3.47,3.429,1.10*s],[3.47,3.59,1.10*s],.117,warm,15,10,.09);
   for(let j=-5;j<4;j++){
    box([j,1.65,1.151*s],[.151,.929,.146],j%2?dark:rib,2);
    if(j%2)box([j,1.493,1.232*s],[.077,.135,.024],band,1);
   }
   for(let x of [-4.6,-3.08,2.9,4.65])wheelSide(x,.68,.68,.785,1.282,1,s,x>0);
   rearLamp(-5.727,1.586,.879*s,.355,.24,s);
   headLamp(5.813,1.346,1.026*s,.341,.164,s);
   box([-5.675,1.459,.971*s],[.214,.129,.322],base,2)
  }
 }
 function deck(t){
  const [body,hi,dark,base,band,glass]=palettes[t];
  box([0,-.098,0],[2.06,.200,2.38],0x454c53,2); // Same surface and rail proportions.
  for(let s of sides){
   box([0,.0275,1.113*s],[2.06,.052,.134],dark,2);
   box([0,.039,1.127*s],[2.06,.022,.13],band,15);
   box([0,.017,.983*s],[2.051,.017,.029],hi,1);
   for(let x of [-.90,-.68,-.46,-.24,.06,.28,.50,.72,.94]){
    box([x,.009,.826*s],[.023,.022,.123],alum,1);
   }
   for(let x of [-.55,.45])under(M(tr(x,.025,s*.46),ry(-s*.49)),()=>{
    box(O,[.156,.044,.904],band,1);
    box([.007,.021,0],[.068,.010,.751],whiteHot,15)
   });
  }
 }
 function drone(t){
  const [body,hi,dark,base,band,glass]=palettes[t];
  // Enclosed source rotor disks. Only their original spin and warning silhouette are used.
  strip([[-.273,-.395,.402,.261,.12],[-.148,-.49,.489,.348,.143],[.118,-.501,.499,.371,.17],[.222,-.401,.391,.317,.114],[.279,-.354,.353,.233,.11]],body,2);
  box([.003,.258,0],[.664,.039,.39],dark,2);
  box([.265,.176,0],[.279,.088,.252],glass,17);
  box([-.202,-.174,0],[.416,.069,.312],undercoat,2);
  box([-.195,-.211,0],[.272,.023,.213],glass,17);
  box([-.447,.012,0],[.182,.121,.48],dark,2);
  box([-.525,.025,0],[.067,.068,.348],tail,15);
  for(let s of sides){
   box([.196,-.241,.160*s],[.313,.062,.101],band,1);
   box([.011,-.139,.302*s],[.514,.109,.101],dark,2);
   cyl([-.185,.072,.312*s],[.034,.153,.738*s],.071,base,2,10,.064);
   cyl([.181,.072,.312*s],[.034,.153,.738*s],.071,base,2,10,.064);
   cyl([0,.008,.78*s],[0,.235,.78*s],.144,base,2,12,.136);
   cyl([0,.028,.78*s],[0,.051,.78*s],.155,band,1,12);
   cyl([0,.213,.78*s],[0,.242,.78*s],.150,hi,2,12);
   under(M(tr(0,.219,s*.78),rx(P/2)),()=>{
    ring(O,.385,.039,base,2,28,6); // .424 outer radii, same as original.
    ring([0,0,-.017],.387,.015,band,15,25,6,1,.14,1.66);
    ring([0,0,-.017],.387,.015,band,15,25,6,1,P+.14,P+1.66)
   });
   for(let x of [-.271,.271])
    cyl([x,.218,.78*s],[x*.323,.214,.78*s],.023,base,2,6);
   for(let x of [-.125,.125])box([x,.018,.390*s],[.112,.041,.039],s>0?warm:0xa7e8ec,15);
   ball([.325,-.139,.114*s],[.078,.045,.041],whiteHot,15,8,5)
  }
 }
 function rotorBlade(){
  cyl([0,-.017,0],[0,.017,0],.091,gunmetal,2,10);
  for(let sign of sides){
   const p=sign;
   face([p*.061,.014,-.043],[p*.28,.015,-.049],[p*.359,.012,.01],[p*.169,.009,.021],lightMetal,1);
   face([p*.061,-.012,-.043],[p*.169,-.012,.021],[p*.359,-.013,.01],[p*.28,-.013,-.049],undercoat,2);
   face([p*.285,.017,-.047],[p*.341,.016,-.004],[p*.357,.013,.008],[p*.305,.015,-.006],warm,15)
  }
 }
 const builders=[compact,t=>fleetCar(t,false),t=>fleetCar(t,true),staticTr,dump,deck,drone];
 // GPU vertex-buffer bounds recorded from the previous authored meshes and the
 // new meshes. This sub-centimetre/few-centimetre fit is baked once, never changes
 // the placement/collision matrix, and leaves the existing ramp gradient intact.
 const measured=[
  [[-1.76,.007672,-.972159],[1.761,1.52,.972159],[-1.7295,.002231,-.989],[1.763,1.52,.989]],
  [[-1.915,.009527,-1.06],[1.91,2.12,1.06],[-1.79,0,-1.06],[1.9,2.14,1.06]],
  [[-2.485,.009527,-1.06],[2.48,4.02,1.06],[-2.36,0,-1.06],[2.47,4.02,1.06]],
  [[-1.8265,.009806,-1.05],[1.799,2.641,1.05],[-1.815,-.005,-1.05],[1.755,2.663,1.05]],
  [[-5.909,.017049,-1.375],[5.965,3.59,1.375],[-5.905,0,-1.375],[5.97,3.59,1.375]],
  [[-1.03,-.198,-1.192],[1.03,.0535,1.192],[-1.03,-.198,-1.19],[1.03,.0535,1.19]],
  [[-.5585,-.273,-1.204],[.499,.279,1.204],[-.56,-.29,-1.204],[.51,.29,1.204]]
 ];
 const fit=measured.map(([lo,hi,a,b])=>{
  const stretch=lo.map((q,i)=>(b[i]-a[i])/(hi[i]-q));
  if(lo[1]<-.1&&hi[1]<.10){stretch[1]=1;lo[1]=a[1]} // ramp surface y remains EXACT
  return M(tr(...a),scale(...stretch),tr(...lo.map(v=>-v)))
 });
 const memo=palettes.map(()=>[]);let rotor=null;
 return {mesh(kind,t){return memo[t][kind]??(memo[t][kind]=batch(()=>under(fit[kind],()=>builders[kind](t))))},rotor(){return rotor??(rotor=batch(rotorBlade))}};
})();

