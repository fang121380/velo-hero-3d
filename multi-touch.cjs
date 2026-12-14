const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:process.env.CI?['--enable-unsafe-swiftshader']:['--enable-gpu']});
 try{
 const url=process.argv[2]||'file://'+process.cwd()+'/releases/game.html';
 const p=await browser.newPage({hasTouch:true,isMobile:true,offline:url.startsWith('file:'),viewport:{width:390,height:844}});
 let errors=[];// CI software rasterization stalls touch dispatch. Keep the simulation and DOM live.
if(process.env.CI)await p.addInitScript(()=>{
 for(const fn of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[fn]=()=>{};
});
p.on('pageerror',e=>errors.push(e.message));await p.goto(url,{timeout:30000});p.setDefaultTimeout(2600);
 const cd=await p.context().newCDPSession(p),ev=s=>p.evaluate(s);
 const finger=(id,x,y)=>({id,x,y});
 async function target(id,selector){let {x,y,width,height}=await p.locator(selector).boundingBox();return finger(id,x+width/2,y+height/2)}
 async function press(type,...touchPoints){await cd.send('Input.dispatchTouchEvent',{type,touchPoints});await ev('0')}
 const down=(...f)=>press('touchStart',...f),move=(...f)=>press('touchMove',...f),release=()=>press('touchEnd');
 await p.tap('#start');
 const fresh=async()=>ev("journey.owned=[0,1,2,3,4];defaultForm=0;start();elapsed=clock=3;v=13;rows=[];nextRow=Infinity;safeLine=[];bends=[];hud()");
 for(const [width,height] of [[390,844],[844,390],[768,1024],[1024,768]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(140);await fresh();
  const wheel=await target(1,'#switcher'),skill=await target(3,'#skill'),road=finger(2,width*.38,height*.62);
  await down(wheel);assert(await ev("!$('#choices').hidden"));
  await down(wheel,road);await down(wheel,road,skill);
  assert(await ev("shield&&cds[0]>0&&!$('#choices').hidden&&swipes.size===1"));
  const strong=await target(1,'#choices button:nth-child(4)');
  await move(strong,{...road,x:road.x+18},skill);assert.equal(await ev('to'),1);
  await release();await p.waitForTimeout(60);assert(await ev("form===3&&$('#choices').hidden&&shield&&cds[0]>0&&to===1"));
  await fresh();
  await down(road);await down(road,wheel);await move(wheel,{...road,y:road.y-21});
  assert(await ev("jumping>0&&!$('#choices').hidden"));await release();
  const power=await target(4,'#choices button:nth-child(4)');await down(power);assert.equal(await ev('form'),3);
  await down(power,skill);assert(await ev("smash>0&&cds[3]>0"));
  await down(power,skill,road);await move(power,skill,{...road,x:road.x-20});assert.equal(await ev("to"),-1);await release();
  await fresh();await ev("bends=[{x:travel+16,dir:-1}];cornerTick();hud()");
  await down(wheel);await down(wheel,road);await move(wheel,{...road,x:road.x-30});
  assert(await ev("bends[0].accepted&&!$('#choices').hidden"));await release();
  await ev("bends=[];notice='↑ 现在跳';cueClass='now';powerHUD()");
  assert(await ev("!$('#choices').hidden"));
  await fresh();await ev("defaultForm=1;start();useSkill();changeForm(4)");
  assert(await ev("glide>0&&form===4&&cds[1]>0&&jumping>0"));
  await fresh();await down(road);await press('touchCancel');assert.equal(await ev('swipes.size'),0);
  console.log(width,height,'parallel gestures, quick selection, turn, skill, cancel OK')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
