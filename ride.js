'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],canvas=$('#world'),gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){document.body.textContent="请使用开启硬件加速、支持 WebGL 2 的浏览器。";throw Error('WebGL 2')}
const {sin,cos,tan,atan2,acos,sqrt,hypot,abs,min,max,floor,exp,PI:P}=Math,T=P*2;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(...a),unit=a=>mul(a,1/(len(a)||1)),lerp=(a,b,k)=>add(a,mul(sub(b,a),k)),X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0];
const basis=(x,y,z,p=O)=>[...x,0,...y,0,...z,0,...p,1],tr=(x,y,z)=>basis(X,Y,Z,[x,y,z]),I=tr(0,0,0),rx=a=>basis(X,[0,cos(a),sin(a)],[0,-sin(a),cos(a)]),ry=a=>basis([cos(a),0,-sin(a)],Y,[sin(a),0,cos(a)]),rz=a=>basis([cos(a),sin(a),0],[-sin(a),cos(a),0],Z),scale=(a,b,c)=>basis([a,0,0],[0,b,0],[0,0,c]);
function mm(a,b){let m=[];for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)m.push(a[i]*b[j]+a[i+4]*b[j+1]+a[i+8]*b[j+2]+a[i+12]*b[j+3]);return m}
const M=(...l)=>l.reduce(mm),tf=(m,p,w=1)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]*w);
function view(p,dir){let z=unit(mul(dir,-1)),x=unit(cross(Y,z)),y=cross(z,x);return [[x,y,z].map(a=>a[0]).concat(0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,p),-dot(y,p),-dot(z,p),1),x,y]}
function persp(f,aspect){return [f/aspect,0,0,0,0,f,0,0,0,0,-1.00013,-1,0,0,-.044,0]}
let seed=775;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),rn=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
const cache={};function rgb(c){return typeof c=='number'?(cache[c]??=[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]):c}
function program(v,f){
 const p=gl.createProgram();for(let [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){let sh=gl.createShader(t);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
}
let current,locations;function use(p){gl.useProgram(current=p);locations=p.loc??={}}
const loc=n=>locations[n]??=gl.getUniformLocation(current,n),mat=(n,v)=>gl.uniformMatrix4fv(loc(n),false,v),vec=(n,v)=>gl.uniform3fv(loc(n),v),num=(n,v)=>gl.uniform1f(loc(n),v);
const vbase=`
layout(location=0) in vec3 pos;layout(location=1) in vec3 norm;layout(location=2) in vec3 col;layout(location=3) in float kind;layout(location=4) in vec2 uv;
uniform mat4 model,vp;uniform float time,neck;
vec3 point(){
 vec3 pt=pos;
 if(neck!=0.){
 float f=smoothstep(.73,.861,pt.y),a=neck*f;
 pt.x-=.076;pt.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*pt.xz;pt.x+=.076;
 pt.y+=f*.0035*sin(time*2.24);
 }
 vec3 p=(model*vec4(pt,1)).xyz;
 if(kind==10.||kind==11.)p.x+=uv.y*(.65*sin(2.*time+p.z*.73)+.35*sin(3.7*time+p.x*1.22));
 if(kind==12.)p.xz+=vec2(1.,.38)*sin(.008*time)*38.;
 return p;
}`;
const depth=program(vbase+`void main(){gl_Position=vp*vec4(point(),1);}`,`void main(){}`);
const atmos=`
uniform vec3 sun,zen,haze,ambient,light,eye;
uniform float night,time;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 sky(vec3 d){
 float h=pow(sat(d.y*2.95),.55),s=max(dot(sun,d),0.);
 vec3 c=mix(haze,zen,h);
 c+=light*(.25*pow(s,7.)+.38*pow(s,90.)+.6*pow(s,600.));
 c+=vec3(1.,.98,.88)*smoothstep(.99935,.9997,s);
 if(night>.05&&d.y>0.){vec2 p=d.xz/(d.y+.35)*215.;float v=hash(floor(p));c+=night*smoothstep(.995,1.,v)*(1.-smoothstep(.02,.24,length(fract(p)-.5)))*smoothstep(0.,.2,d.y);}
 return c;
}`;
const skyProg=program(`out vec2 xy;void main(){xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(xy,1,1);}`,atmos+`in vec2 xy;out vec4 color;uniform vec3 right,up,look;void main(){color=vec4(sky(normalize(look+right*xy.x+up*xy.y)),1.);}`);
const main=program(vbase+`
out vec3 w,n,c;out vec2 st;flat out int k;
void main(){w=point();vec3 nn=norm;float a=neck*smoothstep(.73,.861,pos.y);nn.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*nn.xz;n=mat3(model)*nn;c=col;st=uv;k=int(kind+.5);gl_Position=vp*vec4(w,1);}`,atmos+`
in vec3 w,n,c;in vec2 st;flat in int k;out vec4 color;
uniform highp sampler2DShadow shadow; uniform mat4 lv,local; uniform float form,lines;
uniform vec3 suit,side,trim;
float visibility(vec3 N){
 vec3 q=(lv*vec4(w+N*.002,1)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));if(edge>.5||q.z>=1.||q.z<=0.)return 1.;
 q.z-=.00014+.00036*(1.-max(0.,dot(N,sun)));
 vec2 t=vec2(.65/2048.,.31/2048.);
 float f=texture(shadow,q+vec3(t,0))+texture(shadow,q-vec3(t,0))+texture(shadow,q+vec3(-t.y,t.x,0))+texture(shadow,q+vec3(t.y,-t.x,0));
 return mix(.25*f,1.,smoothstep(.39,.5,edge));
}
void main(){
 vec3 V=eye-w;float dist=length(V);V/=dist;
 vec3 N=normalize(n);if(dot(N,V)<0.&&k!=10&&k!=12&&k!=16)N=-N;
 vec3 base=c;float gloss=.09,metal=0.,ao=1.,shine=28.;
 bool gold=form==2.,multi=form==0.;
 vec3 alloy=gold?vec3(1.,.87,.31):vec3(.94,.875,.878);
 vec3 yellow=vec3(1.,.814,.29);
 if(k==1||k==2||k==3||k==4||k==5||k==6){
  metal=k==2?.22:.67;gloss=.65;shine=68.;
  if(k==3||k==4)base=alloy*c;
  if(k==4)base=(form==4.?vec3(.19,.18,.22):vec3(.97,.69,.25))*c;
  if(k==5)base=gold?vec3(.83,.56,.08):vec3(.31,.32,.41);
  if(k==6)base=trim;
 }
 if(k==20){
  float a=abs(st.x),h=st.y,f=abs(sin(a)),front=max(0.,cos(a));
  float collar=552.+108.*pow(f,.82)+36.*(1.-front);
  float top=327.+134.*(1.-pow(1.-f,2.1))+29.*f;
  float bottom=134.+159.*pow(f,.84)+64.*f*f*f;
  float cut=.74-.137*sin((h-91.)*.014);
  base=mix(suit,side,smoothstep(cut,cut+.008,f)*(1.-smoothstep(313.,430.,h))*smoothstep(60.,180.,h));
  if(h>top)base=side;
  if(h>bottom&&h<top){base=trim;metal=.18;gloss=.21;}
  if(multi||gold){
    if(h>top&&h<top+43.)base=suit;
    if(h>collar-242.+365.*f)base=suit;
  }
  if(h>collar){base=yellow;gloss=.065;ao*=1.-.16*smoothstep(725.,865.,h);}
  ao*=.75+.25*smoothstep(0.,225.,h);
  ao*=1.-.24*exp(-pow(abs(a-1.24)*3.4,2.)-pow(abs(h-488.)*.015,2.))-.13*exp(-pow(abs(a-.8)*4.1,2.)-pow(abs(h-145.)*.015,2.));
  if(h<collar&&dist<5.)base+=.025*(hash(floor(vec2(a*880.,h*2.3)))-.5);
 }
 if(k==21||k==22){
  float u=st.x,v=st.y;
  base=side;
  if(k==21){
   if(multi||gold)base=mix(side,suit,smoothstep(.03,.06,cos(v+u*2.8)));
   if(u<.26+.105*cos(v)||abs(u-.724-.073*cos(v))<.084)base=trim;
  }else{
   if(multi||gold)base=mix(suit,side,smoothstep(-.05,.02,sin(v+u*4.)));
   if(abs(u-.515-.1*cos(2.*v))<.092+.055*cos(v)||u>.932+.055*cos(2.*v))base=trim;
  }
  ao*=.8+.2*smoothstep(0.,.36,u);
 }
 if(k==23){base=yellow;gloss=.08;}
 if(k==24){float r=length(st);
  base=mix(vec3(.82,.93,.43),vec3(.28,.43,.108),r*r);
  base=mix(vec3(.019,.012,.038),base,smoothstep(.531,.563,r));gloss=.48;shine=115.;
  base+=vec3(.86)*exp(-225.*dot(st-vec2(.19,.34),st-vec2(.19,.34)));
 }
 if(k==25){float r=length(st);base=mix(gold?vec3(1.,.65,.03):vec3(.022,.31,1.),vec3(1.),pow(sat(1.-r),1.9));gloss=.8;shine=95.;}
 if(k==7){
  float a=noise(w.xz*9.)*.05+noise(w.xz*1.1)*.048+.045*(hash(floor(w.xz*360.))-.5);
  base+=a-.045;gloss=.025;
 }
 if(k==8)gloss=.34;
 if(k==9){base*=.79+.25*noise(w.xz*.51)+.096*noise(w.xz*6.);}
 if(k==10||k==11)gloss=.03;
 if(k==13){
  vec2 p=w.xz*vec2(.7,3.);float f=noise(p+time*.5)*.55+noise(p*3.-time*.81)*.32+noise(p*9.+time)*.13;
  base=mix(vec3(.005,.35,.67),vec3(.07,.835,.82),sat(1.16-dist*.027+f*.32));N=normalize(vec3(.09*(f-.5),1.,.32*(f-.5)));
  base+=smoothstep(.71,.81,f)*.75;gloss=.52;shine=210.;
 }
 float sh=dist<24.?visibility(N):1.;
 vec3 r=reflect(-V,N);
 float nl=dot(sun,N),fr=pow(1.-abs(dot(N,V)),3.);
 vec3 hemi=mix(vec3(.74,.68,.73),vec3(1.12,1.16,1.24),N.y*.5+.5);
 vec3 lit=ambient*hemi+light*(.76*max(0.,nl)+.18*max(0.,.5+.5*nl))*sh;
 if(k==20||k==21||k==22||k==23||k==24){
    float bounce=pow(max(0.,dot(N,normalize(V+vec3(.02,.70,.13)))),2.);
    lit+=(.086+.17*night)*bounce+.047*fr;
    if((k==20&&st.y>595.)||k==23)lit+=vec3(.155,.131,.073)*(1.-.84*max(0.,nl)*sh);
 }
 if(k>=20||k==3||k==4||k==5){lit+=vec3(.062,.056,.041)+.23*night;lit+=.077*max(0.,dot(V,N));}
 vec3 outc=base*lit*ao;
 if(k==20||k==21||k==22){outc+=vec3(.074,.068,.081)*pow(1.-abs(dot(N,V)),2.)*(1.-.65*night);}
 if(k==25){
 vec2 ab=abs(st);outc+=.18*vec3(1.)*pow(max(0.,1.-min(ab.x,ab.y)),17.)*(1.-length(st));
 }
 if(metal>0.){
  vec3 env=mix(vec3(.24,.208,.26),haze,smoothstep(-.42,.04,r.y));
  env=mix(env,zen,smoothstep(.04,.85,r.y)*.77);
  env+=vec3(.8)*pow(max(0.,dot(normalize(vec3(-.3,.65,.38)),r)),14.)+.38*pow(1.-abs(r.y-.23),18.);
  outc=mix(outc,base*(.35+env*.81)*(.66+.34*sh),metal);
 }
 outc+=light*sh*gloss*pow(max(0.,dot(r,sun)),shine);
 outc+=vec3(.80,.92,1.)*(gloss*(.5+.34*metal)*pow(max(dot(r,normalize(vec3(.5,.72,.4))),0.),shine*.48)+fr*(.085+metal*.36))*(1.-.5*night);
 if(k==12){outc=mix(mix(haze,zen,.086),vec3(1.1,1.09,1.05)*(.77+.29*light),smoothstep(-1.15,.35,N.y+.32*nl+.55))*(1.-.72*night);}
 if(k==14)outc=mix(outc,vec3(1.35,1.04,.48)*c.r,night);
 if(k==15||k==25)outc+=base*(.68+night*.64);
 if(k==7||k==8){
  vec3 q=(local*vec4(w,1)).xyz;
  outc*=1.-.23*exp(-2.2*q.x*q.x-6.*q.z*q.z)-.46*exp(-54.*pow(abs(q.x)-.55,2.)-460.*q.z*q.z);
  outc+=night*vec3(.47,.435,.3)*smoothstep(.45,2.,q.x)*exp(-.044*(q.x-3.)*(q.x-3.)-q.z*q.z*4./max(.2,q.x));
 }
 float fog=1.-exp(-max(0.,dist-4.)*(k==12?.001:k==13?.009:k==16?.0105:.012));
 outc=mix(outc,haze,fog);
 if(lines>.5)outc=mix(outc,vec3(.25,.93,1.),.29);
 outc=min(outc,vec3(.835))+.165*(1.-exp(-max(outc-.835,0.)*6.06));color=vec4(outc,1.);
}`);
const sm=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,sm);
gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
for(let [k,v] of [['TEXTURE_MIN_FILTER','LINEAR'],['TEXTURE_MAG_FILTER','LINEAR'],['TEXTURE_WRAP_S','CLAMP_TO_EDGE'],['TEXTURE_WRAP_T','CLAMP_TO_EDGE'],['TEXTURE_COMPARE_MODE','COMPARE_REF_TO_TEXTURE'],['TEXTURE_COMPARE_FUNC','LEQUAL']])gl.texParameteri(gl.TEXTURE_2D,gl[k],gl[v]);
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sm,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)throw Error("深度缓冲初始化失败");
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
// Geometry is built in local coordinates. A batch owns its triangle and edge lists.
let data=[],idx=[],B=I;
function vertex(p,n,c,k=0,u=0,v=0){
 if(B!==I){p=tf(B,p);n=tf(B,n,0)}
 data.push(...p,...n,...rgb(c),k,u,v)
}
function batch(fn,reuse){
 data=[];idx=[];B=I;fn();
 const o=reuse||{vao:gl.createVertexArray(),vb:gl.createBuffer(),ib:gl.createBuffer(),eb:gl.createBuffer()};
 gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),reuse?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
 if(!reuse||idx.length!==o.count){
  for(let [i,s,offset] of [[0,3,0],[1,3,12],[2,3,24],[3,1,36],[4,2,40]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,48,offset)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW);
  o.count=idx.length;o.edge=false;
 }
 gl.bindVertexArray(null);return o
}
function draw(o,m=I,wire=false){
 num('neck',o===rider?.164+.096*cos(clock*.69):0);mat('model',m);gl.bindVertexArray(o.vao);
 if(wire&&!o.edge){
  const si=new Uint32Array(o.count),edges=new Uint32Array(2*o.count);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,si);
  for(let i=0,j=0;i<si.length;i+=3){let a=si[i],b=si[i+1],c=si[i+2];edges[j++]=a;edges[j++]=b;edges[j++]=b;edges[j++]=c;edges[j++]=c;edges[j++]=a}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,edges,gl.STATIC_DRAW);o.edge=true
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wire?o.eb:o.ib);gl.drawElements(wire?gl.LINES:gl.TRIANGLES,o.count*(wire?2:1),gl.UNSIGNED_INT,0)
}
function grid(a,b,fn){
 let q=data.length/12;
 for(let j=0;j<=b;j++)for(let i=0;i<=a;i++,q++){
  fn(i/a,j/b,i,j);
  if(i<a&&j<b)idx.push(q,q+1,q+a+1,q+1,q+a+2,q+a+1)
 }
}
function surf(a,b,f,c,k=0,uv=(u,v)=>[u,v]){
 grid(a,b,(u,v)=>{
 let e=.00012,p=f(u,v),n=unit(cross(sub(f(min(1,u+e),v),f(max(0,u-e),v)),sub(f(u,min(1,v+e)),f(u,max(0,v-e)))));
 vertex(p,n,typeof c=='function'?c(u,v):c,k,...uv(u,v))
 })
}
function face(a,b,c,d,col,k=0,wind=0){
 let q=data.length/12,n=unit(cross(sub(b,a),sub(c,a)));
 vertex(a,n,col,k);vertex(b,n,col,k);vertex(c,n,col,k,0,wind);if(d)vertex(d,n,col,k,0,wind);
 idx.push(q,q+1,q+2);if(d)idx.push(q,q+2,q+3)
}
function box(p,r,c,k=0){
 let pts=Array.from({length:8},(_,j)=>add(p,r.map((v,i)=>v*((j>>i&1)-.5))));
 for(let [a,b,d,e] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])face(pts[a],pts[b],pts[d],pts[e],c,k)
}
function ball(p,r,c,k=0,a=20,b=14,wind=0){
 if(typeof r=='number')r=[r,r,r];
 grid(a,b,(u,v)=>{
 let t=u*T,g=(v-.5)*P,n=[cos(t)*cos(g),sin(g),sin(t)*cos(g)];
 vertex(add(p,n.map((x,i)=>x*r[i])),unit(n.map((x,i)=>x/r[i])),c,k,0,wind*(.45+v*.65))
 })
}
function frame(axis,ref){let e=unit(axis),a=unit(cross(e,ref||(abs(e[1])<.89?Y:Z)));return [a,cross(e,a)]}
function cyl(p,q,r,c,k=0,m=12,r2=r,caps=true){
 let e=sub(q,p),d=unit(e),[a,b]=frame(e),t=(r-r2)/len(e);
 grid(m,caps?5:1,(u,v,i,j)=>{
 const h=caps?j:2+j,n=add(mul(a,cos(u*T)),mul(b,sin(u*T)));
 vertex(add(h<3?p:q,mul(n,h==0||h==5?0:h<3?r:r2)),h<2?mul(d,-1):h>3?d:unit(add(n,mul(d,t))),c,k)
 })
}
function ring(p,R,r,c,k=0,m=64,n=9,width=1,lo=0,hi=T){
 grid(m,n,(u,v)=>{
 let t=mix(lo,hi,u),g=v*T,x=cos(t),y=sin(t),a=cos(g),b=sin(g);
 vertex(add(p,[(R+r*a)*x,(R+r*a)*y,r*b*width]),unit([x*a,y*a,b/width]),c,k)
 })
}
function curve(path,t){
 let x=clamp(t)*(path.length-1),i=min(path.length-2,floor(x)),a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(path.length-1,i+2)],f=x-i;
 return a.map((v,j)=>b[j]+.5*f*(c[j]-v+f*(2*v-5*b[j]+4*c[j]-d[j]+f*(3*(b[j]-c[j])+d[j]-v))))
}
function hose(path,r,c,k=0,n=10,s=20,ref){
 let a,rows=[];
 for(let i=0;i<=s;i++){
 let t=i/s,p=curve(path,t),d=unit(sub(curve(path,t+.0002),curve(path,t-.0002)));
 a=i?unit(sub(a,mul(d,dot(a,d)))):frame(d,ref)[0];
 rows.push([p,a,cross(d,a),typeof r=='function'?r(t):r])
 }
 grid(n,s,(u,v,i,j)=>{
 let [p,a,b,h]=rows[j],l=u*T,N=add(mul(a,cos(l)),mul(b,sin(l)));
 let prev=rows[max(0,j-1)],next=rows[min(s,j+1)],tangent=sub(add(next[0],mul(add(mul(next[1],cos(l)),mul(next[2],sin(l))),next[3])),add(prev[0],mul(add(mul(prev[1],cos(l)),mul(prev[2],sin(l))),prev[3])));
 vertex(add(p,mul(N,h)),unit(cross(add(mul(a,-sin(l)),mul(b,cos(l))),tangent)),c,k,v,l)
 })
}
function under(m,fn){let saved=B;B=mm(B,m);fn();B=saved}
const white=0xffffff,black=0x141925,steel=0xb4c2d0,chrome=0xeff8ff,graf=0x273343,teal=0x00d3cf,deep=0x007c92,amber=0xffb125,skin=0xffcd40;
const sides=[-1,1];
// Sculpted pear silhouette. Units in the profile correspond to the front elevation.
const U=.00119,profile=[
 [0,7,6,0],[9,90,82,0],[29,151,145,2],[71,220,211,8],[135,277,248,16],[208,307,268,24],[264,306,266,26],[335,287,247,30],[420,251,219,33],[503,236,202,34],[550,222,184,37],[606,191,163,43],[667,162,153,55],[704,155,149,65],[752,152,147,68],[790,146,139,68],[829,130,124,65],[864,97,91,62],[902,39,41,57],[913,1,1,56]
];
function section(h){
 let i=0;while(i<profile.length-2&&profile[i+1][0]<h)i++;
 let p=profile[i],q=profile[i+1],a=profile[max(0,i-1)],d=profile[min(i+2,profile.length-1)],s=q[0]-p[0],t=clamp((h-p[0])/s);
 return [1,2,3].map(j=>mix(p[j],q[j],t*t*(3-2*t))+t*(1-t)*s*((1-t)*(q[j]-a[j])/(q[0]-a[0])-t*(d[j]-p[j])/(d[0]-p[0])))
}
function bodyPt(t,h,off=0){let [w,d,x]=section(h);return mul([x+(d+off)*cos(t),h,(w+off)*sin(t)],U)}
const rider=batch(()=>{
 surf(144,139,(u,v)=>bodyPt((u-.5)*T,v*913),white,20,(u,v)=>[(u-.5)*T,v*913]);
 // Eye domes and smile conform to the cheeks.
 for(let s of sides){
  surf(64,15,(u,v)=>{
   let x=cos(u*T)*v,y=sin(u*T)*v;
   return bodyPt(s*(.602+.261*x),757+y*35.5,1+7.7*sqrt(max(0,1-v*v)))
  },white,24,(u,v)=>[v*cos(u*T),v*sin(u*T)]);
 }
 surf(54,6,(u,v)=>{let a=u*2-1;return bodyPt(.365*a,689+5*a*a+(v-.5)*4.45*(1-a*a),1+.87*sin(P*v))},0x390f0a);
 function rim(t){
  let a=abs(t);
  if(a<.61)return 778+56*sin(a/.61*P*.5);
  if(a<1.45){let x=(a-.61)/.84;return 834-144*x*x*(.44+.56*x*x)}
  return 690+17*(1-exp(-(a-1.45)*3.2))
 }
 function shell(t,v,o=0){
  let h=rim(t),a=v*P/2,[w,d,x]=section(h);
  let f=cos(a),l=sin(a),bump=9*exp(-((abs(t)-.81)**2)/.059)*sin(P*v)**3;
  let g=(1-v)**2.35;
  return mul([mix(48,x,g)+(mix(161,d+5,g)+o+bump)*cos(t)*f,mix(h,932,l)+(o+bump)*l,(mix(162,w+6,g)+o+bump)*sin(t)*f],U)
 }
 surf(144,40,(u,v)=>shell((u-.5)*T,v),white,3);
 surf(144,5,(u,v)=>shell((u-.5)*T,0,-8*v),0xb0a697,3);
 // High swept crest with raised center line and folded sides.
 const fin=[[198,813,1,0],[203,848,17,5],[180,895,30,16],[139,943,37,26],[83,985,36,37],[55,1001,34,43],[25,978,31,34],[-24,938,28,28],[-67,892,19,14],[-102,828,1,0]];
 for(let s of sides){
  surf(26,66,(u,v)=>{
   let [x,h,b,d]=curve(fin,v),a=curve(fin,v-.002),e=curve(fin,v+.002),N=unit([e[1]-a[1],a[0]-e[0],0]),sink=(d+26)*u**1.35;
   return mul([x-N[0]*sink,h-N[1]*sink,s*b*u],U)
  },(u,v)=>mul(rgb(white),.98-.13*u),3);
  // temple shields with recessed inserts
  function ear(u,v,o){
   let h=691+105*v,x=56+(2*u-1)*(26+29*v)+3*v;
   let z=155+13*v+4*sin(P*v)-33*(u-.5)**2+o;
   return mul([x,h,s*z],U)
  }
  surf(14,18,(u,v)=>ear(u,v,0),white,3);
  for(let d=0;d<4;d++)surf(18,5,(u,v)=>ear(d<2?d:u,d<2?u:d-2,-29*v),0xe9e4ea,3);
  surf(20,12,(u,v)=>ear(.48+.228*v*cos(T*u),.54+.28*v*sin(T*u),1.2),white,5);
  // Moulded chest wings, with two narrow inlaid bands.
  function wing(u,v,d=0){
   let a=.038+.253*v,t=mix(a,2.1,u);
   let h=408+110*v+66*(1-exp(-u*9))+76/(1+exp((.52-u)*13))-max(0,u-.76)*135;
   return bodyPt(s*t,h,d+8+6*sin(P*v)+2*sin(P*u))
  }
  surf(64,26,(u,v)=>wing(u,v),white,3);
  for(let edge of [0,1]){
   surf(64,4,(u,v)=>wing(u,edge,-12*v),0xbab6bc,3);
   surf(26,4,(u,v)=>wing(edge,u,-12*v),0xc2babe,3);
  }
  for(let j of [0,1])surf(56,7,(u,v)=>wing(.061+u*.912,.2+j*.375+v*.19,1.65),white,4);
 }
 // Teardrop setting
 surf(72,16,(u,v)=>{let a=u*T,l=cos(a);return bodyPt(v*sin(a)*.169*(1+.28*l),515+v*l*(50-12*l)-3,9+26*(1-v))},white,3);
 surf(72,4,(u,v)=>{let a=u*T,l=cos(a);return bodyPt(sin(a)*.169*(1+.28*l),515+l*(50-12*l)-3,9-12*v)},0xaaa5ba,3);
 surf(64,14,(u,v)=>bodyPt(.144*cos(u*T)*v,517+v*sin(u*T)*28,23+14*(1-v*v)),white,25,(u,v)=>[v*cos(u*T),v*sin(u*T)]);
 surf(64,10,(u,v)=>bodyPt((.15+.014*cos(v*T))*cos(u*T),517+sin(u*T)*(29.5+3*cos(v*T)),22+3*sin(v*T)),white,3);
});
const foot=batch(()=>{
 surf(36,30,(u,v)=>{
  let a=u*T,h=v*P,w=.085*sin(h)**.68*(.85+.24*v);
  return [-.075+.224*v,.039+.004*cos(h)+(.04+.019*cos(h))*Math.sign(cos(a))*abs(cos(a))**.72*sin(h)**.56,w*sin(a)]
 },skin,23);
 ball([-.003,.072,0],[.063,.047,.058],skin,23);
 for(let i=-1.5;i<2;i++){
  ball([.128-.009*i*i,.032,i*.039],[.037,.031-.002*i*i,.023],0xac7534,0,20,14)
 }
});
function hand(s){
 return batch(()=>{
  ball([-.024,.028,.003*s],[.065,.058,.067],skin,23,32,21);
  for(let j=0;j<4;j++){
   let z=s*(j-1.5)*.029,d=.002*(j-1.3)**2;
   hose([[-.033,.048,z],[.006,.053-d,z],[.037-d,.034,z],[.043-d,.002,z],[.027,-.015,z]],.0185,skin,23,14,18,Z);
   ball([.027,-.015,z],.0185,skin,23,14,10)
  }
  hose([[-.05,.038,-s*.034],[-.038,.013,-s*.058],[-.009,-.014,-s*.054],[.012,-.017,-s*.047]],.023,skin,23,14,18);
  ball([.012,-.017,-s*.047],.023,skin,23)
 })
}
const hands=sides.map(hand);
function ik(start,end,a,b,bend){
 let axis=sub(end,start),l=len(axis),dir=unit(axis),along=(a*a-b*b+l*l)/(2*l),away=unit(sub(bend,mul(dir,dot(dir,bend))));
 return add(add(start,mul(dir,along)),mul(away,sqrt(max(0,a*a-along*along))))
}
function limb(p,k,q,isArm,s){
 const arm=isArm,rad=arm?[.012,.093,.105,.093,.089,.086,.074,.058,.048]:[.036,.137,.145,.12,.097,.092,.082,.066,.051],off=arm?.064:.079;
 let f=unit(sub(k,p)),g=unit(sub(q,k));
 let bend=clamp((1-dot(f,g))*.5),soft=arm?.012:.062*bend;
 let path=[add(p,mul(f,-off)),p,lerp(p,k,.31),lerp(p,k,.66),add(k,mul(sub(g,f),soft*.5)),lerp(k,q,.34),lerp(k,q,.6),lerp(k,q,.8),q];
 hose(path,t=>curve(rad.map(x=>[x]),t)[0],white,arm?21:22,32,40,arm?Y:X)
}
// 46 × 16 fixed drivetrain. Both sprockets share the same roller pitch.
const R=.312,rear=[-.56,R,0],front=[.565,R,0],pitch=.0127,ratio=46/16,big=pitch*46/T,little=pitch*16/T,chainZ=.089;
function chainDims(d){let t=acos((little-big)/d),run=d*sin(t);return [run,t,2*(run+t*big+(P-t)*little)]}
let spacing=.46;for(let i=0;i<8;i++)spacing+=(104*pitch-chainDims(spacing)[2])/2;
const [run,theta,total]=chainDims(spacing),bb=[rear[0]+sqrt(spacing**2-.028**2),R-.028,0],cr=.148,steerTop=[.416,.868,0],steerAngle=.263,steerAxis=[-sin(steerAngle),cos(steerAngle),0],grip=[.438,1.136,.335];
const wheel=batch(()=>{
 ring(O,.284,.028,0x161b26,0,112,18,1.04);
 for(let s of sides){
  ring([0,0,s*.024],.282,.005,0xb2703f,0,112,10);
  ring([0,0,s*.019],.269,.003,0xdfac72,0,96,8);
  ring([0,0,s*.012],.255,.003,steel,1,96,6);
  for(let a of [0,P]){
   ring([0,0,s*.029],.285,.0024,0xfff7e6,0,14,6,1,a,a+.26);
   for(let i=0;i<3;i++)ring([0,0,s*.016],.263,.0029,teal,2,4,6,1,a+i*.063,a+i*.063+.045)
  }
 }
 ring(O,.262,.012,0x222c3b,2,104,10,1.36);
 for(let j=0;j<88;j++){
  let t=j*T/88;
  under(rz(t),()=>{for(let s of sides)under(rx(s*.56),()=>box([.311,0,s*.008],[.0023,.005,.017],0x262935))})
 }
 cyl([0,0,-.052],[0,0,.052],.018,graf,1,24);
 for(let s of sides)cyl([0,0,s*.031],[0,0,s*.04],.027,steel,1,28);
 for(let j=0;j<28;j++){
  let t=T*j/28,s=j%2?1:-1,a=t+(j%4<2?1:-1)*.85;
  let p=[.023*cos(a),.023*sin(a),s*.038],q=[.253*cos(t),.253*sin(t),0];
  cyl(p,q,.00133,steel,1,5,.00133,false);cyl(lerp(p,q,.952),q,.0024,chrome,1,6,.0024,false)
 }
 cyl([.237,0,0],[.254,0,0],.0035,black);
 // slotted brake rotor
 ring([0,0,-.047],.072,.006,steel,1,72,8,.32);
 ring([0,0,-.047],.061,.0027,chrome,1,54,6,.53);
 for(let j=0;j<12;j++)under(rz(T*j/12),()=>{
  cyl([.017,0,-.047],[.07,.024,-.047],.0037,steel,1,6);
  cyl([.069,0,-.049],[.069,0,-.05],.0022,graf,0,7)
 })
});
function gear(radius,n){
 let p=[0,0,chainZ];
 ring(p,radius-.0065,.006,steel,1,n*2,8,.45);
 for(let j=0;j<n;j++)under(rz(T*j/n),()=>box([radius-.001,0,chainZ],[.009,.0054,.004],chrome,1));
 for(let j=0;j<5;j++)under(rz(T*j/5),()=>{
  cyl([.012,0,chainZ],[radius-.008,.006,chainZ],.009,graf,2,8,.005);
  ball([radius-.015,0,chainZ+.005],.004,steel,1,10,6)
 })
}
const cog=batch(()=>{under(rz(theta+atan2(-.028,bb[0]-rear[0])-.75*ratio-pitch*.5/little),()=>gear(little,16));cyl([0,0,.046],[0,0,.09],.021,black,2,24)});
const crank=batch(()=>{
 under(rz(theta+atan2(-.028,bb[0]-rear[0])+(run-.5*pitch)/big),()=>gear(big,46));
 cyl([0,0,-.114],[0,0,.114],.018,steel,1,24);
 for(let s of sides){
  cyl([0,0,.108*s],[s*cr,0,.108*s],.017,black,2,12,.012);
  cyl([s*cr,0,.1*s],[s*cr,0,.248*s],.007,steel,1,12);
  cyl([0,0,.111*s],[0,0,.117*s],.012,graf,1,18);
  cyl([0,0,.117*s],[0,0,.119*s],.006,chrome,1,8)
 }
});
const pedal=batch(()=>{
 box(O,[.102,.018,.106],graf,2);
 for(let s of sides){
  box([s*.052,0,0],[.006,.012,.079],amber,2);
  for(let j=-2;j<=2;j++)box([s*.043,.01,.019*j],[.006,.005,.005],steel,1)
 }
});
const chassis=batch(()=>{
 const seat=[-.211,.725,0],joint=lerp(bb,seat,.81),low=add(steerTop,mul(steerAxis,-.227)),high=add(steerTop,mul(steerAxis,-.039));
 cyl(bb,seat,.0175,black,2,24);
 cyl(bb,joint,.026,teal,2,24);
 cyl(joint,high,.023,teal,2,22,.028);
 cyl(bb,low,.036,teal,2,24,.033);
 for(let [a,b,c] of [[.14,.28,deep],[.295,.325,white],[.33,.365,amber],[.81,.83,white]])
 cyl(lerp(bb,low,a),lerp(bb,low,b),.0368-.003*a,c,2,24,.0368-.003*b);
 cyl(low,steerTop,.036,teal,2,28);
 cyl(add(low,mul(steerAxis,.064)),add(low,mul(steerAxis,.087)),.0365,white,2,28);
 cyl(add(joint,[0,-.013,0]),add(joint,[0,.01,0]),.029,black,2,20);
 cyl(add(bb,[0,0,-.048]),add(bb,[0,0,.048]),.039,deep,2,24);
 for(let s of sides){
  let h=add(rear,[0,0,.062*s]);
  hose([h,add(h,[.126,-.008,.004*s]),add(bb,[-.12,0,.054*s]),add(bb,[0,0,.029*s])],.014,teal,2,12,14);
  hose([h,add(h,[.12,.095,.003*s]),add(joint,[-.084,-.07,.052*s]),joint],.013,teal,2,12,14);
  cyl(h,add(h,[0,0,.014*s]),.016,chrome,1,12);
  hose([[-.312,.74,s*.043],[-.264,.713,s*.025],[-.157,.714,s*.023],[-.109,.742,s*.022]],.005,steel,1);
 }
 hose([[.47,.65,.042],[.395,.678,.02],[.35,.746,-.02],[.214,.752,-.025],[-.16,.636,-.027],[-.339,.51,-.056],[-.496,.37,-.064]],.003,black,0,7,38);
 for(let s of sides){
  cyl(add(rear,[0,0,s*.024]),add(rear,[0,0,s*.074]),.009,steel,1,14);
  under(M(tr(...bb),rz(atan2(low[1]-bb[1],low[0]-bb[0]))),()=>{
   for(let j=0;j<3;j++){
    let x=.304+.041*j,z=.0348*s;
    face([x,-.017,z],[x+.023,-.017,z],[x+.041,.018,z],[x+.018,.018,z],j===2?amber:white,2)
   }
  })
 }
 box([-.508,.36,-.06],[.052,.058,.028],black,2);
 box([-.5,.37,-.077],[.024,.022,.011],0xec4c26,2);
 // stitched leather saddle
 function saddle(u,v){
 let a=T*u,t=P*v,z=(.064+.042*cos(t)+.016*sin(t*2))*sin(t)**.5;
 return [-.36+.293*v,.746+.036*cos(a)*sin(t)**.52+.011*cos(2*t),sin(a)*z]
 }
 surf(38,32,saddle,0x26212a);
 for(let s of sides)hose(Array.from({length:19},(_,i)=>saddle(s*.273,i/18)),.002,0xa7764a,0,6,28);
 box([-.356,.745,0],[.012,.02,.069],0xff2626,15);
});
const steering=batch(()=>{
 let crown=add(steerTop,mul(steerAxis,-.238));
 cyl(crown,add(steerTop,mul(steerAxis,.123)),.021,black,2,22);
 cyl(steerTop,add(steerTop,mul(steerAxis,.028)),.033,steel,1,24);
 cyl(steerTop,add(steerTop,mul(steerAxis,.015)),.034,black,2,24);
 cyl([.384,.981,0],[.507,1.013,0],.021,graf,2,18);
 for(let s of sides){
  let h=add(front,[0,0,s*.062]);
  hose([h,[.52,.437,.061*s],[.492,.565,.057*s],[.485,.614,.041*s],crown],t=>mix(.014,.023,t),teal,2,16,24);
  cyl(h,add(h,[0,0,.013*s]),.014,steel,1,12);
  hose([[.507,1.013,0],[.507,1.02,.112*s],[.483,1.101,s*.185],[.438,1.136,s*.27],[.438,1.136,s*.411]],.014,graf,1,16,28);
  cyl([.438,1.136,s*.258],[.438,1.136,s*.414],.021,black,0,18);
  for(let i=0;i<12;i++)cyl([.438,1.136,s*(.27+i*.012)],[.438,1.136,s*(.274+i*.012)],.0215,0x333546,0,12,.0215,false);
  cyl([.438,1.136,s*.411],[.438,1.136,s*.421],.022,amber,2,18);
  cyl([.438,1.136,s*.247],[.438,1.136,s*.269],.024,steel,1,18);
  hose([[.438,1.136,s*.251],[.485,1.119,s*.254],[.504,1.107,s*.297],[.494,1.095,s*.376]],.006,steel,1,10,12);
  hose([[.486,1.12,.255*s],[.584,1.05,.183*s],[.61,.91,.043*s],[.485,.787,.032*s],[.482,.65,.05*s],s<0?[.523,.37,-.06]:[.47,.65,.042]],.0038,black,0,7,36)
 }
 cyl(add(front,[0,0,-.071]),add(front,[0,0,.071]),.009,steel,1,16);
 box([.529,.369,-.059],[.048,.052,.026],black,2);
 box([.526,.376,-.074],[.02,.027,.009],0xe8361e,2);
 cyl([.5,1.017,0],[.572,1.017,0],.037,black,2,24);
 cyl([.571,1.017,0],[.578,1.017,0],.031,chrome,15,24);
});
function chainPoint(l){
 let a=atan2(-.028,bb[0]-rear[0]),q;
 if(l<run)q=[little*cos(theta)+l*sin(theta),little*sin(theta)-l*cos(theta),chainZ];
 else if((l-=run)<2*theta*big){let h=theta-l/big;q=[spacing+big*cos(h),big*sin(h),chainZ]}
 else if((l-=2*theta*big)<run)q=[spacing+big*cos(theta)-l*sin(theta),-big*sin(theta)-l*cos(theta),chainZ];
 else {let h=-theta-(l-run)/little;q=[little*cos(h),little*sin(h),chainZ]}
 return add(rear,tf(rz(a),q))
}
function chain(angle){
 let y=(angle*big)%(pitch*2),p=chainPoint(y);
 for(let i=0;i<104;i++){
 let q=chainPoint((y+(i+1)*pitch)%total);
 for(let s of sides){
 let a=add(p,[0,0,s*(i%2?.0035:.0025)]),b=add(q,[0,0,s*(i%2?.0035:.0025)]);
 let n=mul(unit(cross(sub(q,p),Z)),.0035);face(add(a,n),sub(a,n),sub(b,n),add(b,n),i%2?chrome:steel,1)
 }
 cyl(add(p,[0,0,-.005]),add(p,[0,0,.005]),.00325,0x525a63,1,6);p=q
 }
}
// The circuit is closed, including the two verges and the coast below the road.
const radius=93,place=(a,z=0)=>M(ry(-a),tr(0,0,z-radius)),locate=(a,z,y)=>[(radius-z)*sin(a),y,(z-radius)*cos(a)];
function band(a,b,z1,z2,h1,h2,c,k,steps=14){
 grid(steps,1,(u,v)=>{let t=mix(a,b,u),N=unit([sin(t)*(h2-h1),z2-z1,-cos(t)*(h2-h1)]);vertex(locate(t,mix(z1,z2,v),mix(h1,h2,v)),N,c,k)})
}
function rock(p,r,c,s=10,b=6,rough=.17,k=0,wind=0){
 let f=rn(0,20);
 grid(s,b,(u,v)=>{
  let h=v*P-P/2,t=u*T+v*.6,n=[cos(h)*cos(t),sin(h),cos(h)*sin(t)],a=1+rough*(.52*sin(3*t+f+v*5)+.25*cos(5*t-v*8+f)+.23*sin(7*t+f));
  let d=n.map((x,i)=>x*r[i]*a);
  if(k===16)d[1]+=(.49+.45*n[1])*r[1]*(.09*sin(f+d[0]*.45+d[2]*.24)+.05*cos(d[2]*1.63+d[0]*.83));
  vertex(add(p,d),unit(n.map((x,i)=>x/r[i]+rough*.38*sin(f+t*5+v*7+i))),mul(rgb(c),.85+.23*v+.21*(a-1)),k,0,wind*v)
 })
}
function tree(x,h,z,size,type){
 let trunk=0x654533;
 if(type==0){
 cyl([x,h,z],[x,h+size*.78,z],size*.042,trunk,0,7,size*.012,false);
 for(let j=0;j<5;j++){
 let t=2.4*j,e=[x+size*.215*cos(t),h+size*(.68+.15*rand()),z+size*.215*sin(t)];
 cyl([x,h+size*.34,z],e,size*.026,trunk,0,6,.018,false);
 rock(e,[size*.252,size*.23,size*.23],pick([0x5caa3b,0x87b82d,0x468c34,0x86bd3d]),9,6,.25,10,.18)
 }
 rock([x,h+size*.93,z],[size*.28,size*.23,size*.28],0x89c33b,10,7,.24,10,.23)
 }else{
 cyl([x,h,z],[x,h+.56*size,z],.091,trunk,0,6,.045,false);
 rock([x,h+size*.59,z],[size*.112,size*.52,size*.117],pick([0x237357,0x267555,0x316d38]),9,10,.22,10,.16)
 }
}
function villa(x,h,z,w){
 let col=pick([0xffefcd,0xfffbeb,0xffdcaa]),roof=pick([0xe46439,0xc64425,0xb95333]),height=rn(2.9,5.8);
 under(tr(x,h,z),()=>{
 box([0,height*.5,0],[w,height,w*.69],col);
 let r=w*.57,d=w*.397;
 for(let s of sides){
  face([-r,height,s*d],[r,height,s*d],[r,height+1.21,0],[-r,height+1.21,0],roof);
  face([s*w*.5,height,-d],[s*w*.5,height,d],[s*w*.5,height+1.2,0],null,col);
  box([0,height,s*d],[2*r,.15,.14],0x903e31);
  for(let j=-1;j<=1;j++){
   let y=height-1.32,a=w*j*.307;
   box([a,y,s*w*.35],[.83,1.38,.071],0x237084);
   box([a,y,s*w*.36],[.64,1.11,.078],0x43677f,14);
   box([a,y-.65,s*w*.369],[1.1,.112,.21],white);
   box([a,y,s*w*.37],[.06,1.23,.06],white);
   for(let f of sides)box([a+f*.61,y,s*w*.357],[.35,1.23,.1],0x1b7786)
  }
  box([s*w*.502,1.23,0],[.08,2.46,1.23],0x265778)
 }
 box([w*.26,height+.72,0],[.56,2,.62],col);
 box([w*.26,height+1.76,0],[.74,.21,.75],roof)
 })
}
function lightHouse(){
 const red=0xed4428,cream=0xfff8df;
 rock([0,-1.7,0],[8.6,4.12,6.83],0x817865,18,9,.17);
 rock([0,1.16,0],[6.11,1.6,4.92],0x8ba83d,17,6,.18);
 for(let j=0;j<5;j++){
 let t=T*j/5;rock([6*cos(t),-.77,5*sin(t)],[rn(1,3),rn(.5,2.34),rn(1.2,3)],0x717479,8,5,.3)
 }
 for(let j=0;j<5;j++){
  let h=2.5+1.25*j;
  cyl([0,h,0],[0,h+1.25,0],1.18-j*.083,j%2?red:cream,0,28,1.18-(j+1)*.083);
  for(let s of sides)box([0,h+.57,(1.14-j*.083)*s],[.26,.5,.12],0x325074)
 }
 cyl([0,8.75,0],[0,9.09,0],1.16,red,0,32);cyl([0,9.09,0],[0,10.22,0],.64,0xffeb91,14,20);
 for(let i=0;i<12;i++){let t=i*T/12;cyl([cos(t),9,sin(t)],[cos(t),9.71,sin(t)],.036,graf,0,6);if(i%2==0)cyl([.65*cos(t),9,.65*sin(t)],[.65*cos(t),10.25,.65*sin(t)],.055,graf,0,6)}
 under(M(tr(0,9.67,0),rx(P/2)),()=>ring(O,1,.045,graf,0,28,6));
 cyl([0,10.23,0],[0,11.15,0],.98,red,0,28,.06);cyl([0,11,0],[0,11.86,0],.035,graf);
 for(let i=0;i<4;i++)tree(-2.5-rand()*2,1.89,rn(-1,1),rn(1.75,3.8),1)
}
function boat(x,z,s){
 under(M(tr(x,-.64,z),ry(rn(-.9,.9)),scale(s,s,s)),()=>{
 cyl(O,[0,5,0],.045,cream,0,7);ball([.21,-.03,0],[2.22,.5,.65],white,0,12,6);
 box([.21,.14,0],[3.86,.13,1.03],0x225f9e);
 for(let d of sides){
 let a=d<0?1.46:2.04;
 surf(8,7,(u,v)=>[(.09+a*u*(1-v))*d,.72+v*(d<0?3.42:4.15)+u*.21,.46*sin(u*P)*(1-v)],white);
 }
 face([0,5,0],[0,4.69,0],[.88,4.86,0],null,0xff5024)
 })
}
const cream=0xfff5dc;
const distanceScene=batch(()=>{
 face([-310,-0.64,-310],[310,-0.64,-310],[310,-0.64,310],[-310,-0.64,310],white,13);
 for(let i=0;i<65;i++){
 let t=rn(0,T),r=rn(187,220),w=rn(15,41),h=rn(7,18);
 rock([sin(t)*r,-4,cos(t)*r],[w,h,w*.71],pick([0x09355c,0x075070,0x03376a]),26,14,.15,16)
 }
 for(let i=0;i<26;i++){
 let t=T*i/26;under(place(t,rn(-94,-68)),()=>{
 for(let j=0;j<5;j++)rock([rn(-10,10),-1.9,rn(-6,6)],[rn(4,11),rn(1.8,6),rn(4,8)],pick([0x075579,0x1b6370,0x17517e]),19,11,.11,16)
 })
 }
 for(let j=0;j<22;j++){
 let a=T*j/22,r=rn(163,193),h=rn(11,32),size=rn(.35,1.01);
 under(M(ry(a),tr(0,h,-r),scale(size,size,size)),()=>{
  for(let i=0;i<14;i++){
   let x=rn(-22,22),q=1-abs(x)/32;
   rock([x,rn(-.5,3)*q,rn(-5,5)],[rn(5,11),rn(3.5,10)*q,rn(4,9)],white,19,12,.038,12)
  }
  rock([0,-.35,0],[26,2.6,8],white,26,8,.06,12)
 })
 }
 for(let i=0;i<6;i++){
 under(place(i*T/6-.179,-36),()=>under(scale(.77,.77,.77),lightHouse));
 for(let j=0;j<4;j++)under(place((i+.26*j)*T/6+.15,rn(-55,-32)),()=>boat(0,0,rn(.55,1.1)))
 }
 for(let i=0;i<28;i++)under(place(T*i/28,rn(38,72)),()=>{
  rock([0,-1,0],[rn(16,34),rn(9,26),rn(13,24)],pick([0x49774d,0x347056,0x478965]),13,11,.23)
 })
});
const blocks=[],count=48;
for(let i=0;i<count;i++){
 let a=T*i/count,b=a+T/count,l=radius*(b-a);
 blocks.push(batch(()=>{
 band(a,b,-4.7,4.7,0,0,0x555e6a,7);
 for(let s of sides){
  band(a,b,4.2*s-.066,4.2*s+.066,.005,.005,cream,8);
  band(a,b,4.65*s-.12,4.65*s+.12,.01,.01,0xd6cfc2,8);
 }
 for(let j=0;j<3;j++)band(mix(a,b,j/3),mix(a,b,(j+.51)/3),-.071,.071,.006,.006,0xffdf88,8,4);
 band(a,b,-7.3,-4.7,-.2,0,0x92b83a,9);
 band(a,b,-7.9,-7.3,-2.9,-.2,0x8d7a6d,0);
 band(a,b,4.7,8,0,.37,0x9dc941,9);
 band(a,b,8,15,.37,2.41,0x8eb936,9);
 band(a,b,15,37,2.41,4.4,0x7bb43a,9);
 for(let j=0;j<5;j++)under(place(mix(a,b,j/5),-5.14),()=>{
  box([0,.307,0],[.123,.75,.136],0xf9f3dd);
  box([0,.555,0],[.131,.125,.14],0x384a5b);
  box([0,.555,.072],[.085,.075,.019],amber,15)
 });
 for(let h of [.25,.486])band(a,b,-5.18,-5.14,h,h+.055,0xf9f3df,1);
 under(place((a+b)/2),()=>{
  if(i%3!=2)villa(0,1.56,rn(12,15),rn(5.1,7.5));
  if(i%2==0)villa(3,2.9,20,6.5);
  tree(-4.1,.06,7.15,rn(4.9,7.8),i%4==2?1:0);
  for(let j=0;j<5;j++)tree(rn(-5,5),.38,rn(8.6,11),rn(3,6.8),1);
  for(let j=0;j<10;j++)rock([rn(-6,6),.35,rn(7,9)],[rn(.4,1.4),rn(.44,1.23),rn(.52,1.31)],pick([0x64992a,0x5d9424,0x81c233]),10,7,.137,10,.076);
  for(let j=0;j<7;j++)rock([rn(-6,6),-.832,-7.24],[rn(.51,1.56),rn(.65,1.25),rn(.7,1.35)],0x858078,9,6,.158);
  if(i%6==4)tree(0,-.19,-6.73,5.7,0);
  for(let j=0;j<9;j++)rock([rn(-6,6),-.17,rn(-6.81,-5.67)],[rn(.31,.98),rn(.24,.64),rn(.33,.85)],pick([0x8abd31,0x619523,0x9fc433]),9,6,.155,10,.092);
  for(let j=0;j<170;j++){
   let x=rn(-6,6),s=rand()<.5?-1:1,z=rn(4.81,s<0?5.88:7.5)*s,y=(abs(z)-4.7)*(s<0?-.08:.11)-.034,h=rn(.11,.32);
   let c=pick([0xafcd42,0x82b730,0x759d1f,0xc1ce3e]);
   for(let q of [-.12,0,.12])face([x-.035,y,z],[x+.035,y,z+.03],[x+q,y+h,z+.08],null,c,11,.053);
   if(j%3==0){
    let col=pick([0xffdc29,white,0xffac1b,white,0xff7149]);
    ball([x,y+h,z],[.055,.037,.058],col,11,5,3,.036)
   }
  }
 })
 }))
}
const palettes=[
 ['复合型',0xe32b35,0x593588,0xede4e4],['空中型',0x7835be,0x7637b9,0xede9fc],['闪耀型',0xf59c06,0xc49b12,0xffec65],['强力型',0xee1b2d,0xe81d2e,0xf0e9f1],['暗黑型',0x282831,0x282932,0xc4c2cb]];
const lighting=[
 [[.60,.86,-.24],[.017,.484,.978],[.752,.925,1],[.552,.581,.652],[.66,.585,.465],0],
 [[-.48,.27,-.9],[.36,.28,.68],[1.,.64,.433],[.54,.415,.514],[1.05,.597,.265],0.2],
 [[.42,.7,-.7],[.015,.033,.16],[.146,.259,.464],[.197,.25,.395],[.282,.378,.584],1]
];
let spin=false,wire=false,auto=true,running=true,cam=0,form=0,day=0,clock=0,v=22/3.6,travel=0,lane=1.32,pathAngle=0,yaw=0,lean=0,steer=0,frontTurn=0,accel=0,target=22,angle=.799,elev=.119,zoom=1,keys={},dynMesh;
let tColor=lighting[0].map(a=>Array.isArray(a)?a.slice():a);
const seabird=batch(()=>{
 ball([0,0,0],[.194,.065,.068],cream,0,10,7);
 ball([.15,.044,0],[.068,.062,.061],white,0,10,7);
 cyl([.191,.049,0],[.291,.036,0],.026,amber,0,6,.004);
 for(let s of sides)face([-.12,0,s*.04],[-.293,.05,s*.104],[-.243,.04,0],[-.12,0,0],white)
});
const feather=batch(()=>{
 surf(13,9,(u,v)=>[.016+.093*sin(v*4.)-.128*v+.206*(u-.5)*sqrt(1.-v),.145*sin(P*v)+.016*sin(u*P),.676*v],(u,v)=>v<.78?white:graf)
});
function flock(){
 for(let i=0;i<12;i++){
  let a=i*2.39996+clock*(.022+.002*(i%4)),b=place(a,-18-7*sin(i*53+clock*.21));
  let r=M(b,tr(0,4.6+2.37*sin(clock*.62+i)+i%5,0),rx(.18*sin(clock*.81+i))),l=.19+.29*cos(i+clock*4.8);
  draw(seabird,r);for(let s of sides)draw(feather,M(r,rx(-s*l),scale(1,1,s)))
 }
}
function step(dt){
 clock+=dt;
 const throttle=+!!keys.KeyW-+!!keys.KeyS,dir=+!!keys.KeyD-+!!keys.KeyA,brake=!!keys.Space;
 let old=v,limit=target/3.6,drag=.055+.0043*v*v;
 const vmax=500/3.6,boost=max(0,v-6),goalV=throttle>0&&auto?vmax:limit;
 let force=brake?-6.4-.72*boost:throttle<0?-3.4-.48*boost:throttle>0||auto||v>limit?clamp((goalV-v)*3,-3.1-.65*boost,(throttle?2.65:2.05)+.26*max(0,goalV-13)):-drag;
 v=clamp(v+force*dt,0,vmax);
 if(abs(v-goalV)<.01&&!brake&&throttle>=0&&(auto||throttle))v=goalV;
 if(v<.012&&force<=0)v=0;
 accel=mix(accel,(v-old)/dt,1-exp(-5*dt));
 let go=(v+old)*.5*dt,curveSpeed=1/(radius-lane);
 let want=dir*.37*(1-.64*clamp(v/12))-(auto&&!dir?clamp((lane-1.32)*.098,-.26,.26):0);
 if(lane>2.97)want=min(want,-(lane-2.97)*.47);
 if(lane<-2.97)want=max(want,(-2.97-lane)*.47);
 let goal=clamp(curveSpeed*1.125+(want-yaw)*min(1.42,3.9/max(1,v)),-.275,.275);
 steer=mix(steer,goal,1-exp(-10*dt));
 let rate=tan(steer)/1.125,da=go*cos(yaw)*curveSpeed;
 yaw=clamp(yaw+rate*go-da,-.52,.52);pathAngle=(pathAngle+da)%T;
 lane=clamp(lane+go*sin(yaw),-3.87,3.87);
 lean=mix(lean,clamp(Math.atan(rate*v*v/9.81),-.32,.32),1-exp(-6*dt));
 travel+=go;frontTurn+=go/(R*cos(steer));
}
function render(){
 let a=pathAngle,turn=travel/R,cycle=turn/ratio+.75,level=clamp(v/5);
 let wobble=.012*sin(cycle)*level,bump=.0018*level*(sin(travel*8)+.4*sin(travel*21));
 let base=M(place(a,lane),ry(-yaw)),bike=M(base,tr(0,bump,0),rx(lean+wobble)),fork=M(tr(...steerTop),rz(steerAngle),ry(-steer),rz(-steerAngle),tr(...mul(steerTop,-1)));
 const root=M(tr(-.211,.759+.003*sin(cycle*2)*level,.005*sin(cycle)*level),rx(.014*sin(cycle)*level-.18*lean),rz(-.066+.011*clamp(accel,-6,3)+.009*cos(2*cycle)*level+.009*sin(clock*2)),ry(.035*sin(.89*clock)+.24*steer));
 const parts=[[chassis,I],[steering,fork],[wheel,M(tr(...rear),rz(-turn))],[wheel,M(fork,tr(...front),rz(-frontTurn))],[cog,M(tr(...rear),rz(-turn))],[crank,M(tr(...bb),rz(-cycle))]];
 parts.push([rider,root]);
 dynMesh=batch(()=>{
  chain(cycle);
  for(let j=0;j<2;j++){
   let s=sides[j],p=add(bb,[cr*cos(cycle)*s,-cr*sin(cycle)*s,.208*s]),f=M(tr(...p),rz(.098*s*cos(cycle+.4)-.045),tr(-.049,.012,0));
   parts.push([pedal,M(tr(...p),rz(.098*s*cos(cycle+.4)-.045))],[foot,f]);
   let ankle=tf(f,[0,.079,0]),hip=tf(root,[.012,.135,.206*s]),knee=ik(hip,ankle,.355,.342,[1,.02,.55*s]);
   limb(hip,knee,ankle,false,s);
   let palm=M(fork,tr(grip[0],grip[1],s*grip[2]));
   parts.push([hands[j],palm]);
   let shoulder=tf(root,[.052-.17*s*steer,.622,s*.231]),wrist=tf(palm,[-.048,.038,0]),elbow=ik(shoulder,wrist,.295,.284,[.03,-1,.84*s]);
   limb(shoulder,elbow,wrist,true,s)
  }
 },dynMesh);
 parts.push([dynMesh,I]);
 let aspect=canvas.width/canvas.height,F=3.28,an=angle,el=elev,d=4.66*zoom,focus=[.015,.904,0];
 if(aspect<1.06){d*=max(1,.649/aspect);focus[1]-=.156}
 if(innerHeight<=710&&aspect>1.06){d*=1.08;focus[1]-=.049}
 if(innerHeight<485&&aspect>1.06){d*=1.09;focus[1]-=.037}
 if(cam==1){an=P;el=.215;d*=1.15;focus=[.15,.9,0]}
 if(cam==2){an=P/2;el=.078}
 if(cam==3){an=.49+1.62*(1-cos(clock*.192));el=.15+.134*sin(clock*.39);d*=1.094+.108*sin(clock*.24)}
 if(cam===0)focus[1]+=pan;
 if(spin)an+=spinAngle;
 if(cam!==4&&innerWidth<=940&&innerHeight>550&&aspect>1.06){d*=1.08;focus[1]-=.086}
 let targetPos=tf(base,add(focus,[0,0,(lean+wobble)*.77])),eye=add(targetPos,tf(base,[cos(an)*cos(el)*d,sin(el)*d,sin(an)*cos(el)*d],0));eye[1]=max(.073,eye[1]);
 if(cam==4){
  eye=tf(bike,tf(root,[.153,.891,0]));targetPos=tf(bike,[6,slightPitch(),-.62*steer]);F=1.06*zoom;
  if(aspect<1.)F*=max(.7,aspect)
 }
 let look=unit(sub(targetPos,eye)),[V,right,up]=view(eye,look),vp=mm(persp(F,aspect),V);
 let [S,zen,haze,ambient,light,night]=tColor,sun=unit(S),center=tf(base,[0,1,0]),lv=mm(scale(1/6.6,1/6.6,-1/22),view(center,mul(sun,-1))[0]);
 function common(p){use(p);vec('eye',eye);vec('sun',sun);vec('zen',zen);vec('haze',haze);vec('ambient',ambient);vec('light',light);num('time',clock);num('night',night)}
 function nearby(pass){
  let center=floor(pathAngle/T*count);
  for(let i=pass?-2:-6;i<=(pass?2:6);i++){
   let j=(center+i+count)%count;
   if(!pass&&abs(i)>1&&dot(look,sub(locate((j+.5)/count*T,4,1),eye))< -13)continue;
   draw(blocks[j])
  }
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);
 use(depth);mat('vp',lv);num('time',clock);
 nearby(true);for(let [obj,m] of parts)draw(obj,mm(bike,m));
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
 common(skyProg);gl.bindVertexArray(null);vec('look',look);vec('right',mul(right,aspect/F));vec('up',mul(up,1/F));gl.drawArrays(gl.TRIANGLES,0,3);
 common(main);mat('lv',lv);mat('vp',vp);mat('local',view(tf(base,O),tf(base,[0,0,-1],0))[0]);
 vec('suit',rgb(palettes[form][1]));vec('side',rgb(palettes[form][2]));vec('trim',rgb(palettes[form][3]));num('form',form);num('lines',0);
 draw(distanceScene);nearby(false);flock();num('lines',+wire);
 for(let [obj,m] of parts)if(cam!==4||obj!==rider)draw(obj,mm(bike,m),wire)
}
function slightPitch(){return -1.10+sin(clock*1.8)*.03}
let spinAngle=0,pan=0;
function size(){
 let scale=min(devicePixelRatio,1.8,sqrt(2470000/(innerWidth*innerHeight)));
 canvas.width=innerWidth*scale;canvas.height=innerHeight*scale
}
size();window.addEventListener('resize',size);
// All interface graphics are drawn locally.
function glyph(node,type,size=21){
 const el=node.tagName=='CANVAS'?node:document.createElement('canvas');
 const width=type=='mark'?46:size,height=type=='mark'?36:size;
 el.style.width=width+'px';el.style.height=height+'px';el.width=width*3;el.height=height*3;
 el.setAttribute('aria-hidden','true');
 const g=el.getContext('2d');g.scale(el.width/24,el.height/24);
 const line=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},circle=(x,y,r,a=0,b=T)=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke()},poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 g.lineWidth=1.9;g.strokeStyle=g.fillStyle=node.matches('.on')||['play','pause'].includes(type)?'#17233c':node.matches('.stat')?'#ffd54b':'#f8fbff';g.lineJoin=g.lineCap='round';
 switch(type){
 case 'mark':g.fillStyle='#ffda3f';poly(0,4,23,4,12,22,8,22,16,8,4,8);g.fillStyle='white';poly(3,10,13,10,11,13,5,13);poly(5.5,15,10,15,8,18,7,18);break;
 case 'play':poly(6,3,20,12,6,21);break;
 case 'pause':g.fillRect(5.5,4,4.5,16);g.fillRect(14,4,4.5,16);break;
 case 'pin':circle(12,10,7.5,P*.235,P*2.765);line(6.45,15,12,22,17.55,15);circle(12,10,2.4);break;
 case 'help':circle(12,12,9.3);circle(12,9.9,2.92,P,2.39*P);line(13,12.6,12,13.3,12,14.1);circle(12,17.3,.32);break;
 case 'full':case 'exit':for(let s of sides)for(let t of sides){let a=type=='full'?9:4,b=13-a;line(12+s*a,12+t*b,12+s*a,12+t*a,12+s*b,12+t*a)}break;
 case 'sun':circle(12,12,4.5);for(let i=0;i<8;i++){let a=i*T/8;line(12+7.7*cos(a),12+7.7*sin(a),12+10.2*cos(a),12+10.2*sin(a))}break;
 case 'dusk':circle(12,15,5.3,P,T);line(2,15,22,15);line(6,19,18,19);for(let i=0;i<5;i++){let a=i*P/4;line(12+8*cos(a),15-8*sin(a),12+10.2*cos(a),15-10.2*sin(a))}break;
 case 'moon':g.beginPath();g.moveTo(20.8,14.4);g.bezierCurveTo(17,26,1,21,3.4,10);g.quadraticCurveTo(4.6,4.2,11,3);g.bezierCurveTo(8.3,10,14,16,20.8,14.4);g.stroke();break;
 case 'orbit':g.beginPath();g.ellipse(12,12,10.4,5.2,-.25,-1.25,4.28);g.stroke();line(9.4,5.5,6.6,7.8,10,9);circle(12,12,1);break;
 case 'cube':line(12,2,21,7,21,17,12,22,3,17,3,7,12,2);line(3,7,12,12,21,7);line(12,12,12,22);break;
 case 'reset':circle(12,12,8.55,-P*.86,P*.8);line(3.5,3,3.5,9,9.4,9);break;
 case 'cam':line(2,7,7,7,9,4,15,4,17,7,22,7,22,20,2,20,2,7);circle(12,13,3.8);break;
 case 'up':line(6,15,12,9,18,15);break;
 case 'swap':line(3,8,20,8,16,4);line(21,16,4,16,8,20);break;
 case 'speed':circle(12,14,9.5,.83*P,2.17*P);circle(12,14,1);line(12,14,16,9);line(4,19,20,19);break;
 case 'cad':circle(12,12,7.45);circle(12,12,1.3);line(4,2,8,2,12,12,16,22,20,22);break;
 case 'road':line(7,3,3,21);line(17,3,21,21);for(let i=3;i<20;i+=7)line(12,i,12,i+3);break;
 case 'close':line(5,5,19,19);line(19,5,5,19);break;
 }
 if(el!==node){if(node.tagName=='I'){node.replaceWith(el)}else{node.querySelector(':scope>canvas')?.remove();node.prepend(el)}}
}
glyph($('#mark'),'mark');
$$('[data-i]').forEach(e=>glyph(e,e.dataset.i,['pin','up'].includes(e.dataset.i)?16:e.matches('.stat')?18:21));
const cams=['自由观察','第三人称','侧面跟随','电影运镜','第一人称'];
function closePops(){$$('.pop').forEach(e=>e.hidden=true)}
function pop(button,menu,items,choose){
 items.forEach((s,j)=>{
 let b=document.createElement('button');
 if(menu.id=='forms'){let icon=document.createElement('span');icon.className='gem';gem(icon,j);b.append(icon)}
 b.append(s);b.onclick=()=>{choose(j);closePops()};menu.append(b)
 });
 button.onclick=()=>{let open=menu.hidden;closePops();menu.hidden=!open}
}
function gem(el,j){for(let [n,i] of [['--a',2],['--b',1]])el.style.setProperty(n,'#'+palettes[j][i].toString(16).padStart(6,'0'))}
function changeForm(j,blink=true){
 form=j;gem($('#form .gem'),j);$('#formName').textContent=palettes[j][0];$$('#forms button').forEach((b,i)=>b.classList.toggle('active',j===i));
 if(blink)$('#flash').animate([{opacity:1},{opacity:0}],{duration:385,easing:'ease-out'})
}
function changeLight(j){day=j;$$('.lights button').forEach((b,i)=>{b.classList.toggle('on',i==j);glyph(b,b.dataset.i)})}
$$('.lights button').forEach((b,i)=>b.onclick=()=>changeLight(i));
function setSpin(val){
 spin=val;$('#orbit').classList.toggle('on',val);glyph($('#orbit'),'orbit');
 if(!val){angle+=spinAngle;spinAngle=0}
}
function changeCamera(i){if(i!==cam){zoom=1;pan=0}
 setSpin(false);cam=i;$('#cam span').textContent=cams[i];
 $$('#cams button').forEach((b,j)=>b.classList.toggle('active',i===j))
}
pop($('#cam'),$('#cams'),cams,changeCamera);pop($('#form'),$('#forms'),palettes.map(p=>p[0]),changeForm);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pick'))closePops()});
function resetView(){changeCamera(0);pan=0;angle=.799;elev=.119;zoom=1}
function free(){
 if(cam===1){angle=P;elev=.215}
 if(cam===2){angle=P/2;elev=.078}
 if(cam===3){angle=.49+1.62*(1-cos(clock*.192));elev=.15+.134*sin(clock*.39)}
 changeCamera(0)
}
$('#orbit').onclick=()=>{if(cam)free();setSpin(!spin)};
function setWire(val){wire=val;$('#wire').classList.toggle('on',val);glyph($('#wire'),'cube')}
$('#wire').onclick=()=>setWire(!wire);$('#home').onclick=resetView;
function play(val){running=val;let b=$('#play');b.title=val?'暂停':'播放';glyph(b,val?'pause':'play',22)}
$('#play').onclick=()=>play(!running);
function mode(val){if(!val&&target<=v*3.6+.2)adjust(500);if(val&&!auto)adjust(clamp(Math.round(v*3.6)||22,1,500));auto=val;$('#auto').classList.toggle('active',val);$('#auto span').textContent=val?'自动骑行':'手动骑行';$('#manual').hidden=val;keys={}}
$('#auto').onclick=()=>mode(!auto);
function adjust(t){
 target=t;$('#speed').value=t;$('.adjust output').textContent=t;
 let f=100*t/500+'%';$('#speed').style.background='linear-gradient(90deg,#ffd54b '+f+',#ffffff45 '+f+')'
}
$('#speed').oninput=e=>adjust(+e.target.value);
$('#help').onclick=()=>$('#tips').showModal();$('#tips button').onclick=()=>$('#tips').close();
$('#full').onclick=async()=>{
 const doc=document,el=doc.documentElement;
 try{if(doc.fullscreenElement||doc.webkitFullscreenElement)await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);
 else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
 catch{document.body.classList.toggle('clean');for(let x of $$('footer,.stack,.brand,.lights,#help,#fps'))x.hidden=document.body.classList.contains('clean');glyph($('#full'),document.body.classList.contains('clean')?'exit':'full')}
};
for(let type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>{let f=document.fullscreenElement||document.webkitFullscreenElement;glyph($('#full'),f?'exit':'full');$('#full').title=f?'退出全屏':'全屏';size()});
function reset(){
 keys={};clock=travel=pathAngle=yaw=lean=steer=accel=frontTurn=0;v=22/3.6;lane=1.32;
 mode(true);resetView();changeLight(0);changeForm(0,false);adjust(22);setWire(false);play(true);closePops()
}
$('#restart').onclick=()=>{$('#tips').close();reset()};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('#tips').open)return;
 if(e.code==='Escape')closePops();
 if(e.code==='KeyR')reset();
 if(/^Digit[1-5]$/.test(e.code)&&!e.repeat)changeForm(+e.code[5]-1);
 if(['KeyW','KeyS','KeyA','KeyD','Space'].includes(e.code)){e.preventDefault();keys[e.code]=true}
});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>keys={});
for(let b of $$('#manual button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true;b.classList.add('on')};
 b.onlostpointercapture=()=>{keys[b.dataset.key]=false;b.classList.remove('on')}
}
let touches=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
canvas.onpointermove=e=>{
 let old=touches.get(e.pointerId);if(!old)return;
 let p=[e.clientX,e.clientY];
 if(touches.size>1){
 let q=[...touches.values()].find(a=>a!==old),d=f=>hypot(f[0]-q[0],f[1]-q[1]);zoom=clamp(zoom*d(old)/max(1,d(p)),.34,2.42)
 }else{
 if(cam||spin)free();
 if(e.buttons===2||e.shiftKey)pan=clamp(pan+(p[1]-old[1])*.003*zoom,-.82,.79);
 else{angle+=(p[0]-old[0])*.007;elev=clamp(elev+(p[1]-old[1])*.0046,-.33,1.49)}
 }
 touches.set(e.pointerId,p)
};
canvas.addEventListener('wheel',e=>{e.preventDefault();let old=zoom;zoom=clamp(zoom*exp(e.deltaY*.0011),.29,2.42);
 if(cam===0)pan=clamp(pan+(old-zoom)*(0.5-e.clientY/innerHeight)*2.84,-.82,.79)},{passive:false});
canvas.oncontextmenu=e=>e.preventDefault();
$('#ticks').innerHTML='<i></i>'.repeat(28);
const ticks=$$('#ticks i');
function dash(){
 $('#vel').textContent=(v*3.6).toFixed(1);$('#dist').textContent=(travel*.001).toFixed(2);$('#cad').textContent=Math.round(v/(R*T*ratio)*60);
 ticks.forEach((n,i)=>n.classList.toggle('fill',i<Math.round(v*3.6/500*ticks.length)))
}
let prev=0,stamp=0,frames=0;
function update(now){
 const dt=prev?clamp((now-prev)*.001,0,.12):0;prev=now;
 if(running){
  let n=Math.ceil(dt*max(120,v*3));for(let j=0;j<n;j++)step(dt/n);
 }
 if(spin)spinAngle+=dt*.37;
 const blend=1-exp(-dt*5.8);
 tColor=tColor.map((x,i)=>i<5?lerp(x,lighting[day][i],blend):mix(x,lighting[day][i],blend));
 render();frames++;
 if(frames%4===1)dash();
 if(!stamp){stamp=now;frames=0}
 if(now-stamp>=650){$('#fps').textContent=Math.round(1000*frames/(now-stamp))+' FPS';frames=0;stamp=now}
 requestAnimationFrame(update)
}
document.addEventListener('visibilitychange',()=>{prev=stamp=frames=0});
reset();dash();requestAnimationFrame(update);
