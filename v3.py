from pathlib import Path as L
def read(s):return L(s).read_text()
base=read('game.html')
h=read('gamehead')
assert base.startswith(h)
s=base[len(h):].split("let state='home'")[0]
h=h.replace('海岸冲刺','海岸冲刺 · 无尽挑战').replace('左右滑动换道，上滑跳跃。集齐 5 枚闪电获得护盾。','左右滑换道　↑ 上滑跳跃　↓ 下滑俯身')
h=h[:h.index('<div id="controls"')]+h[h.index('<div id="overlay"'):]
h=h.replace('<div id="wash">','<canvas id="fx"></canvas><div id="wash">').replace('</style>',read('v3.css')+'</style>').replace('<p></p><div class="row">','''<p></p><div id="mixers" hidden>
<label>音效<input id="fxvol" type="range" min="0" max="100" value="80"></label>
<label>音乐<input id="bgvol" type="range" min="0" max="100" value="60"></label></div><div class="row">''')
h=h.replace('切换音效','切换声音').replace('疾风骑行 · 海岸冲刺 · 无尽挑战','疾风骑行 · 海岸冲刺')
import re
h=re.sub(r'#controls(?: button)?\{[^}]*\}|#jump\{[^}]*\}','',h.replace(',#controls{','{'))
h=h.replace('<div id="msg">','<div id="guide" hidden>← 左右换道 →　 ↑ 跳跃　 ↓ 俯身</div><div id="msg">')
s=s.replace('rz(-.066+.011','rz(-.066-.925*duck-.078*speedFx-.062*rebound+.011').replace('-.211,.759','-.211-.105*duck,.759-.025*rebound').replace('+.24*steer','+.24*steer').replace('[.03,-1,.84*s]','[.03-duck*.6,-1,(.84+duck)*s]')
s=s.replace('F*=1-.075*rush;', '''F*=1-.064*rush-.079*speedFx;
   eye[1]+=speedFx*.56-.07*rebound+speedFx*.008*sin(clock*68);
   targetPos[1]+=.27*speedFx;
   targetPos=add(targetPos,tf(base,[0,0,1.09*speedFx],0));''')
s=s.replace('pass?2:6','pass?2:9').replace('i=pass?-2:-6','i=pass?-2:(state==="home"?-6:-2)')
s=s.replace('for(let j=0;j<170;j++)','for(let j=0;j<88;j++)')
s=s.replace('2048','1536') if s.count('2048')<10 else s
s=s.replace('2470000','1890000').replace('devicePixelRatio,1.8','devicePixelRatio,1.6')
s=s.replace('outc*=1.-.23','''outc+=vec3(.02,.44,.56)*exp(-1.6*abs(q.x+1.))*exp(-9.*q.z*q.z)*smoothstep(.0,.8,-q.x)*sprint;
  outc*=1.-.23''').replace('uniform mat4 local;', 'uniform mat4 local;uniform float sprint;')
if 'uniform float sprint;' not in s:s=s.replace('vec3 outc=base*lit*ao;','vec3 outc=base*lit*ao;').replace('atmos+\x60\n','atmos+\x60\nuniform float sprint;\n')
s=s.replace('common(main);','common(main);num("sprint",speedFx+1.5*rush);')
s=s.replace('if(k==15||k==25)outc+=base*(.68+night*.64);','if(k==15||k==25)outc+=base*(.68+night*.64);')
s=s.replace('].map(c=>batch','].map(c=>batch')
s=s.replace('const blocks=[],count=48','const blocks=[],foliage=[],count=48').replace(' under(place((a+b)/2),()=>{',' }))\n foliage.push(batch(()=>{\n under(place((a+b)/2),()=>{')
s=s.replace('draw(blocks[j])',"""draw(blocks[j]);
   let section=floor(max(0,(center+i+.5)*T*radius/count)/500);
   let area=(section+tracks[stage].offset)%zones.length;
   if(state==='home'||area<2||area===6)draw(foliage[j])""")
s=s.replace('let road=place(a,lane*.45);','let road=place(a,lane*(.48+.22*speedFx));')
s=s.replace('1.09*speedFx','.87*speedFx')
s=s.replace('F=phone?min(3.15,aspect*5.75)','F=phone?min(3.15,aspect*(innerHeight<660?5.16:5.75))')
s=s.replace('phone?.23:.93','phone?(innerHeight<660?.037:.23):.93')
s=s.replace("function size(){","let resFactor=1,forcePaint=true;function size(){\n forcePaint=true;").replace('sqrt(1890000/(innerWidth*innerHeight)))','sqrt(1890000/(innerWidth*innerHeight)))*resFactor')
L('v3.html').write_text(h+s+read('sounds.js')+read('zones.js')+read('race.js')+'</script></body></html>')
