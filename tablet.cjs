const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const p=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:.64});
p.on('pageerror',e=>console.log(e));p.on('console',m=>console.log(m.text().slice(0,250)));
await p.goto('file://'+process.cwd()+'/v3.html');
let shot=async(name)=>{await p.waitForTimeout(144);await p.screenshot({path:'pad'+name+'.jpg',quality:89})};
for(let [width,height] of [[1024,768],[768,1024],[820,1180],[1180,820],[700,740],[320,568]]){
await p.setViewportSize({width,height});await p.evaluate('menu()');await shot(width);
await p.evaluate(`stage=3;start();state='test';travel=16056;nextRow=travel+26;rowIndex=4;rows=[];safeLine=[];extendCourse();pathAngle=travel/radius;v=56;speedFx=1;zone=4;day=2;tColor=lighting[day];clock=10;lane=-2.7;coins=1175;boost=3;magnet=5;inv=1;combo=112;notice='蓝门 · 准备俯身';hud();`);
await shot(width+'b')
}
}finally{await b.close()}
})();
