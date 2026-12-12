const {chromium}=require('playwright-core');
(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
let p=await b.newPage({offline:true});p.on('pageerror',console.error);
await p.goto('file://'+process.cwd()+'/game.html');await p.click('#start',{timeout:3000});
for(let [i,[width,height,s,d]] of [[390,844,0,45],[844,390,1,65],[1200,730,2,18],[320,568,2,86],[1280,720,0,5],[390,844,1,0]].entries()){
 await p.setViewportSize({width,height});await p.evaluate(([s,d])=>{stage=s;start();travel=d;charge=3;coins=22;combo=17;points=1260;magnet=6;boost=2;tColor=lighting[stage].map(v=>Array.isArray(v)?v.slice():v);tick(.01);hud();if(d===0){life=2;panel('win')}else state='still'},[s,d]);await p.waitForTimeout(180);await p.screenshot({path:'check'+i+'.jpg',quality:91})
}
}finally{await b.close()}})()
