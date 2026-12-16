const prices=[0,150,360,220,280];
const reviveCost=50;
const goalStars=()=>[22,32,44,55,66][stage],goalClean=()=>4+stage;
let journey={open:0,wallet:0,owned:[0],records:[],medals:[]};
function owns(i){return journey.owned.includes(i)}
function persist(){
 save('Journey1',JSON.stringify(journey));
 if(pref('Journey1','')!==JSON.stringify(journey))$('#saveWarn').hidden=false
}
function pilotLegacyGrades(j){
 if(!j||!Array.isArray(j.medals)||j.medals.length>5)return null;
 const grade=Array.from({length:5},(_,i)=>j.medals[i]??0);
 if(grade.some(n=>!Number.isInteger(n)||n<0||n>3)||!grade.some(Boolean))return null;
 const count=grade.filter(Boolean).length;
 if(grade.some((n,i)=>i<count?!n:!!n)||j.open!==Math.min(4,count))return null;
 return grade
}
function pilotImportGrades(j){
 const grades=pilotLegacyGrades(j);
 if(!pilotIsLocal||pilotLabMode||!grades||pref('LegacyMedals2','')==='1')return false;
 journey.medals=grades.map((n,i)=>max(n,journey.medals[i]||0));
 journey.open=max(journey.open,min(4,journey.medals.filter(Boolean).length));
 persist();save('LegacyMedals2','1');return true
}
function initJourney(){
 $('#paceNotes').insertAdjacentHTML('beforeend','<span id="shoal"><i></i><b id="catchText"></b></span>');
 $('#buffs').insertAdjacentHTML('beforeend','<span id="routeStatus" hidden></span>');
 $('#mixers').insertAdjacentHTML('beforebegin','<button id="revive" hidden></button>');
 $('#revive').onclick=revive;
 document.body.insertAdjacentHTML('beforeend','<small id="saveWarn" hidden>浏览器未能保存进度</small><dialog id="atlas"><button id="closeAtlas">返回</button><h2></h2><div id="pages"></div></dialog>');
 try{
  const j=JSON.parse(pref('Journey1','null'));
  if(j&&Number.isInteger(j.open)&&j.open>=0&&j.open<5&&Number.isSafeInteger(j.wallet)&&j.wallet>=0&&Array.isArray(j.owned)&&j.owned.includes(0)&&Array.isArray(j.records)&&Array.isArray(j.medals))journey=j
 }catch{}
 try{if(pilotIsLocal&&!pilotLabMode)pilotImportGrades(JSON.parse(localStorage.getItem('coastJourney1')||'null'))}catch{}
 stage=0;best=journey.records;
 if(localPlay){journey.open=levels.length-1;journey.owned=palettes.map((_,i)=>i);journey.wallet=200}
 const chosen=+pref('Form',0);
 defaultForm=form=owns(chosen)&&prices[chosen]!=null?chosen:0;
 $('#stages').innerHTML='<button id="mapButton"></button>';
 $('#mapButton').onclick=()=>openBook(true);
 $('#style').onclick=()=>openBook(false);
 $('#closeAtlas').onclick=()=>$('#atlas').close()
}
function pilotRecord(){
 if(!pilotInfo())return best;
 const key=pilotId==='cow'?'cow':'titan:'+titanTier()+':'+titanSelectedTune();
 journey.pilotRecords=journey.pilotRecords&&typeof journey.pilotRecords==='object'&&!Array.isArray(journey.pilotRecords)?journey.pilotRecords:{};
 if(!Array.isArray(journey.pilotRecords[key]))journey.pilotRecords[key]=[];
 return journey.pilotRecords[key]
}
function refreshMenu(){
 $('#mapButton').textContent='地图　'+(stage+1)+' / 5　'+levels[stage]+'　›';
 $('#record').textContent=(localPlay?'本地练习 · 不存纪录 · ':'')+tracks[stage].dist+' 米 · 积分 '+journey.wallet+' · '+(pilotInfo()?'这套配置最佳 ':'最佳 ')+(pilotRecord()[stage]||0)+' 分';
 $('#menu p').textContent='连续避障 '+goalClean()+' 次　 ·　收集 '+goalStars()+' 枚星章';
 style()
}
function openBook(map){
 const dlg=$('#atlas'),page=$('#pages');
 $('#atlas h2').textContent=map?'环岛路线':'形态馆　'+journey.wallet+' 积分';
 page.className=map?'island':'closet';
 page.innerHTML=map?`<svg viewBox="0 0 340 400" preserveAspectRatio="none">
 <path fill="#82d9e7" d="M0 0H340V400H0Z"/>
 <path fill="#76c995" stroke="#ffe4a6" stroke-width="9" d="M-6 29Q106 -10 201 44T315 146L240 182Q152 216 61 151L-8 184M-9 218Q59 174 113 223T254 239Q359 229 329 349L287 410H-9"/>
 <path fill="#3d9d83" d="M-5 99L35 31 90 98 147 8 223 116Z"/><path fill="white" d="M112 63L147 8 181 59 151 48 140 61 131 49Z"/>
 <path d="M45 350C150 390 312 335 254 278S90 260 80 204 278 209 260 134 127 131 101 76Q80 20 294 22" stroke="#26526a" stroke-width="10" fill="none"/>
 <path d="M45 350C150 390 312 335 254 278S90 260 80 204 278 209 260 134 127 131 101 76Q80 20 294 22" stroke="#fff2ca" stroke-width="3" stroke-dasharray="6 5" fill="none"/>
 </svg><small>更多区域 · 敬请期待</small>`:'';
 const slots=[[23,87],[74,70],[24,51],[74,34],[30,19]];
 (map?levels:palettes).forEach((item,i)=>{
  let b=document.createElement('button');
  if(map){
   b.style.left=slots[i][0]+'%';b.style.top=slots[i][1]+'%';b.disabled=i>journey.open;
   b.textContent=(b.disabled?'🔒 ':journey.medals[i]?'✓ ':i+1+' ')+item;
   b.classList.toggle('current',i===stage);
   b.onclick=()=>{stage=i;dlg.close();menu()}
  }else{
   b.disabled=!owns(i)&&journey.wallet<prices[i];
   b.style.borderLeftColor='#'+item[1].toString(16).padStart(6,'0');
   b.innerHTML='<strong>'+item[0]+'</strong>　'+(owns(i)?i===form?'使用中':'选择':'解锁 · '+prices[i]+' 积分')+'<small>'+abilities[i][1]+'</small>';
   b.onclick=()=>{
    if(!owns(i)){if(journey.wallet<prices[i])return;journey.wallet-=prices[i];journey.owned.push(i);persist()}
    defaultForm=form=i;dlg.close();refreshMenu()
   }
  }
  page.append(b)
 });
 if(!dlg.open)dlg.showModal()
}
function results(mode){
 const win=mode==='win',paused=mode==='pause',a=maxClean>=goalClean(),b=coins>=goalStars(),oldTitan=titanProgress().unlocked;
 let earned=0;
 if(win&&!pilotLabMode){
  earned=100+Number(a)*40+Number(b)*40+routeCredit;
  journey.wallet+=earned;journey.open=max(journey.open,min(4,stage+1));
  journey.medals[stage]=max(journey.medals[stage]||0,1+Number(a)+Number(b));
  const record=pilotRecord();newRecord=points>(record[stage]||0);record[stage]=max(points,record[stage]||0);persist()
 }
 $('#mixers').hidden=!paused;
 const retry=$('#revive'),balance=journey.wallet;
 retry.hidden=mode!=='fail';
 retry.disabled=balance<reviveCost;
 retry.textContent=(retry.disabled?'积分不足':'原地复活')+' · '+reviveCost+' 积分';
 $('#stars').textContent=win?'★'.repeat(1+Number(a)+Number(b)):levels[stage];
 $('#panel h2').textContent=paused?'已暂停':win?(pilotLabMode?'练习结束 · 成绩未保存':'抵达终点　+'+earned+' 积分'):crashName?'致命碰撞 · '+crashName:'挑战失败';
 $('#panel p').innerHTML=(paused?levels[stage]:win?(pilotLabBridge?'固定样本 · '+pilotLabBegin+'→'+pilotLabEnd+' 米':stage<4?'下一站　'+levels[stage+1]:'五区通关 · 新路线敬请期待'):'矮路障和擦边只减速，护盾可挡一次致命碰撞')+
 '<br>'+floor(travel)+' 米　'+points+' 分　'+elapsed.toFixed(1)+' 秒<br>'+(a?'✓ ':'○ ')+'连续避障 '+maxClean+'/'+goalClean()+'　'+(b?'✓ ':'○ ')+'星章 '+coins+'/'+goalStars()+'<br><small>'+
 (pilotLabMode?'练习不会写入出场积分、成就或个人纪录':mode==='fail'?'形态积分余额 '+balance+' · 复活后保护 3 秒':'通关 100 · 挑战各 40 · 专线 +'+routeCredit+' 积分')+'</small>';
 $('#again').hidden=!win&&!paused;$('#next').textContent=paused?'继续':win?(stage<4?'下一站':'回到地图'):'重新挑战';
 if(!pilotLabBridge){
  const record=tideRecord();
  $('#panel p').insertAdjacentHTML('beforeend','<small class="tideSummary">'+(paused?'奶鹕送鱼 · 每 10 星衔 1 尾，完美避障加 5 星进度<br>按箭头转弯，平骑交鱼，腾空翻倍至 ×4<br>撞击或漏转会丢鱼 · 终点自动交付':'交鱼 '+tide.banks+' 次 · 贡献 '+tide.haul+' 分 · 四倍 '+tide.chains+' 次'+(record?'<br>本图完赛送鱼纪录 '+record+' 分':''))+'</small>')
 }
 if(win&&!pilotLabMode)$('#panel p').insertAdjacentHTML('beforeend',pilotWinNote(oldTitan));
 sfx(paused?'pause':win?'finish':'fail')
}
