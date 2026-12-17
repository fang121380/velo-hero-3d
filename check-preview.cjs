const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const file=require('node:path').resolve('releases/game.html');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Serve the very same build in memory. No requests leave this browser.
  await p.route('**/*',r=>r.fulfill({path:file,contentType:'text/html'}));
  await p.goto('https://preview.invalid/game');
  assert(await p.evaluate("!localPlay&&slot==='coast'&&journey.open===0&&journey.owned.length===1"));
  await p.evaluate('start();changeForm(1)');
  assert(await p.evaluate('form===0'));
  await p.goto('http://localhost/game?lab=1');
  assert(await p.evaluate("localPlay&&stage===0&&journey.open===4&&journey.owned.length===5"));
  for(let map of [true,false]){
   await p.evaluate('openBook('+map+')');
   assert.equal(await p.locator('#pages button:enabled').count(),5);
   await p.locator('#pages button').last().click()
  }
  assert(await p.evaluate("stage===4&&form===4&&localStorage.getItem('coastForm')===null"));
  await p.click('#start');
  const sample=()=>p.evaluate('({time:performance.now()/1000,elapsed,state,width:canvas.width})');
  const start=await sample();
  await p.waitForTimeout(4200);
  const end=await sample();
  console.log({wall:end.time-start.time,played:end.elapsed-start.elapsed,width:end.width});
  assert(Math.abs(end.elapsed-start.elapsed-(end.time-start.time))<.45&&end.width>=1280);
  await p.evaluate("panel('pause')");
  const paused=await sample();await p.waitForTimeout(350);
  assert.equal((await sample()).elapsed,paused.elapsed);
  await p.evaluate("resume();travel=lengthM-20;inv=5;nextRow=Infinity;rows=[];bends=[]");
  await p.waitForFunction("state==='win'",null,{timeout:6000});
  assert(await p.evaluate('travel===lengthM'));
  assert.deepEqual(errors,[]);
  console.log('Public locks, local selection, active clock, pause and finish verified');
 }finally{await browser.close()}
})()
