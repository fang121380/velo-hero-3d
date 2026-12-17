const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');

(async()=>{
 const html=readFileSync(resolve('releases/game.html'));
 assert.deepEqual(html,readFileSync(resolve('releases/index.html')),'Both published HTML entry points must be identical');
 const browser=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader',...(process.env.SOFTWARE_GPU?['--use-angle=swiftshader']:[])]
 });
 try {
  const context=await browser.newContext({viewport:{width:640,height:480}});
  // All requests are fulfilled locally. Disable continuous rendering for deterministic gameplay.
  await context.route('**/*',r=>r.fulfill({body:html,contentType:'text/html'}));
  await context.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('https://preview.invalid/game');
  assert(await p.evaluate("!localPlay && journey.open===0 && journey.owned.length===1"));
  await p.goto('http://localhost/game?lab=1');
  assert(await p.evaluate("localPlay && journey.open===4 && journey.owned.length===5"));
  await p.locator('#mapButton').focus();
  await p.keyboard.press('Space');
  assert(await p.evaluate("state==='home' && $('#atlas').open"),'Space must activate the focused map button, not start a race');
  await p.evaluate("$('#atlas').close();start();elapsed=clock=3;v=13;hud()");
  await p.locator('#skill').focus();
  await p.keyboard.press('Space');
  assert(await p.evaluate("shield && cds[0]===24 && !jumping"),'Space on the focused skill button must activate it, not jump');
  await p.goto('https://preview.invalid/game');
  await p.evaluate(()=>{journey.owned=[0,1,2,3,4]});
  const results=await p.evaluate(()=>{
   muted=true;const out=[];
   for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    stage=i;defaultForm=j;start();const initial=form,wallet=journey.wallet;
    rows=[];safeLine=[];nextRow=nextTurn=Infinity;bends=[];diversions=[];
    for(let frame=0;state==='play'&&frame<18000;frame++)tick(1/60);
    const end=state==='win'&&travel===lengthM,reward=journey.wallet-wallet;tick(.01);
    out.push({i,j,initial,end,reward,repeat:journey.wallet-wallet,seconds:+elapsed.toFixed(2)});
   }
   return out;
  });
  assert.equal(results.length,25);assert.equal(new Set(results.map(x=>x.initial)).size,5);
  for(const x of results){
   assert.equal(x.initial,x.j,'start() must preserve the intended initial form');
   assert(x.end && x.seconds>=249 && x.seconds<=261,JSON.stringify(x));
   assert.equal(x.reward,100);assert.equal(x.repeat,100,'Finish must award points once');
  }
  assert.deepEqual(errors,[]);
  console.log('Offline mirrored release; public/local lock modes; keyboard focus; 25 no-obstacle finishes, award once '+Math.min(...results.map(x=>x.seconds))+'–'+Math.max(...results.map(x=>x.seconds))+'s');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
