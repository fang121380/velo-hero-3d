const {chromium}=require("playwright-core");
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-webgl','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
p.on('console',m=>console.log(m.text().slice(0,500)));p.on('pageerror',e=>console.log(e));
await p.goto('file://'+process.cwd()+'/test.html');await p.waitForTimeout(1440);
const snap=async(i,delay=240)=>{await p.waitForTimeout(delay);await p.screenshot({path:'t'+i+'.jpg',quality:95});console.log(i,await p.evaluate(()=>[gl.getError(),$('#fps').innerText,travel,running,cam,form,day]))};
await snap(0);
await p.click('#play');
await p.click('#form');await snap(1);
await p.click('#forms button:nth-child(3)');await p.click('.lights button:nth-child(2)');await snap(2,940);
await p.click('.lights button:nth-child(3)');await p.keyboard.press('5');await snap(3,1080);
await p.keyboard.press('r');await p.click('#play');await p.setViewportSize({width:390,height:844});await snap(4,1000);
await p.setViewportSize({width:1024,height:690});await snap(5)
}finally{await b.close()}
})()
