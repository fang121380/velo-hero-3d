// Embedded (base64) BGM & dialogue banks. Every key accepts an array of takes.
const soundtrack={menu:[],cruise:[],fast:[],extreme:[],danger:[],finish:[],fail:[],record:[]};
const dialogue={start:[],jump:[],duck:[],crash:[],shield:[],boost:[],combo:[],danger:[],finish:[],fail:[],record:[]};
// Public boot keeps the original same-origin save; drills remain standalone-only.
const pilotIsLocal=!globalThis.veloPublicRelease&&(location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname));
const pilotLabMode=pilotIsLocal&&new URLSearchParams(location.search).get('lab')==='1';
const localPlay=pilotLabMode; // old shape/map conveniences are practice-only
const slot=pilotLabMode?'coastRiderLab:':pilotIsLocal?'coastRiderCareer:':'coast';
const practicePrefs=new Map();
const pref=(key,d)=>{try{return (pilotLabMode?practicePrefs.get(key):localStorage.getItem(slot+key))??d}catch{return d}},
 save=(key,val)=>{try{if(pilotLabMode)practicePrefs.set(key,String(val));else localStorage.setItem(slot+key,val)}catch{}};
let muted=pref('Mute','0')==='1',audio,master,soundBus,musicBus,samples,wind,roadBed,weatherBed,bedTime=0,spokeTime=0;
let trackNode=null,trackName='',voiceUntil=0,musicTier=0,decoded=new Map(),voicePending=false;
function gainNode(to,level=1){
 let g=audio.createGain();g.gain.value=level;g.connect(to);return g
}
function steerGain(g,value,lag=.035){g.gain.setTargetAtTime(value,audio.currentTime,lag)}
function applyVolume(){
 $('#mute').textContent=muted?'声音关':'声音开';$('#mute').setAttribute('aria-pressed',String(!muted));
 if(!audio)return;
 steerGain(master,muted||document.hidden?0:.86,.014);steerGain(soundBus,(+$('#fxvol').value/100)**1.35);
 steerGain(musicBus,state==='pause'||document.hidden?0:(+$('#bgvol').value/100)**1.35*(state==='home'?.39:.61))
}
for(let id of ['fxvol','bgvol']){
 let el=$('#'+id);el.value=pref(id,el.value);
 el.oninput=()=>{save(id,el.value);applyVolume()};
 el.onchange=()=>{if(id==='fxvol')sfx('coin',1)}
}
function noiseNode(type,hz,q,level=0,dest=soundBus){
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=gainNode(dest,level);
 src.buffer=samples;src.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=q;
 src.connect(filter).connect(amp);return {src,filter,amp}
}
function enableSound(){
 if(muted||document.hidden)return;
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   master=gainNode(audio.destination,0);musicBus=gainNode(master,0);
   const comp=audio.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=5;comp.knee.value=10;comp.attack.value=.004;comp.release.value=.15;comp.connect(master);
   soundBus=gainNode(comp);
   samples=audio.createBuffer(2,audio.sampleRate*2,audio.sampleRate);
   for(let i=0;i<2;i++){let a=samples.getChannelData(i);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1}
   wind=noiseNode('lowpass',380,.1);roadBed=noiseNode('bandpass',580,.64);weatherBed=noiseNode('highpass',2700,.3);
   [wind,roadBed,weatherBed].forEach((n,i)=>n.src.start(0,.387*i));applyVolume()
  }
  if(audio.state!=='running')audio.resume().catch(()=>{})
 }catch{}
}
for(let type of ['keydown','pointerdown','touchend','click'])addEventListener(type,enableSound,{capture:true,passive:true});
$('#mute').onclick=()=>{muted=!muted;save('Mute',+muted);if(!muted){enableSound();sfx('coin',3)}applyVolume()};
applyVolume();
function ping(f,h,d,g=.06,delay=0,w='sine',attack=.005){
 let t=audio.currentTime+delay,o=audio.createOscillator(),a=gainNode(soundBus,0);
 o.type=w;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(h,t+d);
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+attack);a.gain.exponentialRampToValueAtTime(.00005,t+d);
 o.connect(a);o.start(t);o.stop(t+d+.01)
}
function sweep(h,l,d,g,delay=0,q=.72,pan=0,attack=.012){
 let dest=soundBus;
 if(pan&&audio.createStereoPanner){dest=audio.createStereoPanner();dest.pan.value=pan;dest.connect(soundBus)}
 let {src,amp,filter}=noiseNode('bandpass',h,q,0,dest),t=audio.currentTime+delay;
 filter.frequency.setValueAtTime(h,t);filter.frequency.exponentialRampToValueAtTime(l,t+d);
 amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+attack);amp.gain.exponentialRampToValueAtTime(.00005,t+d);
 src.start(t,Math.random());src.stop(t+d+.005)
}
function bell(f,d,g,t=0){
 ping(f,f*.997,d,g,t);ping(2.012*f,2*f,d*.58,g*.26,t);ping(f*1.501,f*1.5,d*.77,g*.22,t+.011)
}
function chord(notes,beat=.08,g=.09){notes.forEach((n,i)=>bell(n,.46,g,i*beat))}
let impactUntil=0;
function impactSound(type,heavy){
 const t=audio.currentTime;
 impactUntil=t+(heavy?.38:.24);
 // Leave a brief plateau on the bass and midrange so the strike carries on small speakers.
 function thump(freq,end,level,hold,tail,delay,wave){
  const o=audio.createOscillator(),amp=gainNode(soundBus,0),at=t+delay;
  o.type=wave;
  o.frequency.setValueAtTime(freq,at);
  o.frequency.exponentialRampToValueAtTime(end,at+.087);
  o.frequency.exponentialRampToValueAtTime(end*.73,at+tail);
  amp.gain.setValueAtTime(0,at);
  amp.gain.linearRampToValueAtTime(level,at+.002);
  amp.gain.linearRampToValueAtTime(level*.72,at+hold);
  amp.gain.exponentialRampToValueAtTime(.0001,at+tail);
  o.connect(amp);o.start(at);o.stop(at+tail+.01)
 }
 thump(164,62,.78,.071,heavy?.63:.42,0,'sine');
 thump(410,143,.42,.042,.26,.004,'triangle');
 thump(248,89,heavy?.56:.35,.04,.34,.096,'triangle');
 sweep(3400,520,.21,.92,0,.75,0,.001);
 sweep(1150,124,.52,.88,.009,.6,0,.003);
 if(heavy)sweep(2200,165,.56,.66,.112,1,0,.002);
 if(type==='pool')sweep(740,3900,.62,.56,.032,.48,0,.065);
 else if(type==='edge'||type==='car'||type==='truck')sweep(3800,560,.44,.46,.03,1.4,sideHit*.46,.008);
 else for(let i=0;i<3;i++)ping(610-i*116,147,.19,.16,.037+i*.039,'triangle',.002)
}
function sfx(id,value=0){
 if(muted||!audio||document.hidden)return;
 if(audio.currentTime<impactUntil&&['coin','combo','land','skid','move'].includes(id))return;
 if(dialogue[id]?.length)speak(id);
 switch(id){
 case 'start':sweep(270,1600,.53,.22);chord([392,587.33,784],.068);break;
 case 'move':sweep(1560,330,.19,.16,0,.78,value*.69,.025);ping(178,113,.081,.028);break;
 case 'warnUp':ping(494,587,.11,.087,0,'triangle');ping(740,988,.16,.099,.069,'triangle');break;
 case 'warnLow':ping(659,523,.11,.096,0,'triangle');ping(415,247,.18,.114,.069,'triangle');break;
 case 'jump':sweep(380,2400,.42,.28,0,.8,0,.042);ping(193,622,.285,.078,0,'triangle',.024);break;
 case 'fire':sweep(4200,80,.55,.58);ping(190,42,.43,.28,0,'triangle');break;
 case 'skid':
 case 'duck':sweep(1800,160,.33,.25,0,.91);ping(284,78,.21,.08);break;
 case 'drop':sweep(1700,270,.15,.39);break;
 case 'land':ping(130,41,.177,.19);sweep(520,160,.128,.39);sweep(2250,520,.11,.16,.026);break;
 case 'coin':{let f=[784,880,988,1175,1319][(value-1)%5];bell(f,.18,.067);bell(f*1.5,.14,.024,.048);break}
 case 'combo':chord([988,1319,1568],.046,.048);break;
 case 'perfect':bell(1320,.32,.052);bell(1760,.28,.041,.062);break;
 case 'shield':sweep(800,3900,.45,.08);chord([659.25,988,1318.5],.068,.074);break;
 case 'break':
  impactSound('shield',false);
  ping(155,48,.22,.5,0,'triangle',.002);
  sweep(2500,380,.12,.45,0,.8,0,.002);
  sweep(5100,920,.3,.29);
  for(let i=0;i<5;i++)ping(1200+Math.random()*1400,420+i*64,.21,.048,i*.025);
  break;
 case 'magnet':for(let i=0;i<4;i++)ping(392+i*97,784+i*194,.21,.057,i*.058);break;
 case 'med':chord([523,659,784,1046],.065,.073);break;
 case 'boost':sweep(140,2160,.95,.47,0,.7,0,.15);ping(65,310,.92,.14,0,'triangle',.088);chord([440,660,880],.11,.056);break;
 case 'expire':bell(784,.18,.034);bell(523,.23,.04,.08);break;
 case 'smashHit':case 'crash':impactSound(value,id==='smashHit');break;
 case 'danger':for(let t of [0,.23])ping(121,62,.21,.18,t);break;
 case 'sector':chord([523,784,1046],.09,.063);break;
 case 'record':case 'finish':chord([523,659,784,1046,1319,1568],.096,.106);break;
 case 'fail':for(let i=0;i<3;i++)ping([392,329,262][i],[370,311,131][i],.6,.128,.16*i,'triangle');break;
 case 'resume':bell(659,.19,.05);bell(880,.23,.06,.063);break;
 case 'pause':bell(523,.21,.048);break;
 }
}
function decodeClip(bank){
 let data=bank[Math.floor(Math.random()*bank.length)];
 if(!decoded.has(data))decoded.set(data,audio.decodeAudioData(Uint8Array.from(atob(data.split(',').pop()),c=>c.charCodeAt(0)).buffer));
 return decoded.get(data)
}
async function speak(id){
 if(voicePending||audio.currentTime<voiceUntil)return;
 voicePending=true;let mode=state;
 try{
  let buffer=await decodeClip(dialogue[id]);if(state!==mode||muted)return;
  let s=audio.createBufferSource();s.buffer=buffer;s.connect(soundBus);s.start();
  voiceUntil=audio.currentTime+buffer.duration+.25;applyVolume();s.onended=()=>{voiceUntil=audio.currentTime+.42;steerGain(musicBus,(+$('#bgvol').value/100)**1.35*.68,.19)}
 }catch{}finally{voicePending=false}
}
async function musicChange(key){
 if(!soundtrack[key].length)key=soundtrack.cruise.length?'cruise':'';
 if(key===trackName)return;
 trackName=key;const old=trackNode;trackNode=null;
 if(old){steerGain(old.g,0,.3);old.s.stop(audio.currentTime+1.6)}
 if(!key)return;
 try{
  const buffer=await decodeClip(soundtrack[key]);if(key!==trackName||trackNode)return;
  let s=audio.createBufferSource(),g=gainNode(musicBus,0);s.buffer=buffer;s.loop=!['finish','fail','record'].includes(key);s.connect(g);s.start();
  steerGain(g,1,.35);trackNode={s,g}
 }catch{}
}
function engineAudio(){
 if(!audio||!wind)return;
 let now=audio.currentTime,dt=now-bedTime;if(dt<.032)return;bedTime=now;
 let moving=state==='play'&&!muted&&!document.hidden,fast=clamp(roadSpeed()/76),gust=.87+.13*sin(clock*3.8);
 steerGain(wind.amp,moving?(.077+.22*fast+.082*rush)*gust:0,.08);
 wind.filter.frequency.setTargetAtTime(240+710*fast+240*rush,now,.12);
 roadBed.filter.frequency.setTargetAtTime(220+fast*610,now,.08);
 steerGain(roadBed.amp,moving&&!jumping?(.043+.077*fast)*(.87+.13*sin(frontTurn)) :0,.034);
 steerGain(weatherBed.amp,moving&&zone===5?.026:0,.23);
 if(moving&&!jumping&&now>spokeTime){
  spokeTime=now+.24/(.99+fast*3.4);sweep(1800,460,.047,.032);ping(323,219,.034,.012)
 }
 let speed=roadSpeed()*3.6;
 if(speed>150)musicTier=2;else if(speed<142&&speed>90)musicTier=1;else if(speed<83)musicTier=0;
 if(state==='pause'||document.hidden){steerGain(musicBus,0);return}
 if(!muted)musicChange(state==='home'?'menu':state==='win'||state==='fail'?(newRecord?'record':state==='win'?'finish':'fail'):life===1?'danger':['cruise','fast','extreme'][musicTier])
}
