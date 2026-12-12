s=open('ride.js').read().split('function step(dt)')[0]+open('ride.js').read().split('function step(dt)')[1].split('function render(){')[1].split('// All interface')[0].join(['function render(){',''])
s=s.replace('for(let j=0;j<3;j++)band','for(let z of [-1.35,1.35])for(let j=0;j<3;j++)band').replace(',-.071,.071,.006,.006,0xffdf88',',z-.05,z+.05,.006,.006,0xfff1c8')
s=s.replace('tr(0,bump,0),rx(lean+wobble)','tr(0,bump+height,0),rx(lean+wobble+kick),rz(pitchJump+abs(kick)*.27)')
s=s.replace(' let look=unit', ''' if(state==='home'){
 let phone=aspect<=1;
 let shift=phone?0:-min(1.48,.385*aspect*1.56);
 let pivot=tf(base,[0,phone?.23:.93,0]),side=tf(base,[sin(an),0,-cos(an)],0);
 targetPos=add(pivot,mul(side,shift));eye=add(targetPos,tf(base,mul([cos(an),.13,sin(an)],phone?6.7:4.48),0));
 F=phone?min(3.15,aspect*5.75):3.28
 }else{
 let road=place(a,lane*.45);
 eye=tf(road,[-5.6,3.26+height*.14,0]);targetPos=tf(road,[4.9,.66,.33]);F=min(2.37,aspect*1.48);
 if(aspect<1){F=1.53;eye=tf(road,[-8.4,4.5,0]);targetPos=tf(road,[4.1,1.29,.28]);F=min(1.85,aspect*3.25)}
 }
 if(state!=='home'){
   eye[1]+=tremor*.105*sin(clock*89);targetPos[1]+=tremor*.058*cos(clock*96);
   eye=add(eye,tf(base,[0,0,tremor*.11*cos(clock*71)],0));
   F*=1-.075*rush;
 }
 let look=unit''')
s=s.replace('nearby(true);','nearby(true);course(true);').replace('flock();num','flock();course(false);num')
open('game.html','w').write(open('gamehead').read()+s+open('goodies.js').read()+open('gameplay').read()+'</script></body></html>')
