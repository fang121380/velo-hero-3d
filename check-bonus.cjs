const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href);
 const results=await p.evaluate(()=>{
 const out={};
 for(const kind of ['magnet','boost','guard','wind','cool']){
  start();v=18;rows=[];safeLine=[];diversions=[];nextRow=1000;cds.fill(20);
  collect({type:kind});tick(1/144);hud();render();
  const n=bonusRoad.length;
  if(kind==='guard')to=bonusRoad[0].z/2.7;
  if(kind==='magnet'&&n)throw Error('instant magnet rows');
  for(let i=0;i<(kind==='magnet'?390:144);i++)tick(1/144);
  out[kind]={n,coins,points,cd:cds[0],shield};
  for(let i=0;i<740;i++)tick(1/144);
  if(bonusRoad.length)throw Error(kind+' expired');
 }
 start();v=18;rows=[];safeLine=[];diversions=[];nextRow=1000;
 for(const type of Object.keys(out))collect({type});
 for(let i=0;i<100;i++)tick(1/144);
 hud();render();
  for(const kind of Object.keys(out))if(!bonusRoad.some(e=>e.kind===kind))throw Error('stack '+kind);
 for(stage=0;stage<5;stage++){
  start();v=18;travel=60;extendCourse();
  for(const type of Object.keys(out))collect({type});
  for(let i=0;i<144;i++)tick(1/144);
  hud();render();
  if(!bonusRoad.some(e=>e.kind==='magnet')&&coins<4)throw Error('stage '+stage);
 }
 stage=0;
 start();if(bonusRoad.length)throw Error('restart');
 return out
 });
 console.log(results);assert(results.magnet.coins>=9&&results.boost.coins>0&&results.guard.points>=500&&!results.guard.shield&&results.wind.points>=150&&results.cool.cd<14);assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

