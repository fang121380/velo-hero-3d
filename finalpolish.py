p='ride.js'
s=open(p).read()
def rep(a,b):
 global s
 if a not in s: print('missing',a)
 s=s.replace(a,b)
rep('let d=n.map((x,i)=>x*r[i]*a);','''let d=n.map((x,i)=>x*r[i]*a);
  if(k===16)d[1]+=(.49+.45*n[1])*r[1]*(.09*sin(f+d[0]*.45+d[2]*.24)+.05*cos(d[2]*1.63+d[0]*.83));''')
rep('let spinAngle=0;','let spinAngle=0,pan=0;')
rep('function resetView(){changeCamera(0);','function resetView(){changeCamera(0);pan=0;')
rep('function changeCamera(i){','function changeCamera(i){if(i!==cam){zoom=1;pan=0}')
rep('if(spin)an+=spinAngle;', '''if(cam===0)focus[1]+=pan;
 if(spin)an+=spinAngle;''')
rep('angle+=(p[0]-old[0])*.007;elev=clamp(elev+(p[1]-old[1])*.0046,-.33,1.49)','''if(e.buttons===2||e.shiftKey)pan=clamp(pan+(p[1]-old[1])*.003*zoom,-.82,.79);
 else{angle+=(p[0]-old[0])*.007;elev=clamp(elev+(p[1]-old[1])*.0046,-.33,1.49)}''')
rep('zoom=clamp(zoom*exp(e.deltaY*.0011),.34,2.42)','''let old=zoom;zoom=clamp(zoom*exp(e.deltaY*.0011),.29,2.42);
 if(cam===0)pan=clamp(pan+(old-zoom)*(0.5-e.clientY/innerHeight)*2.84,-.82,.79)''')
rep('if(cam===1){angle=P;','if(cam===1){angle=P;')
rep('if(cam||spin)free();','if(cam||spin)free();')
rep('let old=v,limit','let old=v,limit')
rep('if(k==20&&st.y>595.||k==23)','if((k==20&&st.y>595.)||k==23)')
rep('lit+=vec3(.155,.131,.073)','lit+=vec3(.155,.131,.073)')
rep('float collar=551.','float collar=552.')
rep('if(h>collar){base=yellow;', 'if(h>collar){base=yellow;')
rep('ao*=.77+.23*smoothstep(0.,225.,h);','''ao*=.75+.25*smoothstep(0.,225.,h);
  ao*=1.-.24*exp(-pow(abs(a-1.24)*3.4,2.)-pow(abs(h-488.)*.015,2.))-.13*exp(-pow(abs(a-.8)*4.1,2.)-pow(abs(h-145.)*.015,2.));''')
rep('if(h<collar&&dist<4.)base+=.021*(hash(gl_FragCoord.xy)-.5);','if(h<collar&&dist<5.)base+=.025*(hash(floor(vec2(a*880.,h*2.3)))-.5);')
rep('vec3 outc=base*lit*ao;', '''vec3 outc=base*lit*ao;
 if(k==20||k==21||k==22){outc+=vec3(.074,.068,.081)*pow(1.-abs(dot(N,V)),2.)*(1.-.65*night);}
 if(k==25){
 vec2 ab=abs(st);outc+=.18*vec3(1.)*pow(max(0.,1.-min(ab.x,ab.y)),17.)*(1.-length(st));
 }''')
rep('if(k==7||k==8){','''if(k==7||k==8){''')
rep('let a=pathAngle,turn=travel/R,cycle=turn/ratio+.75','let a=pathAngle,turn=travel/R,cycle=turn/ratio+.75')
rep('function step(dt){','''const seabird=batch(()=>{
 ball([0,0,0],[.194,.065,.068],cream,0,10,7);
 ball([.15,.044,0],[.068,.062,.061],white,0,10,7);
 cyl([.191,.049,0],[.291,.036,0],.026,amber,0,6,.004);
 for(let s of sides)face([-.12,0,s*.04],[-.293,.05,s*.104],[-.243,.04,0],[-.12,0,0],white)
});
const feather=batch(()=>{
 surf(13,9,(u,v)=>[.016+.093*sin(v*4.)-.128*v+.206*(u-.5)*sqrt(1.-v),.145*sin(P*v)+.016*sin(u*P),.676*v],(u,v)=>v<.78?white:graf)
});
function flock(){
 for(let i=0;i<12;i++){
  let a=i*2.39996+clock*(.022+.002*(i%4)),b=place(a,-18-7*sin(i*53+clock*.21));
  let r=M(b,tr(0,4.6+2.37*sin(clock*.62+i)+i%5,0),rx(.18*sin(clock*.81+i))),l=.19+.29*cos(i+clock*4.8);
  draw(seabird,r);for(let s of sides)draw(feather,M(r,rx(-s*l),scale(1,1,s)))
 }
}
function step(dt){''')
rep('draw(distanceScene);nearby(false);','draw(distanceScene);nearby(false);flock();')
rep('let spin=false,wire=false','let spin=false,wire=false')
rep('dynMesh,viewMode=0','dynMesh')
rep('1.85,sqrt(2720000','1.8,sqrt(2470000')
rep('if(!stamp)stamp=now;', 'if(!stamp){stamp=now;frames=0}')
rep("$('#fps').textContent=Math.round(1000*frames/(now-stamp))", "$('#fps').textContent=Math.round(1000*frames/(now-stamp))")
rep('if(!val&&target<=v*3.6)adjust(45);','if(!val&&target<=v*3.6+.2)adjust(45);')
rep('const root=M(tr(-.211,.759','const root=M(tr(-.211,.759')
rep("const arm=isArm,rad","const arm=isArm,rad")
rep('let path=[add(p,mul(f,-off))','let path=[add(p,mul(f,-off))')
rep('canvass','canvass')
open(p,'w').write(s)
p='index'
s=open(p).read()
rep('<p><kbd>双指','<p><kbd>右键拖动</kbd>上下移动镜头</p><p><kbd>双指')
rep('font:700 14px inherit','font:700 14px "Helvetica Neue",Arial,sans-serif')
rep('</style>', '''@media(max-width:650px){
 #manual{left:50%;top:auto;bottom:calc(145px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;width:calc(100% - 26px);justify-content:space-between}
 #manual button{background:#11213ac9;flex:1;font-size:13px}
 #manual button:last-child{color:var(--sun)}
}
@media(max-width:365px){#dash{transform:scale(.88);transform-origin:bottom left}#form{padding:0 6px}#bar button{padding:0 4px}}
</style>''')
open(p,'w').write(s)
