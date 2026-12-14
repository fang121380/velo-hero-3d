"""Check actual approved stage road under source coordinates to show art/engine alignment."""
import bpy,json
from math import sin,cos,floor,pi
from pathlib import Path
from mathutils import Vector,kdtree
P=Path(__file__).resolve().parent
length=(11730,12490,13210,13860,14650)
rows=[]
for S,p in enumerate(sorted((P.parent/'交付-五图全程精修').glob('*.blend'))):
    bpy.ops.wm.open_mainfile(filepath=str(p),load_ui=False)
    sc=bpy.context.scene;L=length[S];origin=(0.,0.,0.)
    for c in sc.collection.children:
        if '骑行比例' in c.name or '游戏原版奶鹕' in c.name:c.hide_viewport=True
    bpy.context.view_layer.update();d=bpy.context.evaluated_depsgraph_get()
    def heading(s):
        n=floor(s/700);u=(s-n*700)*.6
        def bend(a,b):
            t=max(0,min(1,(u-a)/(b-a)));return t*t*(3-2*t)
        width=(.74,1.12,.38,.91,1.06)[S];swing=(.22,.36,.11,.29,.31)[S]
        return -(1 if n%2==0 else -1)*(swing*(bend(35,92)-2*bend(92,168)+bend(168,220))+width*(bend(270,358)-.5))-width*.5
    def height(s):
        if s<=25:return 0.
        h,p=((4.6,184),(11,192),(8.6,282),(5.3,214),(13,200))[S]
        u=(s-25)*2*pi/p
        return h*(.5-.5*cos(u))*(.82+.18*cos(u*.45))+.67*(1-cos(u*1.63))
    origin=(0.,0.,0.)
    # Maps use the same midpoint recurrence: 2m coast/bridge and 1m pine/harbor/snow.
    ds=2 if S in (0,2) else 1
    xy=[(origin[0],origin[1])]
    for s in range(0,L+ds,ds):
        q=heading(s+ds*.5);x,y=xy[-1]
        xy.append((x+ds*cos(q),y+ds*sin(q)))
    def on(s,r=0.,z=0.,incl=True):
        i=max(0,min(len(xy)-2,int(s/ds)));t=s/ds-i
        x,y=xy[i];u,v=xy[i+1];q=heading(s)
        return (x+(u-x)*t+r*sin(q),y+(v-y)*t-r*cos(q),(height(s) if incl else 0)+z)
    stations=list(range(0,L,8))+[L]
    kd=kdtree.KDTree(len(stations))
    for j,s in enumerate(stations):
        x,y,z=on(s);kd.insert((x,y,0),j)
    kd.balance()
    def project(x,y,z):
        _,i,_=kd.find((x,y,0));ss=stations[i]
        bx,by,_=on(ss);q=heading(ss)
        s=max(-120,min(L+120,ss+(x-bx)*cos(q)+(y-by)*sin(q)))
        bx,by,bz=on(s);q=heading(s)
        r=(x-bx)*sin(q)-(y-by)*cos(q)
        return (s,r,z-bz)
    
    err=0;miss=[];N=0
    for s in (6.25,35.25,100.75,700.25,1560.25,4060.25,6250.75,7930.25,10035.65,L-2.5):
        for r in (-3.42,0,3.42):
            N+=1;b=on(s,r,.32);hit,q,n,i,o,M=sc.ray_cast(d,b,(0,0,-1),distance=.70)
            e=abs(b[2]-.32-q.z) if hit else 999
            if not hit or e>.1:miss.append([s,r,e,o.name if hit else '-'])
            else:err=max(err,e)
    row=dict(stage=S,source_route_points=N,fail=miss,max_z_error=round(err,6))
    print('FRAME_CHECK',row,flush=True);rows.append(row)
(P/'course_frame_qa.json').write_text(json.dumps(rows,indent=2))
