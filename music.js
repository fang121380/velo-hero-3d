function clip(id){
 if(!decoded.has(id)){
  let bytes;
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(clips[id]);
  else{let raw=atob(clips[id]);bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)}
  decoded.set(id,audio.decodeAudioData(bytes.buffer))
 }
 return decoded.get(id)
}
let takeID=0,lineNode=null;
function stopTake(){
 takeID++;voiceUntil=0;
 if(lineNode){lineNode.stop();lineNode=null}
}
function playTake(id,value){
 const t=audio.currentTime;
 if(id==='turnLeft'||id==='turnRight'){
  let dir=id==='turnLeft'?-1:1;
  sweep(2700,600,.31,.23,0,.9,dir*.84);
  for(let j=0;j<2;j++)ping(dir<0?622:784,dir<0?466:988,.19,.13,j*.112,'triangle')
 }
 if(id==='transform'||id==='skill'){sweep(270,3400,.46,.26);chord([392,494,587,784].map(f=>f*(1+value*.083)),.053,.065)}
 if(id==='double'){sweep(500,3000,.36,.23);ping(370,945,.25,.096,0,'triangle')}
 if(['pause','finish','record','fail'].includes(id))stopTake();
 let take;
 if(id==='start')[0,1,3].forEach(k=>clip(k).catch(()=>{}));
 if(['jump','double','duck','drop'].includes(id)&&t>=voiceUntil)take=[3,2.06,.82,.21];
 if(id==='transform'||id==='skill')take=[1,2.17,.78,1.25];
 if((id==='fail'||id==='record')&&!life)take=[0,0,null,.53];
 if(!take)return;
 if(lineNode){lineNode.stop();lineNode=null}
 let [k,start,duration,gain]=take;
 let token=++takeID;voiceUntil=duration===null?Infinity:t+duration+.16;
 clip(k).then(buffer=>{
  if(token!==takeID||muted||state==='pause')return;
  let s=audio.createBufferSource(),a=gainNode(soundBus,0),now=audio.currentTime;
  lineNode=s;s.buffer=buffer;s.connect(a);
  s.onended=()=>{if(lineNode===s)lineNode=null};
  if(duration===null){
   voiceUntil=now+buffer.duration;
   a.gain.value=gain;s.start(now);return
  }
  a.gain.setValueAtTime(0,now);a.gain.linearRampToValueAtTime(gain,now+.014);
  a.gain.setValueAtTime(gain,now+duration-min(.16,duration*.18));a.gain.linearRampToValueAtTime(0,now+duration);
  s.start(now,start,duration)
 }).catch(()=>{})
}
let cueLoading=false;
function syncMusic(){
 let t=audio.currentTime;
 let mode=state==='home'?'menu':state==='win'||state==='fail'?'end':'race';
 let gain=(+$('#bgvol').value/100)**1.35*(mode==='menu'?.39:.61);
 if(t<impactUntil)gain*=.27;
 if(Math.abs(musicBus.gain.value-gain)>.0001)steerGain(musicBus,gain,.06);
 if(mode!==trackName&&!cueLoading){
  trackName=mode;
  if(trackNode){let old=trackNode;steerGain(old.g,0,.19);old.s.stop(t+1);trackNode=null}
  if(mode==='end')return;
  cueLoading=true;
  clip(2).then(buffer=>{
   let s=audio.createBufferSource(),g=gainNode(musicBus,0);
   s.buffer=buffer;s.loop=mode==='race';s.loopEnd=buffer.duration;
   s.connect(g);s.start(0);steerGain(g,.52,.23);trackNode={s,g}
  }).catch(()=>{}).finally(()=>cueLoading=false)
 }
}
