// The two extra riders' complete sound bank shares the transform take's
// verified resource. One in-flight job, retryable even if offline on first use.
let pilotAudioJob;
async function loadPilotAudio(){
 const source=window.veloAssets;
 if(!source||duoBgmData.clip)return;
 if(!pilotAudioJob){
  pilotAudioJob=source.readSoundPack().then(text=>{
   const bank=JSON.parse(text);
   for(const id of ['native','music',...Object.keys(pilotVoiceBank)]){
    if(!bank[id]||typeof bank[id]!=='string')throw Error('音频包不完整')
   }
   clips[1]=bank.native;duoBgmData.clip=bank.music;
   for(const [id,info] of Object.entries(pilotVoiceBank))info.clip=bank[id]
  }).finally(()=>{pilotAudioJob=null})
 }
 return pilotAudioJob
}
if(window.veloAssets){
 const source=window.veloAssets,read=source.audio.bind(source);
 source.readSoundPack=()=>read(1);
 source.audio=async id=>{
  if(id!==1)return read(id);
  await loadPilotAudio();return clips[1]
 }
}
