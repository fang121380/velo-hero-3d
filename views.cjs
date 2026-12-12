const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const p=await b.newPage({hasTouch:true,viewport:{width:390,height:844}});
p.on('pageerror',e=>console.log(e));p.on('console',m=>console.log(m.text().slice(0,250)));
await p.goto('file://'+process.cwd()+'/v3.html');
let shot=async(name)=>{await p.waitForTimeout(105);await p.screenshot({path:'vis'+name+'.jpg',quality:88})};
await p.evaluate('start();muted=true');
for(let i=0;i<7;i++){
 await p.evaluate(i=>eval(`stage=3;start();state='test';travel=14320+${i}*500;nextRow=travel+38;rowIndex=4;rows=[];safeLine=[];extendCourse();pathAngle=travel/radius;v=56;speedFx=1;zone=${i};day=zones[zone][1];tColor=lighting[day];clock=10;hud();`),i);
 await shot(i)
}
await p.evaluate('travel+=38;pathAngle=travel/radius;duck=1;hud()');await shot(7);
for(let [width,height] of [[844,390],[1366,768],[320,568],[667,375]]){
await p.setViewportSize({width,height});await p.evaluate('menu()');await shot(width);await p.evaluate('start()');await shot(width+'b')
}
}finally{await b.close()}
})();
