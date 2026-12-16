const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const {gunzipSync}=require('node:zlib');
const path=require('node:path');
const atlasDir=process.env.VELO_ART_DIR;
const atlasLengths=[11730,12490,13210,13860,14650];
const atlasBank=atlasDir?atlasLengths.map((meters,stage)=>{
 const name=path.join(atlasDir,'stage-'+stage+'.json.gz');
 const bytes=fs.readFileSync(name),src=JSON.parse(gunzipSync(bytes));
 if(src.stage!==stage||src.length!==meters||src.tileMeters!==64||!Array.isArray(src.meshes)||!src.meshes.length||
    !Array.isArray(src.materials)||!src.materials.length||!Array.isArray(src.tiles)||src.tiles.length!==Math.ceil(meters/src.tileMeters))
    throw Error('Malformed or partial authored art bank: '+name);
 if(!src.tiles.some(x=>Array.isArray(x)&&x.length))throw Error('Blank authored stage '+stage);
 return bytes.toString('base64')
}):[];
const artAtlas=read('blender-atlas.js').replace('/*BLENDER_ART_BANK*/[]',JSON.stringify(atlasBank));
const pilotDir=process.env.VELO_PILOT_DIR||'artwork/pilots';
const pilotIds=['cow','titan'];
const pilotBank=pilotIds.map(id=>{
 const name=path.join(pilotDir,id+'.json.gz');
 if(!fs.existsSync(name))return '';
 const raw=fs.readFileSync(name),src=JSON.parse(gunzipSync(raw));
 if(src.version!==1||src.id!==id||!Array.isArray(src.parts)||!src.parts.some(p=>p.id==='body'))throw Error('Invalid Blender pilot '+name);
 return raw.toString('base64')
});
if(pilotBank.some(Boolean)&&!pilotBank.every(Boolean))throw Error('Build both Blender pilots together');
const pilotScript=read('pilots.js').replace('/*PILOT_ART_BANK*/[]',JSON.stringify(pilotBank));


let v=read('v3.html').replace(/\r\n/g,'\n').split('// Embedded (base64)')[0];
function sub(a,b){if(!v.includes(a))throw Error(a);v=v.replaceAll(a,b)}
sub('</style>',read('mobile.css')+read('pilot.css')+'</style>');
sub('// Road furniture and collectibles, in meters. Travel is along local +X.',read('ground-art.js')+'\n// Road furniture and collectibles, in meters. Travel is along local +X.');
sub('function box(p,r,c,k=0){',read('finish-detail.js')+'\nfunction box(p,r,c,k=0){\n if(k<=2&&min(...r)>.115&&max(...r)>.35)return bevelBox(p,r,c,k);');
sub('noise(w.xz*9.)*.05+noise(w.xz*1.1)*.048+.045*(hash(floor(w.xz*360.))-.5)', 'noise(w.xz*5.)*.025+noise(w.xz*.85)*.033+.016*noise(w.xz*22.)*(1.-smoothstep(3.,15.,dist))');
sub('base+=a-.045;gloss=.025;', 'base+=a-.038;gloss=.042;shine=46.;');
sub('if(k==10||k==11)gloss=.03;',`if(k==10||k==11){
  float tip=smoothstep(-.6,.85,N.y);
  base*=mix(vec3(.58,.72,.87),vec3(1.14,1.09,.97),tip);
  base+=vec3(.085,.075,.012)*smoothstep(.0,.85,dot(-sun,N));gloss=.035;
 }
 if(k==0){gloss=.13;shine=52.;}
 if(k==17){
   float horizon=smoothstep(-.3,.4,reflect(-V,N).y);
   base=mix(base,mix(haze,zen,horizon),.32);metal=.28;gloss=.56;shine=83.;
 }`);
sub('k==16?.0105:.012','k==16?.009:.0075');
sub('9,6,.25,10,.18','15,10,.15,10,.18');sub('10,7,.24,10,.23','16,11,.14,10,.23');
sub('9,10,.22,10,.16','14,14,.14,10,.16');
sub('<div id="pace">','<div id="pace"><div id="paceNotes"><span id="slowdown" hidden></span></div>');
sub('<div id="record">','<div id="identity"></div><div id="record">');
sub('<div id="buffs">','<div id="buffs"><span id="activityStatus" hidden></span><span id="coreRoad" hidden></span><span id="powerStatus" hidden></span>');
sub('<div id="overlay"',`<section id="deck" hidden><button id="skill"><i></i><b></b></button><button id="switcher" aria-label="切换形态" aria-expanded="false"><i></i><b></b></button><div id="choices" hidden></div></section><div id="overlay"`);
sub('uniform mat4 model,vp;',`uniform mat4 model,vp;
uniform float bendRoad,riderArc;
uniform vec4 roadPath[96];
uniform float elevations[96];
vec2 gradeXZ=vec2(0.);
mat2 roadRot=mat2(1.);`);
sub(' return p;\n}`;',` if(bendRoad>.5){
  float a=atan(p.x,-p.z),da=a-riderArc,d=93.*atan(sin(da),cos(da));
  float t=clamp(20.+d*.5,0.,94.99);
  int i=int(t);
  vec4 path=mix(roadPath[i],roadPath[i+1],fract(t));
  vec2 dir=normalize(path.zw);
  p.y+=mix(elevations[i],elevations[i+1],fract(t));
  gradeXZ=dir*.5*(elevations[i+1]-elevations[i]);
  p.xz=path.xy+vec2(-dir.y,dir.x)*(93.-length(p.xz));
  roadRot=mat2(dir,vec2(-dir.y,dir.x))*mat2(cos(a),-sin(a),sin(a),cos(a));
 }
 return p;
}\`;`);
sub('n=mat3(model)*nn;', 'n=mat3(model)*nn;n.xz=roadRot*n.xz-gradeXZ*n.y;');
sub('uniform float sprint;', 'uniform float sprint,opacity,expiryGlow,trafficFade;');sub('color=vec4(outc,1.);','color=vec4(outc,opacity);');
sub('common(main);','common(main);num("opacity",1);num("trafficFade",1);');
sub('body([[.93,-.23,1.23,.775],[1.44,-.32,.86,.635]],glass,1);',`body([[.93,-.23,1.23,.775],[1.44,-.32,.86,.635]],glass,17);
 box([1.656,.401,0],[.118,.18,1.36],0x172532,2);
 box([1.672,.617,0],[.065,.228,.62],0x212636);
 for(let j=-3;j<=3;j++)box([1.707,.62,j*.075],[.025,.17,.021],chrome,1);
 for(let s of sides){
  cyl([.984,.946,.611*s],[.529,1.451,.523*s],.043,paint,2);
  ball([1.646,.714,s*.485],[.096,.133,.219],graf,2,18,9);
  ball([1.703,.714,s*.485],[.06,.095,.167],0xfff6cd,15,16,8);
  ball([1.67,.455,s*.52],[.066,.042,.097],0xffa317,15,12,7);
  box([.05,.8,.843*s],[.172,.03,.032],chrome,1)
 }`);
sub('function render(){','function render(){artPrepare();if(state!=="home")prepareRoad();');
sub('bike=M(base,tr(0,bump+height,0)','bike=M(base,tr(0,bump+height+flightLift,0)');
sub('let base=M(place(a,lane),','let base=M(state==="home"?place(a,lane):riderPose(),');
sub('const blocks=[],foliage=[]','const blocks=[],shoulders=[],foliage=[]');
sub('band(a,b,-7.3,-4.7','}));shoulders.push(batch(()=>{band(a,b,-7.3,-4.7');
sub('draw(blocks[j]);','draw(blocks[j]);if(stage<2&&!blenderArtCovers((center+i+.5)*T*radius/count))draw(shoulders[j]);');
sub('color=vec4(outc,opacity);','if(opacity>.3&&opacity<.99){float rim=pow(1.-clamp(abs(dot(N,V)),0.,1.),2.);outc=mix(outc,vec3(.32,.14,.88),.48)+vec3(.42,.79,1.)*(.23+1.4*rim);}if(opacity<.99)outc+=.25*vec3(.17,.88,1.)*pow(.5+.5*cos(26.*w.y-8.*time),6.);outc=mix(outc,vec3(1.,.91,.52),expiryGlow);color=vec4(outc,opacity*trafficFade);');
sub('function nearby(pass){','function nearby(pass){deform(state!=="home");');
sub('if(!pass&&abs(i)>1','if(state==="home"&&!pass&&abs(i)>1');
sub("if(state==='home'||area<2||area===6)draw(foliage[j])\n  }","if(state==='home'?stage===0:((area===0)&&!blenderArtCovers((center+i+.5)*T*radius/count)&&!skySection((center+i+.5)*T*radius/count)&&!inGallery((center+i+.5)*T*radius/count,10)&&!bends.some(g=>abs(g.x-(center+i+.5)*T*radius/count)<10)))draw(foliage[j])\n  }deform(false);");
sub('for(let i=0;i<28;i++)under(place(T*i/28,rn(38,72))','});const inland=batch(()=>{for(let i=0;i<28;i++)under(place(T*i/28,rn(38,72))');
sub('draw(distanceScene);','if(state==="home"){draw(distanceScene);draw(inland)}else if(!artTransition)draw(distanceScene,scale(1.12,1,1.12));');
// Reduce per-frame allocations in the moving mesh and shadow pass on mobile.
sub('let data=[],idx=[],B=I;', 'let data=[],idx=[],B=I;const mobileGPU=matchMedia("(pointer:coarse)").matches;');
sub('hose(path,t=>curve(rad.map(x=>[x]),t)[0],white,arm?21:22,32,40,arm?Y:X)', 'const widths=rad.map(x=>[x]);let small=mobileGPU&&state!=="home";hose(path,t=>curve(widths,t)[0],white,arm?21:22,small?16:32,small?24:40,arm?Y:X)');
sub('cyl(add(p,[0,0,-.005]),add(p,[0,0,.005]),.00325,0x525a63,1,6);p=q','if(!mobileGPU||state==="home")cyl(add(p,[0,0,-.005]),add(p,[0,0,.005]),.00325,0x525a63,1,6);p=q');
sub('1536,1536','shadowSide,shadowSide');
sub('const sm=gl.createTexture()', 'const shadowSide=matchMedia("(pointer:coarse)").matches?1024:1536;const sm=gl.createTexture()');
sub('vec2(.65/1536.,.31/1536.)','vec2(.65,.31)/vec2(textureSize(shadow,0))');
sub('for(let i=pass?-2:', 'for(let i=pass?-1:');
sub('i<=(pass?2:9)', 'i<=(pass?1:9)');
sub('let scale=min(devicePixelRatio,1.6,sqrt(1890000/(innerWidth*innerHeight)))',`let pixels=innerWidth*innerHeight;
 const target=min(max(devicePixelRatio,1.45),mobileGPU?2.5:2,sqrt((mobileGPU?2550000:5200000)/pixels));
 const floorScale=min(max(1,devicePixelRatio*.74),mobileGPU?1.75:1.5,sqrt((mobileGPU?2000000:4200000)/pixels));
 let scale=max(floorScale,target*resFactor)`);
sub('  chain(cycle);','  if(usesFlightPose()){flightPose(parts);return}\n  chain(cycle);');
sub('for(let [obj,m] of parts)if(cam!==4||obj!==rider)draw(obj,mm(bike,m),wire)', 'drawPlayer(parts,bike);suitFX(bike)');
sub('if(shield)draw(shieldMesh,M(place(pathAngle,lane),tr(0,height+.074*sin(clock*5),0),ry(clock*2)));','');
sub('base:place(pathAngle,lane),c,h,','base:travel,z:lane,c,h:h+rideLift(travel),');sub('M(b.base,tr(b.dx','M(onRoad(b.base,b.z),tr(b.dx');
sub('rz(-.066-.925*duck','rz(-.066-[0,-.036,.02,.057,.102][form]-.925*duck');
sub('aspect*(innerHeight<660?5.16:5.75)','aspect*(innerHeight<660?4.68:5.75)');
sub('aspect*(innerHeight<660?4.68:5.75)','aspect*(innerHeight<660?4.18:5.2)');
let bank=fs.readdirSync('audio').sort().map(f=>fs.readFileSync('audio/'+f).toString('base64'));
let sound=read('sounds.js').replace(/const soundtrack=[^\n]+\nconst dialogue=[^\n]+/,'const clips='+JSON.stringify(bank)+';').replace('if(dialogue[id]?.length)speak(id);','playTake(id,value);').replace(/function decodeClip[\s\S]+?function engineAudio/,read('music.js')+'\nfunction engineAudio').replace(/if\(!muted\)musicChange[^\n]+/,'if(!muted)syncMusic()').replace('document.hidden?0:.86','document.hidden?0:.86').replace('if(state===\'pause\'||document.hidden){steerGain(musicBus,0);return}',"if(state==='pause'||document.hidden){steerGain(musicBus,0);return}");
let zones=read('zones.js').replace('let pose=place(x/radius);','let pose=onRoad(x);');
sub('海岸<em>冲刺</em>','<svg viewBox="0 0 100 84" aria-hidden="true"><g stroke="#102c49" stroke-width="4" stroke-linejoin="round"><path fill="#fffdf1" d="M3 36Q19 40 31 28L26 18L40 21Q61 1 72 25L70 36L62 63Q39 86 15 63L25 59Q10 54 3 36Z"/><path fill="#ff7345" d="M30 55Q48 59 65 48L65 60Q44 73 30 66L14 79L16 68L6 65Z"/><path fill="#ffcc39" d="M53 36Q81 24 97 42Q64 69 53 36Z"/><circle cx="56" cy="26" r="4" fill="#102c49"/></g><path fill="#57d6e9" d="M12 42L39 36Q35 51 12 42"/></svg>奶鹕<em>逃亡</em>');
sub('疾风骑行 · 海岸冲刺','奶鹕逃亡 · 环岛之旅');
sub('canvas id="mark"></canvas>疾风骑行','canvas id="mark"></canvas>奶鹕逃亡');
sub('cycle=turn/ratio+.75',"cycle=(state==='home'?turn/ratio:pedalPhase)+.75");
sub('o===rider?.164+.096*cos(clock*.69):0','o===rider?.164+.096*cos(clock*.69)+1.23*glance():0');
sub('let wobble=.012*sin(cycle)*level','const effort=drive();let wobble=(.012+.061*effort)*sin(cycle)*level');
sub('tr(-.211-.105*duck,.759','tr(-.211-.105*duck+.061*effort,.759+.069*effort');
sub('-.078*speedFx','-.078*speedFx-.23*effort+.095*glance()');
sub('ry(.035*sin(.89*clock)','ry(-.29*glance()+.035*sin(.89*clock)');
sub(` let pivot=tf(base,[0,phone?(innerHeight<660?.037:.23):.93,0]),side=tf(base,[sin(an),0,-cos(an)],0);
 targetPos=add(pivot,mul(side,shift));eye=add(targetPos,tf(base,mul([cos(an),.13,sin(an)],phone?6.7:4.48),0));`,
` // Offset the framing along camera axes so the rider stays above the phone menu.
 const tilt=homeTilt,ct=cos(tilt),st=sin(tilt),ca=cos(an),sa=sin(an);
 const offset=phone?(innerHeight<660?.893:.70):0;
 targetPos=tf(base,[shift*sa+offset*st*ca,.93-offset*ct,-shift*ca+offset*st*sa]);
 eye=add(targetPos,tf(base,mul([ca*ct,st,sa*ct],phone?6.84:4.52),0));`);
// Replace the old ground camera and height offsets together.
const camStart=v.indexOf(' let road=place(a,lane*(.48+.22*speedFx))');
const camEnd=v.indexOf(' let look=unit(sub(targetPos,eye))',camStart);
if(camStart<0||camEnd<0)throw Error('Missing race camera');
sub(v.slice(camStart,camEnd),`   ({eye,targetPos,F}=raceCamera(aspect));
   if(tremor){
    const hit=clamp(tremor)**2*(1-.76*chaseView.pull);
    const recoil=sin((clock-impactStart)*39+1.15);
    eye=add(eye,tf(onRoad(travel),[.62*recoil,.17*sin(clock*73),sideHit*.31*recoil].map(x=>hit*x),0));
    F*=1+.085*hit*recoil
   }
   if(elapsed<introEnd){
    const sweep=smoothUnit((elapsed-.68)/(introEnd-.68)),a=.56+2.58*sweep;
    const roadPose=onRoad(travel),wide=aspect>1;
    const radius=mix(wide?3.45:4.4,wide?6.55:8.4,sweep);
    const pivot=mix(-.72,0,smoothUnit((sweep-.5)/.5));
    const shot=tf(roadPose,[pivot+cos(a)*radius,mix(1.18,2.65,sweep),.39*(1-sweep)+sin(a)*min(radius,4.13)]);
    const focus=tf(roadPose,[mix(-.72,1.5,smoothUnit((sweep-.53)/.47)),.99,.4*(1-sweep)]);
    const settle=smoothUnit((sweep-.62)/.38);
    eye=lerp(shot,eye,settle);targetPos=lerp(focus,targetPos,settle);
    F=mix(min(2.12,aspect*(2.67-.41*sin(P*sweep))),F,settle)
   }
 }
 trafficEye=state==='home'?null:eye;
`);
sub('gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport',`if(shock){
  const m=mm(vp,bike),w=m[15]+.85*m[7];
  impactCenter=[.5+.5*(m[12]+.85*m[4])/w,.5-.5*(m[13]+.85*m[5])/w]
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport`);
sub('暗黑型','黑暗型');
sub('(section+tracks[stage].offset)%zones.length','areaAt(section*500)');
sub('id="style"','aria-label="形态馆" id="style"');
const boostStart=v.indexOf('const boostMesh=badge('),magnetStart=v.indexOf('const magnetMesh=badge(');
if(boostStart<0||magnetStart<=boostStart)throw Error('Missing pickup mesh boundaries in v3.html');
v=v.slice(0,boostStart)+v.slice(magnetStart);
const magnetLast=v.indexOf('const medMesh=badge(',boostStart);
if(magnetLast<0)throw Error('Missing magnet cap');
v=v.slice(0,boostStart)+`const magnetMesh=badge(0xd375ff,()=>{
 ring([0,.04,.15],.22,.087,0xc64d8d,2,24,10,1,P,T);
 for(const s of sides){
  box([s*.22,.135,.15],[.17,.21,.16],s>0?0xfa6a53:0xd747a3,2);
  box([s*.22,.279,.15],[.17,.105,.16],0xf1ebda,2);
  box([s*.22,.284,.232],[.113,.019,.013],s>0?0xff987e:0xb843ab,15);
  ball([s*.22,.121,.235],[.023,.023,.009],0xf3d2bb,2,9,6);
 }
});\n`+v.slice(magnetLast);
let race=['dynamic-road-art.js','pickup-art.js','traffic-art.js','traffic.js','terrain.js','excursions.js','districts.js','journey.js','bonus-road.js','activities.js','tide.js','race4.js'].map(read).join('\n');
for(const file of ['game','index'])fs.writeFileSync('releases/'+file+'.html',v+sound+zones+read('road.js')+'\n'+artAtlas+'\n'+pilotScript+'\n'+read('island.js')+read('powers.js')+race+'</script></body></html>');
