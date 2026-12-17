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
 loading.innerHTML=`<style>
 #stageDownload{position:fixed;z-index:190;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);width:min(345px,92vw);box-sizing:border-box;padding:11px 15px;background:#092943f5;color:#f6fbfd;text-align:center;border:1px solid #9fd9df69;border-radius:16px;box-shadow:0 5px 22px #09294355;font:600 14px/1.5 system-ui}
 #stageDownload[hidden]{display:none}
 #stageDownload progress{width:100%;margin:5px 0 0;accent-color:#ffd052}
 #stageDownload button{margin:6px 3px 0;padding:6px 18px;min-height:40px;font:inherit;border:0;border-radius:10px;background:#ffda61;color:#102033}
 #stageDownload button:last-child{color:#e6fcff;background:#23516b}
 #pages button .mapCache{position:static;display:block;padding:0;background:none;font:500 11px/1.4 system-ui;color:inherit;opacity:.9}
 </style><div role="status" aria-live="polite"></div><progress aria-label="地图下载进度" max="1"></progress><button type="button" hidden>重试</button><button type="button">返回</button>`;
 document.body.append(loading);
 const [message,bar,retry,close]=loading.querySelectorAll('div,progress,button');
 function cancel(){
  selection++;loading.hidden=true;assets.cancelSelected();
 }
 close.onclick=()=>{pilotLabBridge=0;cancel()};
 $('#back').addEventListener('click',cancel);
 async function select(index,play){
  if(index>journey.open||graphicsLost||!['home','win','fail'].includes(state))return;
  const ticket=++selection,from=state;
  const stale=()=>{
   if(ticket!==selection)return true;
   if(state===from&&!graphicsLost)return false;
   cancel();return true
  };
  if(index===selected&&currentBlob){
   cancel();stage=index;if(play)start();else menu();return
  }
  loading.hidden=false;bar.hidden=false;bar.value=0;
  retry.hidden=true;message.textContent='正在准备 · '+levels[index];
  retry.onclick=()=>select(index,play);
  try{
   const body=await assets.selectMap(index,(got,total)=>{
    if(stale())return;
    bar.value=total?got/total:0;message.textContent='下载 '+levels[index]+' · '+Math.floor(100*bar.value)+'%';
   });
   if(stale())return;
   installMap(index,body);stage=index;loading.hidden=true;
   if(play)start();else menu()
  }catch(error){
   if(stale())return;
   bar.hidden=true;retry.hidden=false;
   message.textContent=levels[index]+(error?.message==='下载超时'?'下载超时':'暂时无法加载')+'，当前地图仍可玩'
  }
 }
 openBook=function(map){
  if(!loading.hidden)cancel();
  showBook(map);
  if(!map)return;
  for(const [i,b] of [...$('#pages').querySelectorAll('button')].entries()){
   if(b.disabled)continue;
   assets.mapStatus(i).then(ok=>{
    if(!b.isConnected)return;
    const label=document.createElement('small');label.className='mapCache';
    label.textContent=ok?'已缓存':'未下载';b.append(label)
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
  if(!graphicsLost&&state==='win'&&stage<4&&!pilotLabBridge&&(typeof expedition==='undefined'||!expedition.active)){void select(stage+1,true);return}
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
