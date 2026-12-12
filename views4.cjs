const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
p.on('pageerror',e=>console.log(e));p.on('console',m=>console.log(m.text().slice(0,300)));
await p.goto('file://'+process.cwd()+'/releases/game.html');
let shot=async(name)=>{await p.waitForTimeout(170);await p.screenshot({path:'/tmp/v4'+name+'.jpg',quality:88})};
await shot(0);await p.tap('#start',{timeout:2300});await p.tap('#skill');await shot(1);await p.tap('#switcher');await shot(2);
for(let i of [253,316,678,1234,2080,2910]){
 await p.evaluate(i=>eval(`start();muted=true;while(travel<${i}&&state==='play'){inv=2;tick(.01)}state='test';hud();tColor=lighting[day];`),i);await shot(i)
}
for(let [width,height] of [[844,390],[320,568],[768,1024]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(155);await p.evaluate('menu()');await shot('m'+width);await p.evaluate('start();changeForm(2);lightMeter=100;useSkill()');await shot('h'+width);await p.tap('#pause');await shot('hp'+width)
}
}finally{await b.close()}})()
