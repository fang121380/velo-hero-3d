p='ride.js'
s=open(p).read()
def rep(a,b):
 global s
 if a not in s:print("MISSING",a)
 s=s.replace(a,b)
rep('-big*sin(theta)+l*cos(theta)','-big*sin(theta)-l*cos(theta)')
rep('gear(little,16);','under(rz(theta+atan2(-.028,bb[0]-rear[0])-.75*ratio-pitch*.5/little),()=>gear(little,16));')
rep('gear(big,46);','under(rz(theta+atan2(-.028,bb[0]-rear[0])+(run-.5*pitch)/big),()=>gear(big,46));')
rep('throttle>0&&v<limit?2.64-drag','throttle>0&&(auto||v<limit)?2.64-drag')
rep('limit=target/3.6','limit=target/3.6')
rep('mode(val){auto=val;', 'mode(val){if(!val&&target<=v*3.6)adjust(45);if(val&&!auto)adjust(clamp(Math.round(v*3.6)||22,1,45));auto=val;')
rep('v=22/3.6;lane=1.32;', 'v=22/3.6;lane=1.32;')
rep('if(aspect<1.06){d*=max(1,1.015/aspect);focus[1]-=.15}', '''if(aspect<1.06){d*=max(1,.649/aspect);focus[1]-=.156}
 if(innerHeight<=710&&aspect>1.06){d*=1.08;focus[1]-=.049}
 if(innerHeight<485&&aspect>1.06){d*=1.09;focus[1]-=.037}''')
rep('let targetPos=tf(base,','''if(cam!==4&&innerWidth<=940&&innerHeight>550&&aspect>1.06){d*=1.08;focus[1]-=.086}
 let targetPos=tf(base,''')
rep('d*=1.04+.127*sin(clock*.24)','d*=1.094+.108*sin(clock*.24)')
rep('1.05/zoom','1.06*zoom')
rep('if(cam!==4)parts.push([rider,root]);','parts.push([rider,root]);')
rep('of parts)draw(obj,mm(bike,m),wire)','of parts)if(cam!==4||obj!==rider)draw(obj,mm(bike,m),wire)')
rep('let p=[e.clientX,e.clientY];','let p=[e.clientX,e.clientY];')
rep('.185*s]),f=M','.208*s]),f=M')
rep('.222*s],.007','.248*s],.007')
rep('.091*sin(h)', '.085*sin(h)')
rep("let path=[add(p,mul(f,-off)),p,lerp(p,k,.36),lerp(p,k,.75),k,lerp(k,q,.24),lerp(k,q,.53),lerp(k,q,.8),q];","""let bend=clamp((1-dot(f,g))*.5),soft=arm?.012:.062*bend;
 let path=[add(p,mul(f,-off)),p,lerp(p,k,.31),lerp(p,k,.66),add(k,mul(sub(g,f),soft*.5)),lerp(k,q,.34),lerp(k,q,.6),lerp(k,q,.8),q];""")
rep('let shoulder=tf(root,[.042,.622,s*.224])','let shoulder=tf(root,[.052-.17*s*steer,.622,s*.231])')
rep('q=chainPoint((y+(i+1)*pitch)%total);','q=chainPoint((y+(i+1)*pitch)%total);')
rep('cyl(p,q,i%2?.0042:.0032,i%2?steel:graf,1,6, i%2?.0042:.0032,false);','''for(let s of sides){
 let a=add(p,[0,0,s*(i%2?.0035:.0025)]),b=add(q,[0,0,s*(i%2?.0035:.0025)]);
 let n=mul(unit(cross(sub(q,p),Z)),.0035);face(add(a,n),sub(a,n),sub(b,n),add(b,n),i%2?chrome:steel,1)
 }''')
rep('.0024,0x718096,1,6);p=q','.00325,0x525a63,1,6);p=q')
rep('box([-.508,.36,-.06]', '''hose([[.47,.65,.042],[.395,.678,.02],[.35,.746,-.02],[.214,.752,-.025],[-.16,.636,-.027],[-.339,.51,-.056],[-.496,.37,-.064]],.003,black,0,7,38);
 for(let s of sides){
  cyl(add(rear,[0,0,s*.024]),add(rear,[0,0,s*.074]),.009,steel,1,14);
  under(M(tr(...bb),rz(atan2(low[1]-bb[1],low[0]-bb[0]))),()=>{
   for(let j=0;j<3;j++){
    let x=.304+.041*j,z=.0348*s;
    face([x,-.017,z],[x+.023,-.017,z],[x+.041,.018,z],[x+.018,.018,z],j===2?amber:white,2)
   }
  })
 }
 box([-.508,.36,-.06]''')
rep('box([.529,.369,-.059]', '''cyl(add(front,[0,0,-.071]),add(front,[0,0,.071]),.009,steel,1,16);
 box([.529,.369,-.059]''')
rep('base=mix(suit,side,smoothstep(.741,.75,f)*(1.-smoothstep(313.,430.,h))*smoothstep(60.,180.,h));','''float cut=.74-.137*sin((h-91.)*.014);
  base=mix(suit,side,smoothstep(cut,cut+.008,f)*(1.-smoothstep(313.,430.,h))*smoothstep(60.,180.,h));''')
rep('base=yellow;gloss=.065;','base=yellow;gloss=.065;')
rep('if(k>=20||k==3||k==4||k==5){','''if(k==20||k==21||k==22||k==23||k==24){
    float bounce=pow(max(0.,dot(N,normalize(V+vec3(.02,.70,.13)))),2.);
    lit+=(.086+.17*night)*bounce+.047*fr;
    if(k==20&&st.y>595.||k==23)lit+=vec3(.155,.131,.073)*(1.-.84*max(0.,nl)*sh);
 }
 if(k>=20||k==3||k==4||k==5){''')
rep('base+=vec3(.6)*exp(-430.*dot(st-vec2(.18,.34),st-vec2(.18,.34)));','base+=vec3(.86)*exp(-225.*dot(st-vec2(.19,.34),st-vec2(.19,.34)));')
rep('vec3(1.,.795,.25)','vec3(1.,.814,.29)')
rep('float fog=1.-exp(-max(0.,dist-4.)*(k==12?.0017:k==13?.009:.013));','''float fog=1.-exp(-max(0.,dist-4.)*(k==12?.001:k==13?.009:k==16?.0105:.012));''')
rep('smoothstep(-1.,.28,N.y+.42*nl+.31)','smoothstep(-1.15,.35,N.y+.32*nl+.55)')
rep('mix(haze,zen,.18)','mix(haze,zen,.086)')
rep('vec3(.005,.42,.72),vec3(.11,.9,.83),sat(1.22-dist*.022+f*.32)','vec3(.005,.35,.67),vec3(.07,.835,.82),sat(1.16-dist*.027+f*.32)')
rep('smoothstep(.72,.81,f)*.6','smoothstep(.71,.81,f)*.75')
rep('base+=a-.045;gloss=.025;', 'base+=a-.045;gloss=.025;')
rep('0x553588','0x553588')
rep('if(k==12){','if(k==12){')
rep('0x89c33b','0x89c33b')
rep('let e=.00012,p=f(u,v)','let e=.00012,p=f(u,v)')
rep('let h=v*P-P/2,t=u*T+v*.6','let h=v*P-P/2,t=u*T+v*.6')
rep('7,4,.32,10','9,6,.155,10')
rep('7,5,.29','9,6,.158')
rep('7,5,.24,10','10,7,.137,10')
rep('tree(-4.1,.06,6.64','tree(-4.1,.06,7.15')
rep('if(i%6==4)tree(0,-.19,-6.32','if(i%6==4)tree(0,-.19,-6.73')
rep('let s=sides[j],p=add(bb','let s=sides[j],p=add(bb')
rep('let n=Math.ceil(dt*120)','let n=Math.ceil(dt*120)')
open(p,'w').write(s)
