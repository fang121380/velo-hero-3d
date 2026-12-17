// Separate, bounded ledger. No courier record or cosmetic changes Journey1.
const expedition={
 mode:'tour',active:false,lesson:false,date:'',route:[],cursor:0,seed:0,
 splits:[],previous:null,summary:null,duel:null,nextSample:0,pace:[],
 get score(){return tide.haul+tide.wavePoints},
 get finish(){return this.lesson?540:2160}
};
const dispatchBookKey='Courier5';
const dayAtCoast=(ms=Date.now())=>new Date(ms+8*3600000).toISOString().slice(0,10);
const stampData=[
 ['首航','在任意弯道完成一次交鱼','fish'],
 ['逐浪','一次成功拍浪','wave'],
 ['鎏金','拍中金区，获得护鱼泡','sun'],
 ['满舱','在四倍时交付五尾鱼','parcel'],
 ['追风','同一局完成三次贴浪','gust'],
 ['灯塔','一局速递拿到 3600 派送分','lamp'],
 ['远航','任意地图环岛完赛','sail'],
 ['环岛','五图全部完赛','isle']
];
const featherStyles=[
 ['海盐白',0xf8ffff,0x15dacf,0x1d4469,0],
 ['珊瑚橙',0xffdfb7,0xff5548,0x9f203a,2],
 ['星夜蓝',0x88ceff,0xc487ff,0x263473,4],
 ['落日金',0xffde61,0xff773a,0xb24d33,6]
];
const countStamps=book=>stampData.reduce((n,s)=>n+Number(Boolean(book.stamps[s[2]])),0);
const safeCount=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function courierBook(){
 let j;
 try{j=JSON.parse(pref(dispatchBookKey,'{}'))}catch{}
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 j=record(j);
 const book={...j,stamps:record(j.stamps),daily:record(j.daily),feather:safeCount(j.feather),
  deliveries:safeCount(j.deliveries),rides:safeCount(j.rides),perfect:safeCount(j.perfect),best:safeCount(j.best)};
 if(!featherStyles[book.feather]||featherStyles[book.feather][4]>countStamps(book))book.feather=0;
 return book
}
let postbook=courierBook();
function savePostbook(){
 if(pilotLabMode)return;
 const json=JSON.stringify(postbook);save(dispatchBookKey,json);
 if(pref(dispatchBookKey,'')!==json)$('#saveWarn').hidden=false
}
function dailyBest(map,date=dayAtCoast()){
 const r=postbook.daily[map];
 return r?.day===date&&Number.isSafeInteger(r.score)&&Array.isArray(r.pace)&&r.pace.every(Number.isFinite)&&
  Array.isArray(r.splits)&&r.splits.every(Number.isFinite)&&Number.isFinite(r.seconds)?r:null
}
function prepareDispatch(){
 const e=expedition;
 e.lesson=!pilotLabBridge&&e.mode==='lesson';
 e.active=!pilotLabBridge&&e.mode!=='tour';
 e.date=dayAtCoast();e.splits=[];e.summary=null;e.duel=null;
 e.previous=e.active&&!e.lesson?dailyBest(stage,e.date):null;
 e.route=[];e.cursor=0;e.pace=[0];e.nextSample=60;e.nextGate=0;
 e.seed=(Number(e.date.replaceAll('-',''))^Math.imul(1+stage,0x9e3779b1))>>>0;
 e.runSeed=(e.seed^0x45ec2909)>>>0;
}
function dispatchTick(){
 const e=expedition;
 if(!e.active||e.lesson)return;
 while(travel>=e.nextSample&&e.nextSample<=lengthM){
  e.pace.push(Math.round(elapsed*100));e.nextSample+=60
 }
}
// Track the previous finish on the same map/date. Progress samples are in
// centiseconds every 60 m, including time lost to mistakes, excluding pauses.
function rivalProgress(){
 const a=expedition.previous?.pace;
 if(!a||a.length<2)return 0;
 const t=elapsed*100;
 let j=1;while(j<a.length-1&&a[j]<t)j++;
 return clamp((j-1+clamp((t-a[j-1])/max(1,a[j]-a[j-1])))*60/lengthM)
}
function gateSplit(){
 const e=expedition;
 if(!e.active||e.lesson)return;
 const i=e.splits.length;
 e.splits.push(e.score);
 const rival=e.previous?.splits[i];
 e.duel={delta:rival==null?null:e.score-rival,i,expires:clock+2.3};
}
function settleDispatch(){
 const e=expedition;
 if(e.summary)return e.summary;
 const summary=e.summary={stamps:[],unlocked:[],best:false};
 if(pilotLabMode||e.lesson)return summary;
 const totalBefore=countStamps(postbook);
 const tests=[tide.turnBanks>0,tide.waves>0,tide.gold>0,tide.big>=3000,tide.cuts>=3,
  e.active&&e.score>=3600,!e.active||journey.medals.some(Boolean),levels.every((_,i)=>journey.medals[i]>0)];
 postbook.rides++;postbook.deliveries+=tide.banks;postbook.perfect+=tide.gold;
 for(const [index,[title,,id]] of stampData.entries())if(tests[index]&&!postbook.stamps[id]){
  postbook.stamps[id]=e.date;summary.stamps.push(title)
 }
 const totalAfter=countStamps(postbook);
 summary.unlocked=featherStyles.filter(a=>totalBefore<a[4]&&a[4]<=totalAfter).map(a=>a[0]);
 if(e.active){
  postbook.best=max(postbook.best,e.score);
  const old=dailyBest(stage,e.date);
  if(!old||old.score<e.score||old.score===e.score&&old.seconds>elapsed){
   summary.best=true;
   postbook.daily[stage]={day:e.date,score:e.score,seconds:+elapsed.toFixed(3),splits:e.splits.slice(),pace:e.pace.slice()};
  }
 }
 savePostbook();return summary
}
// Three stops after the opening stretch. Plan all choices up front with a
// private RNG so that magnet, abilities, cosmetic effects and retry cadence
// cannot change the next turn's layout.
function planDispatch(){
 const e=expedition;let n=e.seed;
 const rnd=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
 const choose=list=>list[floor(rnd()*list.length)];
 const add=(x,kind,props={})=>e.route.push({x,kind,...props});
 lengthM=e.finish;nextTurn=nextRow=nextRide=nextShoesX=nextRoofX=nextFlightX=Infinity;
 rowIndex=0;mirror=1;routeLane=0;totalCoins=0;
 for(let x=10;x<=70;x+=5)add(x,'loot',{k:0,item:'coin'});
 const gate=x=>add(x,'bend',{dir:floor(x/leg)%2?-1:1});
 for(let x=firstTurn;x<lengthM;x+=leg)gate(x);
 let k=0;
 function move(x,kind='lane',item='W',other='.',moving=''){
  const from=k;
  if(kind==='lane')k=k===0?(e.lesson?-1:choose([-1,1])):0;
  const spec=kind==='lane'?[-1,0,1].map(t=>t===k?'.':t===from?item:other).join(''):item.repeat(3);
  add(x,kind,{k,from,spec,moving})
 }
 move(130);
 move(230,'jump','J');
 move(335,'duck','D');
 if(!e.lesson){
  add(175,'loot',{k,item:'guard'});
  for(let section=0;section<2;section++){
   const base=firstTurn+leg*section;
   const actions=section===0?choose(['jld','dlp','jdl']):choose(['djld','jlgd','pdlj']);
   const sequence='l'+actions+'l';
   const span=section===0?117:96;
   for(const [j,code] of Array.from(sequence).entries()){
    const x=base+98+j*span;
    if(code==='l'){
     const moving=section&&j===0?'district':j>0?choose(['counter','drum','sweep','buoy']):'';
     move(x,'lane',moving?'W':choose(['C','W','B']),section?'B':'.',moving);
    }else{
     const letter={j:choose(['J','L']),p:'P',g:'G',d:choose(['F','D','Q'])}[code];
     move(x,code==='d'?'duck':{L:'log',P:'pool',G:'gap',J:'jump'}[letter],letter)
    }
    if(j===1||j===3)add(x+span*.50,'loot',{k,item:choose(j===1?['boost','cool','wind']:['guard','magnet','cool'])});
   }
  }
  move(1944,'lane','W','B','counter');
  move(2034,'jump','J');
  move(2115,'lane','B')
 }
 // A small line on every lane tees up the first delivery even after a miss.
 for(const x of e.lesson?[393]:[393,1094,1794]){
  for(const t of [-1,0,1])for(let i=0;i<4;i++)add(x+i*3,'loot',{k:t,item:'coin'})
 }
 e.route.sort((a,b)=>a.x-b.x);
 extendDispatch()
}
function extendDispatch(){
 const e=expedition;
 while(e.cursor<e.route.length&&e.route[e.cursor].x<=travel+200){
  const {x,kind,k,from,spec,moving,item,dir}=e.route[e.cursor++];
  if(kind==='bend'){bends.push({x,dir});continue}
  if(kind==='loot'){put(x,k,item);continue}
  const group={x,spec,j:rowIndex++,sign:1,kind,all:kind!=='lane',route:k,failed:false,scored:false};
  safeLine.push(group);routeLane=k;
  for(const t of [-1,0,1])if(spec[t+1]!=='.'){
   const roadItem=put(x,t,objects[spec[t+1]],group.all,group);
   if(moving&&t===from)setTraffic(roadItem,moving,(group.j+stage)%3)
  }
  const first=rows.length;
  // Nominal timing, independent of the current player's arrival time.
  const expected=paceAt(x)+extraPace(x*3.6/(tracks[stage].from+82));
  placeStars(group,expected);linkArcs(first)
 }
}
