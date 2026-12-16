// Coordinates use distance along the centre line, with positive lateral offset on the right.
const routeSamples=new Float32Array(96*4),leg=700,firstTurn=450;
const smoothUnit=x=>(x=clamp(x),x*x*(3-2*x));
const elevations=new Float32Array(96);
const hillProfiles=[[4.6,184],[11,192],[8.6,282],[5.3,214],[13,200]];
function elevation(x){
 if(x<=25)return 0;
 const [h,period]=hillProfiles[stage],u=(x-25)*T/period;
 return h*(.5-.5*cos(u))*(.82+.18*cos(u*.45))+.67*(1-cos(u*1.63))
}
function incline(x){return (elevation(x+1)-elevation(x-1))*.5}
function riderPose(){
 const rear=travel-.56,front=travel+.56;
 const backY=elevation(rear)+rideLift(rear),frontY=elevation(front)+rideLift(front);
 const pitch=Math.atan((frontY-backY)/1.12)*(1-smoothUnit(flightLift/5));
 const y=(backY+frontY)/2-elevation(travel)+.312*(1-cos(pitch));
 return M(onRoad(travel,lane),tr(0,y,0),rz(pitch))
}
function heading(x,map=stage){
 const n=floor(x/leg),u=(x-n*leg)*420/leg,s=n%2?-1:1;
 const bend=(a,b)=>smoothUnit((u-a)/(b-a));
 const width=[.74,1.12,.38,.91,1.06][map];
 const swing=[.22,.36,.11,.29,.31][map];
 return s*(swing*(bend(35,92)-2*bend(92,168)+bend(168,220))+width*(bend(270,358)-.5))
}
// Follow the combined altitude so landing on a deck or jumping off it never swaps cameras.
let chaseView=null;
function updateChaseView(dt){
 const altitude=height+rideLift(travel)+flightLift;
 const lift=altitude-.9*(1-exp(-.65*altitude));
 const pull=smoothUnit(altitude/7),grade=incline(travel);
 if(!chaseView){
  chaseView={anchor:lift,lift,pull,grade};return
 }
 const c=chaseView;
 // The flight curve already eases in and out. A second filter would lag far behind it.
 if(flightActive()||droppingFlight)c.anchor=c.lift=lift;
 // Two damped stages absorb the velocity changes on a second jump and touchdown.
 const follow=1-exp(-dt*(drop||droppingFlight?41:21));
 c.anchor=mix(c.anchor,lift,follow);
 c.lift=mix(c.lift,c.anchor,follow);
 c.pull=mix(c.pull,pull,1-exp(-dt*5));
 c.grade=mix(c.grade,grade,1-exp(-dt*7))
}
function raceCamera(aspect){
 if(!chaseView)updateChaseView(0);
 const {lift,pull,grade}=chaseView,portrait=aspect<1;
 const road=onRoad(travel,lane*(.48+.22*speedFx));
 const back=(portrait?8.4:6.55)+pull*(portrait?1.4:1.85);
 const low=smoothUnit(v/6)*(1-smoothUnit((v-9)/9));
 const up=(portrait?4.5:3.35)+lift+pull*1.88-.25*speedFx-.24*low;
 // Move the eye and aim point together. Only the smoothed pullback and grade affect pitch.
 const slope=clamp(.26-.042*speedFx+.122*pull-.54*grade*(1-.8*pull),.15,.43);
 const bend=clamp((heading(travel+21)-heading(travel))*2.85,-.84,.84);
 const eye=tf(road,[-back,up,0]),targetPos=tf(road,[4,up-slope*(back+4),bend]);
 const F=(portrait?min(1.85,aspect*3.25):min(2.05,aspect*1.48))*(1-.075*rush-.155*speedFx);
 return {eye,targetPos,F}
}
function prepareRoad(){
 for(let i=0;i<96;i++)elevations[i]=elevation(travel+2*(i-20));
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
 return basis([c,0,s],Y,[-s,0,c],[at(0)-z*s,elevation(x),at(1)+z*c])
}
function deform(enable){
 num('bendRoad',+enable);
 if(enable){num('riderArc',pathAngle%T);gl.uniform4fv(loc('roadPath[0]'),routeSamples);gl.uniform1fv(loc('elevations[0]'),elevations)}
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
const skyRail=batch(()=>{
 for(let s of sides){
  box([0,4.65,6.12*s],[2.14,9.4,.69],0x354860,2);
  box([-1.1,5,6.11*s],[.08,7.5,.15],teal,15);
  cyl([0,5.5,6.12*s],[0,8.96,3.43*s],.34,0x526680,2,8);
  box([1.45*s,9.47,0],[.11,.13,64],steel,1);
  box([2.04*s,9.1,0],[.15,.18,64],amber,15)
 }
 box([0,9,0],[4,.66,64],0x253855,2)
});
const shuttle=batch(()=>{
 box([0,1.38,0],[8.85,2.62,2.94],cream);
 box([0,2.78,0],[7.1,.25,2.42],0x496379,2);
 for(let s of sides){
  box([0,.64,s*1.48],[8.72,.31,.09],0xf55536);
  for(let j=-3;j<=3;j++){
   box([1.19*j,1.71,1.48*s],[1.04,1.1,.16],0x164767,17);
   box([1.19*j,2.02,1.58*s],[.85,.07,.04],0x80eaff,15)
  }
  box([4.43*s,1.67,0],[.09,1.3,2.62],0x153861,17);
  for(let a of sides)ball([4.49*s,.69,.99*a],.14,white,15,8,4)
 }
});
const turnRing=batch(()=>{
 under(ry(P/2),()=>{
  ring(O,1.17,.072,0x21ead0,15,32,6);
  for(let j=0;j<8;j++)ball([1.18*cos(j*P/4),1.18*sin(j*P/4),0],.103,white,15,7,4)
 })
});
function showJunctions(){
 for(let g of bends){
  let d=g.x-travel;
  if(d< -30||d>104)continue;
  draw(sideStreet,M(onRoad(g.x),scale(1,1,-g.dir)));
  if(floor(g.x/leg)%2===0&&!clearOverhead(g.x+4)){
   const crossing=onRoad(g.x+4);
   draw(skyRail,crossing);
   for(let j=0;j<3;j++){
    const offset=(clock*11+g.x)%96-39-j*9.16;
    draw(shuttle,M(crossing,tr(0,9.53,offset*g.dir),ry(-g.dir*P/2)))
   }
  }
  if(g.accepted&&d> -9)draw(turnRing,M(onRoad(g.x+10,g.exitZ),tr(0,1.15,0)));
  for(let off of [-11,0,14])if(d+off> -2)draw(turnSign[g.dir===1?1:0],onRoad(g.x+off))
 }
}
const cornerLeadTime=()=>1.42+(form===4?.24:0);
function atCorner(){return bends.find(g=>!g.done&&g.x-travel>0&&(g.alert||(g.x-travel)/roadSpeed()<cornerLeadTime()))}
function protectLandingTurn(){
 // Flight controls steer in the air, so a late landing cannot give the full turn cue.
 const limit=travel+roadSpeed()*cornerLeadTime();
 for(const g of bends)if(!g.done&&g.x<limit)g.landingGrace=true
}
function cornerTick(){
 for(let g of bends){
  if(g.done||travel<g.x)continue;
  g.done=true;
  if(flightActive()||droppingFlight)continue;
  tideTurn(g);
  if(g.accepted||glory){turnStreak++;if(glory)points+=250;points+=100+min(turnStreak,5)*25;addLight(13);say('完美转弯 ×'+turnStreak,.81);sfx('perfect')}
  else if(!g.landingGrace){turnStreak=combo=0;damage=form===3?.38:1.29;v*=form===3?.95:.73;if(teaching)say('错过路口 · 自动纠偏',1);sfx('skid')}
 }
 if(flightActive()||droppingFlight)return;
 let g=atCorner();
 if(!g)return;
 if(!g.alert){g.alert=true;sfx(g.dir<0?'turnLeft':'turnRight')}
 if(g.accepted){
  steer+=g.dir*.074*smoothUnit(1-(g.x-travel)/14);
  if(g.exitZ==null){
   g.exitZ=to*2.7;
   for(let offset of [3,6,9,12]){
    const e=put(g.x+offset,to*mirror,'coin');e.lift=-.08
   }
  }
 }
 notice=!teaching?(g.accepted?'✓':g.dir<0?'↰':'↱'):g.accepted?'✓ 已锁定'+(g.dir<0?'左转':'右转'):g.dir<0?'↰ 路口左转 · 左滑':'路口右转 · 右滑 ↱';
 cueClass=g.accepted?'laneCue':'now'
}
