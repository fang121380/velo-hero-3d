// Online-only adapter. The standalone offline HTML never includes this code.
;(()=>{
 const assets=window.veloAssets;
 if(!assets)return;
 const begin=start,showBook=openBook,advance=$('#next').onclick,originalClip=clip;
 let selected=0,selection=0,currentBlob=assets.initialMap;
 delete assets.initialMap;
 function installMap(index,body){
  selected=index;currentBlob=body;
  BLENDER_ART_GZIP.fill('');BLENDER_ART_GZIP[index]=body;
  if(artWanted===index&&!artStage){artWanted=-1;forcePaint=true}
 }
 installMap(0,currentBlob);
 // Keep medals/unlocks/saves, but always enter the online menu with its warm map.
 stage=0;menu();
 const loading=document.createElement('section');loading.id='stageDownload';loading.hidden=true;
 loading.innerHTML='<style>#stageDownload{position:fixed;z-index:190;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(290px,90vw);box-sizing:border-box;padding:9px 13px;background:#09213aef;color:white;text-align:center;border:1px solid #ffffff4d;border-radius:12px;font:14px system-ui;line-height:1.5}#stageDownload[hidden]{display:none}#stageDownload progress{width:100%;margin:0}#stageDownload button{margin:4px 3px 0;padding:4px 10px;font:inherit;border:0;border-radius:6px;background:#ffda61;color:#102033}</style><div role="status" aria-live="polite"></div><progress max="1"></progress><button type="button" hidden>重试</button><button type="button">返回</button>';
 document.body.append(loading);
 const [message,bar,retry,close]=loading.querySelectorAll('div,progress,button');
 function cancel(){
  selection++;loading.hidden=true;assets.cancelSelected();
 }
 close.onclick=()=>{pilotLabBridge=0;cancel()};
 async function select(index,play){
  if(index>journey.open||graphicsLost||!['home','win','fail'].includes(state))return;
  const ticket=++selection,from=state;
  if(index===selected&&currentBlob){
   loading.hidden=true;stage=index;if(play)start();else menu();return
  }
  loading.hidden=false;bar.hidden=false;bar.value=0;
  retry.hidden=true;message.textContent='正在准备 · '+levels[index];
  retry.onclick=()=>select(index,play);
  try{
   const body=await assets.selectMap(index,(got,total)=>{
    if(ticket!==selection)return;
    bar.value=total?got/total:0;message.textContent='下载 '+levels[index]+' · '+Math.floor(100*bar.value)+'%';
   });
   if(ticket!==selection||state!==from||graphicsLost)return;
   installMap(index,body);stage=index;loading.hidden=true;
   if(play)start();else menu()
  }catch(error){
   if(ticket!==selection||error?.name==='AbortError')return;
   bar.hidden=true;retry.hidden=false;
   message.textContent='暂时无法加载 '+levels[index]+'，当前地图仍可玩'
  }
 }
 openBook=function(map){
  showBook(map);
  if(!map)return;
  for(const [i,b] of [...$('#pages').querySelectorAll('button')].entries()){
   if(b.disabled)continue;
   assets.mapStatus(i).then(ok=>{
    if(b.isConnected)b.textContent+=ok?' · 已缓存':' · 未下载'
   }).catch(()=>{});
   b.onclick=()=>{$('#atlas').close();void select(i,false)}
  }
 };
 if(pilotLabMode)window.veloPilotMap=index=>select(index,true);
 start=function(){
  cancel();
  if(stage!==selected){void select(stage,true);return}
  begin();
  if(state==='play')assets.afterFirstRace()
 };
 $('#start').onclick=$('#again').onclick=start;
 $('#next').onclick=function(e){
  if(!graphicsLost&&state==='win'&&stage<4&&!pilotLabBridge){void select(stage+1,true);return}
  return advance.call(this,e)
 };
 const audioWait=new Map();
 clip=function(id){
  if(clips[id])return originalClip(id);
  if(!audioWait.has(id)){
   const job=assets.audio(id).then(body=>{
    clips[id]=body;return originalClip(id)
   }).finally(()=>audioWait.delete(id));
   audioWait.set(id,job)
  }
  return audioWait.get(id)
 };
})();
