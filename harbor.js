const gameIcons={
 book:'M3 4h13v16H3zM7 4v16M10 8h3M19 5h2v14h-2',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2L12 13v1M12 17v.2',
 route:'M4 16a3 3 0 1 0 .1 0M17 3a3 3 0 1 0 .1 0M8 19h9a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h6',
 fish:'M2 12Q9 2 17 10L22 6v12l-5-4Q9 22 2 12ZM7 11h.4',
 wave:'M2 10Q8 12 11 6Q15 0 21 8Q15 6 16 12Q17 16 22 15M2 16q5-3 10 0t10 0M2 20q5-3 10 0t10 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
 parcel:'M3 7l9-4 9 4v11l-9 4-9-4ZM3 7l9 4 9-4M12 11v11M8 5l9 4v5',
 gust:'M2 9h11a3 3 0 1 0-3-3M5 13h14a3 3 0 1 0-2-5M2 17h11a2 2 0 1 1-2 2',
 lamp:'M7 20l2-10h6l2 10M6 10h12M8 10V6h8v4M6 6l6-4 6 4M2 7h2M20 7h2M4 21h16M9 16l6-2',
 sail:'M2 16h20l-4 5H6ZM11 13V2L4 13ZM15 6v7h5Z',
 isle:'M2 20Q12 14 22 20M10 17l3-11M3 10Q7 2 13 6Q18 4 21 12L13 6ZM11 3l2 3 3-4',
 close:'M5 5l14 14M19 5L5 19',map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2ZM9 3v15M15 6v15',
 right:'M9 5l7 7-7 7',go:'M5 5l7 7-7 7M13 5l7 7-7 7',play:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l5 4-5 4Z'
};
const postIcon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${gameIcons[id]}"/></svg>`;
let quietMotion=pref('Calm',matchMedia('(prefers-reduced-motion:reduce)').matches?'1':'0')==='1';
let assist=pref('Assist','1')==='1';
function setupHarbor(){
 document.documentElement.dataset.game='5.0.0';
 document.documentElement.classList.toggle('calm',quietMotion);
 for(const icon of $$('[data-icon]'))icon.innerHTML=postIcon(icon.dataset.icon);
 $('#stages').append($('#style'));
 const options=$('#options');
 options.innerHTML='<label><input type="checkbox" id="calm">减少晃动与速度线</label><label><input type="checkbox" id="assist">持续显示换道提示</label>';
 $('#calm').checked=quietMotion;$('#assist').checked=assist;
 $('#calm').onchange=e=>{
  quietMotion=e.target.checked;save('Calm',+quietMotion);
  document.documentElement.classList.toggle('calm',quietMotion)
 };
 $('#assist').onchange=e=>{assist=e.target.checked;save('Assist',+assist)};
 for(const d of $$('.paperDialog')){
  d.querySelector('.paperClose').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close()}
 }
 const open=d=>{d.showModal();d.querySelector('.scrollPaper').scrollTop=0};
 $('#passportBtn').onclick=()=>{paintBook();open($('#logbook'))};
 $('#guideBtn').onclick=()=>open($('#manual'));
 $('#learnNow').onclick=$('#lessonBtn').onclick=()=>{
  $('#manual').close();expedition.mode='lesson';start()
 };
 for(const mode of ['tour','daily'])$('#'+mode+'Tab').onclick=()=>{expedition.mode=mode;refreshMenu()};

 $('#prog').insertAdjacentHTML('beforeend','<i id="rival" hidden></i><div id="duel" hidden></div>');
 $('#panel h2').insertAdjacentHTML('afterend','<div id="receipt"></div>');
}
function depart(){
 const daily=expedition.mode==='daily',prior=dailyBest(stage);
 $('#tourTab').setAttribute('aria-pressed',!daily);
 $('#dailyTab').setAttribute('aria-pressed',daily);
 $('#port').textContent=levels[stage];
 $('#lengthNote').textContent=daily?'2.16 km  /  约 1 分钟':(tracks[stage].dist/1000).toFixed(2)+' km  /  约 4 分钟';
 $('#mapButton').innerHTML=postIcon('map')+'换图';
 $('#pilotButton').textContent='车手 · '+(pilotInfo()?.name||'奶鹕')+' ›';
 $('#start span').textContent=daily?'开始速递':'开始挑战';
 $('#quest').textContent=daily?'三弯送鱼，重撞只刹车。交鱼和拍浪计分。':'连续避障 '+goalClean()+' 次　收集 '+goalStars()+' 枚星章';
 $('#record').textContent=localPlay?'本地练习 · 不保存成绩':daily?
  (prior?'今日最佳 '+prior.score+' 分 · '+prior.seconds.toFixed(1)+' 秒':'今日目标 3600 分 · 点亮灯塔邮戳'):
  '最佳 '+(pilotRecord()[stage]||0)+' 分　 ·　积分 '+journey.wallet;
 $('#passportBtn i').textContent=countStamps(postbook)+'/8';
}
function paintBook(){
 const n=countStamps(postbook);
 $('#stampRecord').innerHTML=['完赛','交鱼','金浪','速递最高'].map((x,i)=>`<span><b>${[postbook.rides,postbook.deliveries,postbook.perfect,postbook.best][i]}</b>${x}</span>`).join('');
 $('#stampCount').textContent=n+' / 8';
 $('#stampPages').innerHTML=stampData.map(([title,goal,id])=>`<section class="${postbook.stamps[id]?'inked':''}"><i>${postIcon(id)}</i><div><b>${title}</b><small>${goal}</small></div></section>`).join('');
 $('#feathers').replaceChildren();
 featherStyles.forEach(([name,base,,edge,need],i)=>{
  const btn=document.createElement('button');btn.disabled=n<need;
  btn.setAttribute('aria-pressed',i===postbook.feather);
  btn.innerHTML=`<i style="background:#${base.toString(16)};border-color:#${edge.toString(16)}"></i>${name}<small>${n<need?need+' 枚解锁':postbook.feather===i?'使用中':'换装'}</small>`;
  btn.onclick=()=>{postbook.feather=i;savePostbook();paintBook();forcePaint=true;$('#feathers').children[i].focus()};
  $('#feathers').append(btn)
 })
}
function dispatchHud(){
 if(!expedition.active)return;
 const e=expedition;
 label('#stage',e.lesson?'拍浪练习':'今日速递 · '+levels[stage]);
 label('#coins',e.lesson?'★ '+coins:'派送 '+e.score);
 label('#score',e.lesson?'练习中':'交鱼 '+tide.haul);
 label('#combo',e.lesson?'': '拍浪 '+tide.wavePoints);
 show('#rival',!!e.previous);
 if(e.previous)el('#rival').style.left=(100*rivalProgress())+'%';
 const d=e.duel;
 show('#duel',!!d&&clock<d.expires);
 if(d&&clock<d.expires)label('#duel','第 '+(d.i+1)+' 弯 · '+(d.delta==null?e.score+' 分':'比最佳 '+(d.delta>0?'+':'')+d.delta+' 分'))
}
function receipt(mode){
 const e=expedition,win=mode==='win',pause=mode==='pause',sum=e.summary;
 const total=e.active?e.score:points;
 const title=e.lesson?'拍浪练习':e.active?'今日速递':levels[stage];
 const best=win&&(e.active?sum.best:newRecord);
 $('#stars').textContent=title+(best?'　新纪录':win&&!e.active?'　'+'★'.repeat(1+Number(maxClean>=goalClean())+Number(coins>=goalStars())):'');
 $('#overlay').dataset.result=mode;
 $('#receipt').innerHTML=`<strong>${total.toLocaleString('zh-CN')} <small>${e.active?'派送分':'分'}</small></strong><div>${floor(travel)} 米　 ·　 ${elapsed.toFixed(1)} 秒</div><section><span>交鱼 <b>${tide.haul}</b></span><span>拍浪 <b>${tide.wavePoints}</b></span><span>金浪 <b>${tide.gold} 次</b></span></section>`;
 const detail=$('#panel p');
 const bonus=detail.querySelector('.pilotReward')?.textContent||'';
 let note=pause?'按箭头转弯，平骑交鱼。腾空翻倍后，下滑拍浪。':
  !win?((/门|管|横幅|闸|横梁/.test(crashName)?'提前下滑俯身，或用护盾挡一次。':'提前换道绕行，或用护盾挡一次。')+'余额 '+journey.wallet+' 积分'):
  e.lesson?(tide.gold?'命中金区！带着护鱼泡去试试速递。':tide.waves?'拍浪成功！下次等指针到金区再下滑。':tide.passed?'锁弯后在过线前起跳，过线后下滑。':'路口先按箭头锁弯，再起跳翻倍。'):
  e.active?'成功转弯 '+tide.passed+'/3　'+(e.previous?'上次最佳 '+e.previous.score+' 分':'灯塔目标 3600 分'):
  '连续避障 '+maxClean+'/'+goalClean()+'　星章 '+coins+'/'+goalStars()+'　专线 +'+routeCredit;
 if(win&&sum.stamps.length)note+='　新邮戳 · '+sum.stamps.join('、');
 if(win&&sum.unlocked.length)note+='　解锁 '+sum.unlocked.join('、');
 detail.textContent=note+(bonus?'　'+bonus:'');
 $('#back').textContent='回港';
 if(e.lesson&&win)$('#next').textContent='去速递';
 if(e.active&&win&&!e.lesson)$('#next').textContent='再跑一次';
 if(win&&!e.active&&!pilotLabMode&&stage<4)$('#next').textContent='下一站'
}
