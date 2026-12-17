const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
 try{
  const url=process.argv[2]||'file://'+process.cwd()+'/releases/game.html';
  const page=await browser.newPage({isMobile:true,hasTouch:true,offline:url.startsWith('file:'),viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  const ev=s=>page.evaluate(s);
  await page.tap('#start');
  await ev('clip(0).then(b=>b.duration)');
  for(const [score,exit] of [[100,'#next'],[0,'#back'],[200,null]]){
   if(await ev("state==='home'"))await page.tap('#start');
   await ev("points="+score+";life=0;panel('fail')");
   await page.waitForFunction('lineNode&&lineNode.buffer.duration>40');
   assert.equal(await ev('newRecord'),false,'Failed runs do not overwrite personal records');
   await ev("window.voice=lineNode;window.begin=audio.currentTime;window.endTime=0;voice.addEventListener('ended',()=>window.endTime=audio.currentTime-begin)");
   assert(await ev('!voice.loop&&voiceUntil-audio.currentTime>40'));
   if(exit){
    await page.tap(exit);await page.waitForFunction('endTime>0',null,{timeout:2000});
    assert(await ev("!lineNode&&endTime<2"));
   }else{
    await page.waitForFunction('endTime>0',null,{timeout:46000});
    assert(await ev("!lineNode&&Math.abs(endTime-voice.buffer.duration)<.4"));
   }
   console.log(exit||'natural end',await ev('endTime'));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})()
