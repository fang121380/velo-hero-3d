const {chromium}=require("playwright-core"),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--enable-webgl','--ignore-gpu-blocklist']});
try{
const url=process.argv[2]||'file://'+process.cwd()+'/../outputs/index.html';
const p=await b.newPage({viewport:{width:1280,height:800},offline:url.startsWith('file:')});
let errors=[],reqs=[];
p.on('request',q=>reqs.push(q.url()));p.on('pageerror',e=>errors.push(String(e)));
const ev=s=>p.evaluate(s),wait=d=>p.waitForTimeout(d),click=s=>p.click(s,{timeout:4000}),key=async(k,d)=>{await p.keyboard.down(k);await wait(d);await p.keyboard.up(k)},check=async s=>assert(await ev(s),s);
const snap=async i=>{await wait(140);await p.screenshot({path:'t'+i+'.jpg',quality:94})};
await p.goto(url);await wait(1050);console.log(await ev('[document.title,gl.getError(),travel,$("#fps").innerText]'));
await check('travel>0&&v>5&&gl.getError()===0');
await click('#play');await check('!running');let d=await ev('travel');await wait(120);assert.equal(d,await ev('travel'));
for(let i of [1,2,3,4,0]){await click('#form');await click('#forms button:nth-child('+(i+1)+')');await check('form==='+i)}
console.log('forms and pause OK');
for(let i of [1,2,3,4,0]){await click('#cam');await click('#cams button:nth-child('+(i+1)+')');await check('cam==='+i);await wait(95);await check('!gl.getError()')}
await click('#orbit');await wait(240);await check('spin&&spinAngle>.02');await click('#home');await check('!spin&&cam===0');
await click('#wire');await snap(6);await check('wire&&!gl.getError()');await click('#wire');
await p.mouse.move(489,420);await p.mouse.down();await p.mouse.move(644,308,{steps:4});await p.mouse.up();await p.mouse.wheel(0,-135);await wait(120);await check('angle>1&&zoom<1');await click('#home');await check('zoom===1&&angle===.799');console.log('cameras, drag, zoom, orbit and wire OK');
await click('#full');await wait(155);await check('document.fullscreenElement!==null');await click('#full');await wait(110);
await click('#help');await check('$("#tips").open');await click('#restart');
await key('w',410);await check('v>6.5');await key('s',520);await check('v<6.1');await key('a',540);await check('lane<1.15');await key('d',870);await check('yaw>0');await p.keyboard.down('Space');await wait(1450);await check('v===0');await p.keyboard.up('Space');await wait(170);await check('v>0');
await click('#auto');await check('!auto');await key('w',530);await check('v>0');let v0=await ev('v');await wait(340);assert(await ev('v')<v0);await p.keyboard.press('r');await check('auto&&travel<1.5&&target===22&&form===0');
let q=await p.locator('#speed').boundingBox();await p.mouse.click(q.x+q.width*.86,q.y+2);await wait(420);await check('target>30&&v>6.4');console.log('keyboard, brake, speed, manual, coasting, reset, full screen OK');
for(let i of [1,2,0]){await click('.lights button:nth-child('+(i+1)+')');await wait(385);await check('day==='+i)}
await click('#play');await ev('resetView();changeForm(0,false);travel=0;clock=0;pathAngle=0');
for(let [i,[width,height]] of [[390,844],[844,390],[320,670],[1366,768]].entries()){
 await p.setViewportSize({width,height});await snap(7+i);console.log(width,await ev(`['#bar','#form','#dash','.lights','.tools'].map(x=>{let b=$(x).getBoundingClientRect();return [Math.round(b.left),Math.round(b.right)]})`))}
console.log('mechanics',await ev(`(()=>{let worst=0;for(let j=0;j<1000;j++){let p=j*total/1000;worst=max(worst,abs(len(sub(chainPoint(p),chainPoint((p+pitch)%total)))-pitch))}return {links:total/pitch,worstPitchErrorMm:worst*1000,triangles:rider.count/3,wheel:wheel.count/3}})()`));
console.log(reqs,errors);assert.equal(reqs.length,1);assert.equal(errors.length,0);await check('gl.getError()===0');console.log('OK');
}finally{await b.close()}
})()
