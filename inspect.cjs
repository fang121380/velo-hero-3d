const {chromium}=require("playwright-core");
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-webgl','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1180,height:800},offline:true});
p.on('pageerror',e=>console.log(e));
await p.goto('file://'+process.cwd()+'/test.html');await p.evaluate('play(false);travel=0;pathAngle=0');
for(let [i,s] of process.argv.slice(2).entries()){
 await p.evaluate(s+';render()');await p.waitForTimeout(130);await p.screenshot({path:'t'+i+'.jpg',quality:95,timeout:10000})}
}finally{await b.close()}
})()
