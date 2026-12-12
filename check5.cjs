const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
 try{
 const url=process.argv[2]||'file://'+process.cwd()+'/releases/game.html';
 const p=await browser.newPage({hasTouch:true,isMobile:true,offline:url.startsWith('file:'),viewport:{width:390,height:844}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(5000);
 const ev=s=>p.evaluate(s);
 await p.goto(url,{timeout:30000});
 for(let i of [0,1,2,3]){
  await p.tap('[data-stage="'+i+'"]');
  await p.waitForFunction(()=>trackNode&&trackName==='menu');
  if(!i)await ev('window.song=trackNode.s');
  assert(await ev('!song.loop&&song===trackNode.s&&song.buffer.duration>60'));
  await p.waitForTimeout(250);
  await p.screenshot({path:'/tmp/v4stage'+i+'.jpg'})
 }
 await p.tap('#start');assert(await ev('teaching'));
 await p.reload({timeout:30000});await p.tap('#start');assert(await ev('!teaching'));
 const result=await ev(`(()=>{
  muted=true;const checks={};
  function blank(i){defaultForm=i;start();rows=[];safeLine=[];bends=[];nextRow=Infinity;mirror=1}
  function pass(n){for(let i=0;i<n*150;i++)tick(1/150)}
  blank(0);input(1);input(1);input(1);checks.right=life===2;pass(1.5);input(-1);input(-1);input(-1);checks.left=life===1;
  blank(3);input(-1);raiseShield();input(-1);checks.saved=life===3&&!halfCD&&!shield;
  pass(1.5);input(-1);hud();checks.half=life===2.5&&halfCD===5&&!!document.querySelector('#hearts .half');
  pass(1.6);let before=v;input(-1);checks.full=life===1.5&&v/before>.93;
  pass(3.5);input(-1);checks.rearmed=life===1;
  blank(3);input(1);input(1);changeForm(0);pass(2);checks.persistent=halfCD>2.9&&halfCD<3.1;
  blank(3);for(let [j,k] of ['truck','car','tall','wall','duck','pool','crate','log','gap','rail','tire','stone','leaves','jump','pipe','flag','cone'].entries())put(4+5*j,j%3-1,k,false,{});
  let keep=put(70,0,'med');useSkill();pass(.6);checks.clear=rows.every(e=>e.gone||e===keep)&&!keep.gone;
  blank(1);input(0);pass(.28);input(0);pass(.34);checks.high=height>3;useSkill();pass(1.94);checks.glide=height>2;input(2);pass(.15);checks.drop=height===0&&duck>.8;
  blank(2);put(3,1,'coin');pass(.3);checks.pull=coins===1;lightMeter=100;useSkill();put(travel+5,0,'truck',false,{});pass(.7);checks.invincible=life===3&&!inv;pass(6.4);input(1);input(1);checks.end=life===2&&!glory;
  blank(3);input(-1);input(-1);collect({type:'med'});checks.cap=life===3;hud();
  return checks
 })()`);
 console.log(result,errs);assert(Object.values(result).every(Boolean));assert.deepEqual(errs,[]);
 }finally{await browser.close()}
})()
