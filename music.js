function clip(id){
 if(!decoded.has(id))decoded.set(id,audio.decodeAudioData(Uint8Array.from(atob(clips[id]),c=>c.charCodeAt(0)).buffer));
 return decoded.get(id)
}
let takeID=0,lastLine=-9,lineNode,softUntil=0;
function lowerFor(seconds){softUntil=max(softUntil,audio.currentTime+seconds)}
function playTake(id,value){
 const t=audio.currentTime;
 if(id==='turnLeft'||id==='turnRight'){
  let dir=id==='turnLeft'?-1:1;
  sweep(2700,600,.31,.23,0,.9,dir*.84);
  for(let j=0;j<2;j++)ping(dir<0?622:784,dir<0?466:988,.19,.13,j*.112,'triangle');lowerFor(.65)
 }
 if(id==='warnUp'||id==='warnLow')lowerFor(.5);
 if(id==='transform'||id==='skill'){sweep(270,3400,.46,.26);chord([392,494,587,784].map(f=>f*(1+value*.083)),.053,.065)}
 if(id==='double'){sweep(500,3000,.36,.23);ping(370,945,.25,.096,0,'triangle')}
 if(['pause','start','finish','record','fail'].includes(id)){takeID++;if(lineNode){lineNode.stop();lineNode=null}voiceUntil=softUntil=0;lastLine=-9}
 let take;
 if(id==='start'){[0,1,3].forEach(k=>clip(k).catch(()=>{}));take=[1,12.13,.53,.58]}
 if(id==='jump')take=[1,2.21,.59,1.05];
 if(id==='double')take=[1,5.58,.58,1.15];
 if(id==='combo')take=[1,7.96,.71,.95];
 if(id==='med')take=[1,9.56,.67,1];
 if(id==='shield')take=[1,4.39,.51,1.1];
 if(id==='boost')take=[1,10.54,.63,1.2];
 if(id==='transform')take=[3,1.57,1.41,.155];
 if(id==='skill')take=[3,5.51,1.92,.16];
 if(id==='crash'&&life>0&&t-lastLine>4)take=life===1?[0,26.38,1.88,.45]:[0,4.52,2.65,.45];
 if((id==='fail'||id==='record')&&!life)take=[0,28.32,2.99,.45];
 if(id==='finish'||id==='record'&&life)take=[3,1.56,7.82,.23];
 if(!take||t<voiceUntil||atCorner()&&id!=='crash')return;
 let [k,start,duration,gain]=take;
 let token=++takeID;voiceUntil=t+duration+.16;
 if(k===0)lastLine=t;
 clip(k).then(buffer=>{
  if(token!==takeID||muted||state==='pause')return;
  let s=audio.createBufferSource(),a=gainNode(soundBus,0),now=audio.currentTime;
  lineNode=s;s.buffer=buffer;s.connect(a);
  a.gain.setValueAtTime(0,now);a.gain.linearRampToValueAtTime(gain,now+.014);
  a.gain.setValueAtTime(gain,now+duration-min(.16,duration*.18));a.gain.linearRampToValueAtTime(0,now+duration);
  s.start(now,start,duration);lowerFor(duration)
 }).catch(()=>{})
}
let cueLoading=false;
function syncMusic(){
 let t=audio.currentTime;
 let mode=state==='home'?'menu':state==='win'||state==='fail'?'end':'race';
 let ducked=t<softUntil;
 let gain=(+$('#bgvol').value/100)**1.35*(ducked?.132:mode==='end'?.21:mode==='menu'?.39:.61);
 steerGain(musicBus,gain,ducked?.026:.23);
 if(mode!==trackName&&!cueLoading){
  trackName=mode;
  if(trackNode){let old=trackNode;steerGain(old.g,0,.19);old.s.stop(t+1);trackNode=null}
  if(mode==='end')return;
  cueLoading=true;
  clip(2).then(buffer=>{
   let s=audio.createBufferSource(),g=gainNode(musicBus,0);
   s.buffer=buffer;s.loop=true;s.loopStart=mode==='menu'?1.48:.04;s.loopEnd=mode==='menu'?12.02:60.15;
   s.connect(g);s.start(0,mode==='menu'?1.48:0);steerGain(g,.52,.23);trackNode={s,g}
  }).catch(()=>{}).finally(()=>cueLoading=false)
 }
 if(trackNode)trackNode.s.playbackRate.setTargetAtTime(mode==='menu'?1:life===1?1.045:1+musicTier*.016,t,1.2)
}
