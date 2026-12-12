// Coordinates use distance along the centre line, with positive lateral offset on the right.
const routeSamples=new Float32Array(96*4),leg=420;
const smoothUnit=x=>(x=clamp(x),x*x*(3-2*x));
function heading(x){
 const n=floor(x/leg),u=x-n*leg,s=n%2?-1:1;
 const bend=(a,b)=>smoothUnit((u-a)/(b-a));
 return s*(-.51+.28*bend(35,92)-.55*bend(92,168)+.27*bend(168,220)+1.02*bend(270,358))
}
function prepareRoad(){
 const a=heading(travel);
 routeSamples.set([0,0,cos(a),sin(a)],80);
 for(let dir of sides){
  let x=0,z=0;
  for(let i=dir;i>=-20&&i<76;i+=dir){
   const t=heading(travel+2*i-dir),b=heading(travel+2*i);
   x+=2*dir*cos(t);z+=2*dir*sin(t);
   routeSamples.set([x,z,cos(b),sin(b)],(20+i)*4)
  }
 }
}
function onRoad(x,z=0){
 let t=clamp(20+(x-travel)*.5,0,74.999),j=floor(t)*4;
 function at(k){return mix(routeSamples[j+k],routeSamples[j+4+k],t-floor(t))}
 let c=at(2),s=at(3);
 return basis([c,0,s],Y,[-s,0,c],[at(0)-z*s,0,at(1)+z*c])
}
function deform(enable){
 num('bendRoad',+enable);
 if(enable){num('riderArc',pathAngle%T);gl.uniform4fv(loc('roadPath[0]'),routeSamples)}
}
const turnSign=sides.map(s=>batch(()=>{
 for(let side of sides){
  let z=4.25*side;
  cyl([0,0,z],[0,2.75,z],.068,chrome,1);
  box([0,2.39,z],[.18,1.22,1.23],0x12243a);
  for(let k of sides)cyl([-.12,2.39+.4*k,z-.26*s],[-.12,2.39,z+.24*s],.105,0xffbf00,15);
  for(let y of [.45,1.12])box([0,y,z],[.19,.27,.19],0xff9309,15)
 }
 for(let j of [-1,0,1]){
  let z=j*2.7;
  for(let k of sides)cyl([-.65+.52*k,.04,z-.47*s],[-.65,.04,z+.5*s],.085,0xffca22,15);
 }
}));
const sideStreet=batch(()=>{
 box([0,.008,10.4],[7.2,.04,12],0x424954);
 for(let i=0;i<9;i++)box([-3+i*.75,.044,5.71],[.42,.024,1.63],white);
 for(let s of sides)box([3.45*s,.12,10.4],[.17,.29,12],cream)
});
function showJunctions(){
 for(let g of bends){
  let d=g.x-travel;
  if(d< -30||d>104)continue;
  draw(sideStreet,M(onRoad(g.x),scale(1,1,-g.dir)));
  for(let off of [-11,0,14])if(d+off> -2)draw(turnSign[g.dir===1?1:0],onRoad(g.x+off))
 }
}
function atCorner(){return bends.find(g=>!g.done&&g.x-travel>0&&(g.alert||(g.x-travel)/v<1.42+(form===4?.24:0)))}
function cornerTick(){
 for(let g of bends){
  if(g.done||travel<g.x)continue;
  g.done=true;
  if(g.accepted||glory){turnStreak++;if(glory)points+=250;points+=100+min(turnStreak,5)*25;addLight(13);say('完美转弯 ×'+turnStreak,.81);sfx('perfect')}
  else{turnStreak=combo=0;damage=form===3?.38:1.29;v*=form===3?.95:.73;if(teaching)say('错过路口 · 自动纠偏',1);sfx('skid')}
 }
 let g=atCorner();
 if(!g)return;
 if(!g.alert){g.alert=true;sfx(g.dir<0?'turnLeft':'turnRight')}
 if(g.accepted)steer+=g.dir*.074*smoothUnit(1-(g.x-travel)/14);
 notice=!teaching?(g.accepted?'✓':g.dir<0?'↰':'↱'):g.accepted?'✓ 已锁定'+(g.dir<0?'左转':'右转'):g.dir<0?'↰ 路口左转 · 左滑':'路口右转 · 右滑 ↱';
 cueClass=g.accepted?'laneCue':'now'
}
