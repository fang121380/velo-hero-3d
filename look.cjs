const {chromium}=require('playwright-core');
(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});try{let p=await b.newPage({viewport:{width:896,height:540},offline:true});p.on('pageerror',console.error);await p.goto('file://'+process.cwd()+'/game.html');
for(let [i,type] of ['boost','med','pool','crate','magnet'].entries()){await p.evaluate(([type,i])=>{stage=[0,2,2,1,0][i];start();let t=rows.find(e=>e.type===type&&(type!=='pool'||e.all));travel=t.anchor-8;lane=2.7*(to=t.z/2.7);clock=2;boost=i==3?2:0;shield=true;tColor=lighting[stage].map(v=>Array.isArray(v)?v.slice():v);tick(.01);hud();state='still'},[type,i]);await p.waitForTimeout(150);await p.screenshot({path:'check'+(i+6)+'.jpg'})}
}finally{await b.close()}})()
