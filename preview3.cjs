const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
const p=await b.newPage({hasTouch:true,viewport:{width:390,height:844}});
p.on('pageerror',e=>console.log(e));p.on('console',m=>console.log(m.text().slice(0,250)));
await p.goto('file://'+process.cwd()+'/v3.html');
let shot=async(name)=>{await p.waitForTimeout(220); await p.screenshot({path:name+'.jpg',quality:90})};
await shot('p0');await p.tap('#start',{timeout:2500});await shot('p1');
await p.evaluate('state="test";travel=nextRow-100;pathAngle=travel/radius;hud()');
await shot('p2');await p.evaluate('panel("pause")');await shot('p3')
}finally{await b.close()}
})();
