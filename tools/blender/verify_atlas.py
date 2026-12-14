"""Check archive schema and probe native drivable clearance against exported triangles, no source scene."""
import bpy,json,gzip,sys,math,collections,functools
from math import floor, ceil, sqrt, sin, cos, pi
from pathlib import Path
from mathutils import Vector, Matrix, kdtree
from mathutils.bvhtree import BVHTree
p=Path(sys.argv[-1])
with gzip.open(p,'rt') as f:D=json.load(f)
S=D['stage'];L=D['length']; TS=64;origin=(0.,0.,0.)
expected=(11730,12490,13210,13860,14650)[S]
assert L==expected and D['tileMeters']==TS
np=(L+TS-1)//TS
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
def bucket(s):return max(0,min(np-1,int(s//TS)))

Q=D['meshes'];T=D['tiles'];MT=D['materials']
assert len(T)==np and all(T)
assert len(Q)>50 and len(MT)>10
for k,t in enumerate(T):
    for q in t:
        assert 0<=q['i']<len(Q) and len(q['a'])==12 and q.get('h',0) in (0,1)
        assert bucket(q['s'])==k or (bucket(q['s'])==k+1 and abs(q['s']-(k+1)*TS)<.011),(q['s'],k)
for q in Q:
    v=len(q['p'])//3
    assert 0<v and len(q['m'])*3==len(q['t']) and len(q['p'])%3==0
    assert all(0<=i<v for i in q['t']) and all(0<=i<len(MT) for i in q['m'])
for m in MT:
    assert len(m['c'])==3 and all(0<=c<=1 for c in m['c']) and m['k'] in (0,1,2,15)
# Probe every 2m along the course and outer margins. Include nearby and
# source-approved h silhouettes while excluding the route's native floor.
fail=[];hits=collections.Counter();N=0
@functools.lru_cache(maxsize=10)
def tileprims(k):
    result=[]
    for q in T[k]:
        z=Q[q['i']];a=q['a'];m=Matrix((tuple(a[:4]),tuple(a[4:8]),tuple(a[8:12]),(0,0,0,1)))
        pts=[tuple(m@Vector(x)) for x in zip(z['p'][0::3],z['p'][1::3],z['p'][2::3])]
        # Only vertices near lane contribute to a working validation BVH.
        lat=[project(*v)[1] for v in pts]
        if min(lat)>4.74 or max(lat)<-4.74:continue
        result.append((q,pts,z['t']))
    return result
for k in range(np):
    vs=[];fs=[];blockers=[]
    for tile in range(max(0,k-3),min(np,k+4)):
        for q,p0,t0 in tileprims(tile):
            b=len(vs);vs.extend(p0)
            for i,j,h in zip(t0[0::3],t0[1::3],t0[2::3]):
                lo=min(p0[i][2],p0[j][2],p0[h][2]);hi=max(p0[i][2],p0[j][2],p0[h][2])
                if hi<.039 or lo>27.2:continue
                fs.append((i+b,j+b,h+b));blockers.append(q)
    tree=BVHTree.FromPolygons(vs,fs,all_triangles=True) if fs else None
    for s in tuple(range(k*TS,min((k+1)*TS,L),2)):
        for shift in (0.25,1.25):
            if s+shift>L:continue
            for r in (-4.65,-4.3,-2.7,-1.35,0.,1.35,2.7,4.3,4.65):
                N+=1
                v=on(s+shift,r,.040)
                # Explicitly check every h piece as well. Labels are only runtime culling tags.
                if tree:
                    _,_,i,d=tree.ray_cast(v,(0,0,1),16.20)
                    if i is not None:
                        q=blockers[i];hits[q['i']]+=1
                        if len(fail)<25:fail.append([round(s+shift,2),r,round(d+.04,5),q])
    if k%50==0:print('PROBE',k,'of',np,'hits',sum(hits.values()),flush=True)
meta=dict(length=L,probe_count=N,blockers=sum(hits.values()),mesh_ids=dict(hits),samples=fail)
p.with_name(p.name.removesuffix('.json.gz')+'.qa.json').write_text(json.dumps(meta,indent=2))
print('ATLAS_QA',json.dumps({k:v for k,v in meta.items() if k!='samples'}),flush=True)
if hits:sys.exit(19)

