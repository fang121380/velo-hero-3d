const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
const p=await b.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width:320,height:568}});
const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
await p.goto(require('url').pathToFileURL(process.cwd()+'/releases/game.html').href);
for(const [width,height,id] of [[320,568,'mini'],[844,390,'wide'],[768,1024,'pad'],[1366,768,'desktop']]){
 await p.setViewportSize({width,height});await p.waitForTimeout(120);
 await p.evaluate(()=>{menu();start();elapsed=clock=12;v=12;rows=[];safeLine=[];nextRow=Infinity;travel=410;bends=[{x:450,dir:1}];tideFish(10);tide.mult=2;tick(.006);size();loop(12000)});
 await p.screenshot({path:'/tmp/velo-'+id+'.jpg'});
 await p.keyboard.press('KeyP');
 console.log(id,await p.evaluate(()=>[state,$('#panel').scrollHeight-$('#panel').clientHeight,$('#next').getBoundingClientRect().bottom<=innerHeight]));
}
if(errors.length)throw Error(errors.join());
}finally{await b.close()}})()
