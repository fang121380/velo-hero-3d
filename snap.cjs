const {chromium}=require("playwright-core");
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-webgl','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1280,height:800}});
p.on('console',m=>console.log(m.text().slice(0,500)));p.on('pageerror',e=>console.log(e));
await p.goto('file://'+process.cwd()+'/test.html');await p.waitForTimeout(550);
console.log(await p.evaluate(()=>[gl.getError(),gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),rider.count,blocks[0].count]));
for(let [i,s] of process.argv.slice(2).entries()){
 await p.evaluate(s+';render()');await p.waitForTimeout(200);await p.screenshot({path:'t'+i+'.jpg',quality:94,timeout:10000})}
}finally{await b.close()}
})()
