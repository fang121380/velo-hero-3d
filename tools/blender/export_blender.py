"""Export approved Blender scenery to the existing Velo Hero procedural renderer.
blender -b APPROVED.blend --python-exit-code 19 -P export_blender.py -- --stage 2 --out stage-2.json.gz
Runs entirely on local approved art. Never saves or modifies the input blend.
"""
import bpy, math, sys, json, gzip, time, argparse, os, collections, re, hashlib
from pathlib import Path
from math import floor, ceil, sqrt, sin, cos, pi
from mathutils import Vector,Matrix,kdtree
P=Path(__file__).resolve().parent
A=argparse.ArgumentParser()
A.add_argument('--stage',type=int,required=True,choices=range(5),help='zero-based')
A.add_argument('--out',type=Path,required=True)
A.add_argument('--detail',type=float,default=1.0,help='triangle budget multiplier')
A.add_argument('--density',type=float,default=1.0,help='vegetation density multiplier')
a=A.parse_args(sys.argv[sys.argv.index('--')+1:])
S=a.stage
LENGTH=(11730,12490,13210,13860,14650)
L=LENGTH[S];TS=64
np=(L+TS-1)//TS
assert bpy.data.filepath.endswith('.blend') and Path(bpy.data.filepath).name.startswith(f'0{S+1}-')
DG=bpy.context.evaluated_depsgraph_get()
scene=bpy.context.scene
P0=Path(bpy.data.filepath)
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
def srgb(x):
    x=max(0.,min(1.,x))
    return 12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055
mats=[];mat_ids={};mat_meta=[]
def material(mat):
    name=mat.name if mat else 'Neutral scenic'
    if name in mat_ids:return mat_ids[name]
    ln=name.lower()
    rgb=list(mat.diffuse_color)[:3] if mat else [.23,.29,.37]
    metal=em=0
    looks_water=(S==1 and ln in ('spring','glacial')) or ln in ('marine','water','pool','ocean','stream','sea','deep water','tidal','river','sea • shore turquoise') or bool(re.search(r'^(sea|river|ocean|stream|bay water|tidal water|water)\b',ln) and not re.search(r'stone|foam|clay|cypress|silt|grass|salt',ln))
    if mat and mat.use_nodes and mat.node_tree:
        pl=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED']
        if pl:
            base=pl[0].inputs['Base Color']
            if not base.is_linked:rgb=list(base.default_value)[:3]
            else:
                root=base.links[0].from_node
                if root.type=='VALTORGB':
                    e=root.color_ramp.evaluate(.56)
                    if max(e[:3])>.008:rgb=list(e[:3])
            em=pl[0].inputs['Emission Strength'].default_value
            metal=pl[0].inputs['Metallic'].default_value
            if em>.65 and max(rgb)<.185:
                cs=list(pl[0].inputs['Emission Color'].default_value)[:3]
                if max(cs)>max(rgb):rgb=cs
        if any(n.type=='EMISSION' for n in mat.node_tree.nodes) and not pl:em=1.
    # Native shader IDs supplied by game integration: opaque=0, polished=1, water=2, emissive=15.
    k=2 if looks_water else 15 if em>=.65 else 1 if metal>.4 else 0
    if max(rgb)<.009:rgb=[max(c,.009) for c in rgb]
    data=dict(c=[round(srgb(c),3) for c in rgb],k=k)
    i=len(mats);mat_ids[name]=i;mats.append(data);mat_meta.append((name,data));return i
# Pre-index direct memberships once; bpy Object.users_collection rescans the scene.
memo_coll=collections.defaultdict(list)
for c0 in bpy.data.collections:
    tag=c0.name.lower()
    for o0 in c0.objects:
        memo_coll[o0.as_pointer()].append(tag)
def words(ob,par=None):
    ids=list(memo_coll.get(ob.as_pointer(),()))
    if par:ids.extend(memo_coll.get(par.as_pointer(),()))
    return ob.name.lower(),ob.data.name.lower(),' / '.join(ids)
def road_mesh(n,cs):
    return n.startswith(('road deck','race surface')) or (S==1 and cs.startswith('01 • 蓝岩路面'))
def native_surface_mid(s,r,z,n):
    if abs(r)>4.69:return False
    if S==3 and n.startswith('route ·') and -.04<z<.045:return True
    if S==4 and n.startswith('pass ·') and -.05<z<.052:return True
    if S==2 and n.startswith('road finish') and -.03<z<.04:return True
    return abs(z)<.026
def skip(n,m,cs):
    if road_mesh(n,cs) or (S==4 and cs.startswith('01 · 路基与冰川')):return 'native_road'
    if S==1 and n.startswith('scenic apron / outside level'):return 'scenic_apron'
    if '骑行比例' in cs or '原版奶鹕' in cs or n.startswith(('milk pelican','posed pelican','front wheel','rear wheel','pedal /','boot /','glove /')):return 'native_rider'
    if any(t in n for t in ('camera','reference plane')):return 'art_only'
    if n.startswith('sky basin'):return 'vista_cut_only'
    if n.startswith('trail window') or cs.startswith('05 • optional ramp'):return 'dynamic_duplicate'
    return None
def count_key(n,cs):
    if S==1:
        if n.startswith('crown • alpine foliage') or '松枝' in n:return 'tree'
        if any(w in n for w in ('高寒花毯','蕨','花毯')):return 'small vegetation'
        if any(w in n for w in ('沉积岩页','干砌苔石','河心石')):return 'rock'
        if '碎波' in n:return 'waterfront'
    if S==4:
        if any(w in n for w in ('alpine fir','dwarf fir','alpine silver fir')):return 'tree'
        if 'striated serac' in n:return 'rock'
    if any(w in n for w in ('cloud','terns','vista','horizon','haze')):return 'air'
    if any(w in n for w in ('fading headland','alpenglow','north wall')):return 'far mountain'
    if any(w in n for w in ('fern','bloom','sastrugi','grass','flower','foliage')):return 'small vegetation'
    if any(w in n for w in ('spruce','crown','cypress','olive','larch','pine','tree')) and not ('tower' in n or 'crown 0' in n or 'pile' in n):return 'tree'
    if any(w in n for w in ('stone','rock','bedded','shale','shingle','crevasse','moss','aiguilles')):return 'rock'
    if any(w in n for w in ('rail','edge','joint','lattice','finish','rivet','splice')):return 'metal strip'
    if any(w in n for w in ('sea','water','stream','float','foam','shelf','ripple','tide')):return 'waterfront'
    if n.startswith(('v •','land terrain','glacial','pass ·','route ·','seawall')):return 'terrain'
    if any(w in n for w in ('cable','catenary','wire')):return 'wire'
    return 'prop'
def stable(token):
    v=hashlib.blake2s(str(token).encode('utf-8'),digest_size=4).digest()
    return int.from_bytes(v,'little')/4294967296.
def polished_flag(n,cs):
    if S==2:return ('portal crown' in cs or n.startswith('crown 0'))
    if S==3:return ('headroom' in cs or n.startswith(('gallery rib','container arch','sky gate','quay gate','sea exit','rib ')))
    return bool(S==4 and n.startswith(('ski line · lacquered gondola','ski line · pylon','wire anchor')))
stats=collections.Counter();dropped=collections.Counter();dens=collections.Counter();families=collections.Counter()
bounds=[None]*np
meshes=[];tiles=[[] for _ in range(np)]
bins=collections.defaultdict(lambda:[[],[],[],{}])
def pushbuf(key,pts,mid):
    v,f,m,memo=bins[key]
    inds=[]
    for q in pts:
        q=tuple(round(x,2) for x in q)
        j=memo.get(q)
        if j is None:j=len(v)//3;v.extend(q);memo[q]=j
        inds.append(j)
    if len(set(inds))==3:
        f.extend(inds);m.append(mid)
    else:dropped['rounded_degenerate']+=1
def appendmesh(pts,tri,mids):
    i=len(meshes);meshes.append(dict(p=pts,t=tri,m=mids));return i
def a34(mat):
    return [round(mat[i][j],3 if j==3 else 6) for i in range(3) for j in range(4)]
IDENT=(1,0,0,0,0,1,0,0,0,0,1,0)
def entry(i,s,M,h=0,b=None):
    ob=dict(i=i,s=round(s,2),a=a34(M) if not isinstance(M,(tuple,list)) else M)
    if h:ob['h']=1
    k=bucket(s) if b is None else b
    tiles[k].append(ob);dens[k]+=len(meshes[i]['m'])
def smooth_lod(ob,dati,lim):
    # Work on temporary evaluated copies only. Export native mesh if the input
    # cannot be decimated, and let tile/compressed-size QA expose the excess.
    if lim>=len(dati.polygons):return dati
    no=bpy.data.objects.new('ExportLOD tempfile',dati.copy());scene.collection.objects.link(no)
    mod=no.modifiers.new('Runtime geometric decimation','DECIMATE')
    mod.ratio=max(.024,min(1.,lim/max(1,len(dati.polygons)*1.45)))
    try:
        ed=no.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me=bpy.data.meshes.new_from_object(ed)
    except RuntimeError:
        me=dati
    to=no.data;bpy.data.objects.remove(no,do_unlink=True);bpy.data.meshes.remove(to)
    if me!=dati:stats['mesh_lod']+=1
    return me
def measure(ob,M):
    world=[tuple(M@Vector(v)) for v in ob.bound_box]
    lo=[min(v[i] for v in world) for i in range(3)]
    hi=[max(v[i] for v in world) for i in range(3)]
    c=tuple((lo[i]+hi[i])*.5 for i in range(3))
    d=[hi[i]-lo[i] for i in range(3)]
    return c,d
# Snapshot matrices BEFORE any evaluated-copy/LOD operations can invalidate objects.
instances=[]
for ii in DG.object_instances:
    ob=ii.object.original
    if ob.type!='MESH' or not ob.data or ob.hide_render:continue
    par=ii.parent.original if ii.is_instance and ii.parent else None
    if par and par.hide_render:continue
    n,m,cs=words(ob,par)
    reason=skip(n,m,cs)
    if reason:
        dropped[reason]+=1;continue
    if not ii.show_self and not ii.is_instance:continue
    flag=polished_flag(n,cs)
    mat=ii.matrix_world.copy()
    c,D=measure(ob,mat);s,r,h=project(*c)
    instances.append((ob,mat,c,D,s,r,h,n,m,cs,flag,par.name if par else ''))
    stats['linked_collection_instances']+=bool(ii.is_instance)
counts=collections.Counter(ob.data.as_pointer() for ob,*_ in instances)
del DG
if not instances:raise RuntimeError('No evaluated authored scenery')
print('SNAPSHOT',len(instances),dict(dropped),flush=True)
# Real sky/ocean source full-plane quads are clipped to the locally visible
# course strip, preserving the source elevation and materials, not exporting
# 110 km planes that never enter the renderer's active tile window.
def stretch_ocean(item):
    ob,M,c,D,s,r,h,n,m,cs,flag,par=item
    z=c[2];mat=material(ob.data.materials[0])
    for k in range(np):
        u=k*TS;v=min(L,(k+1)*TS)
        left,right=(-235,235) if S==2 else (-188,188)
        for i,j in zip([u+(v-u)*a*.25 for a in range(4)],[u+(v-u)*a*.25 for a in range(1,5)]):
            pts=[on(s,r,z,False) for s,r in ((i,right),(j,right),(j,left),(i,left))]
            pushbuf((k,0),pts[:3],mat);pushbuf((k,0),(pts[0],pts[2],pts[3]),mat)
    stats['road_windowed_ocean_surfaces']+=1
    return True
lod_cache={}
temp_mesh=set()
occupied=collections.Counter()
def limits(kind,d,r,h,n,cs,base,rep):
    # Budgets expressed as target native triangle counts before spatial clipping.
    if kind=='far mountain':return 370 if S!=4 else 480
    if kind=='air':return 95 if max(d)<140 else 270
    if kind=='tree':
        if abs(r)>110:return 110
        if abs(r)>35:return 155
        return 265 if S in (1,4) else 620
    if kind=='small vegetation':return 115 if abs(r)<29 else 65
    if kind=='rock' and rep>3:return 145 if abs(r)<38 else 78
    if kind=='wire' and base>4800:return int(base*.66)
    if kind=='terrain' and base>2300:return max(1100,int(base*(.60 if S in (1,4) else .88)))
    if kind=='metal strip' and base>2800:return int(base*.78)
    if kind=='prop' and max(d)<35 and base>1500:return 1240 if abs(r)>28 else 2450
    if max(d)>110 and base>2400:return int(base*.52)
    if rep>12 and base>680:return int(base*.82)
    return base
def choose(item,kind,rep):
    ob,M,c,D,s,r,h,n,m,cs,flag,par=item
    dr=abs(r);w=max(D)
    if kind in ('small vegetation','air','rock','tree') and dr>195 and w<10:
        if stable((ob.name,par,round(s)))>.31:return 'far_small'
    if w<.33 and dr>13 and S in (1,4):
        if stable((ob.name,par,round(s)))>.17:return 'sub_pixel'
    if kind=='small vegetation' and rep>8 and S in (1,4):
        ratio=.43 if dr<21 else .21 if dr<50 else .105
        if stable((ob.name,par,round(s)))>min(1.,ratio*a.density):return 'vegetation_density'
    if kind in ('tree','rock') and rep>5 and S in (1,4):
        ratio=(.84 if dr<35 else .58 if dr<79 else .36) if kind=='tree' else (.69 if dr<28 else .47 if dr<52 else .31)
        if stable((ob.name,par,round(s)))>min(1.,ratio*a.density):return 'distance_density'
        cell=round(s/(5.1 if kind=='tree' else 4.1)),round(r/(5.4 if kind=='tree' else 3.4)),kind
        if occupied[cell]>=2 and dr>13:return 'overlapping_small_scenery'
        occupied[cell]+=1
    if kind=='air' and rep>8 and stable((ob.name,par,round(s)))>.47:return 'far_air_density'
    return None
def unsafe(projs,flags):
    # Only exterior scenic material enters native game. Loose marks and
    # interior surfaces are excluded; bridge support faces BELOW road remain.
    lo=min(q[1] for q in projs);hi=max(q[1] for q in projs)
    if lo>=4.695 or hi<=-4.695:return False
    za=min(q[2] for q in projs);zb=max(q[2] for q in projs)
    if zb<=.027 or za>=16.25:return False
    # Common terrain-to-road lip is accepted on the outside shoulder; a steep
    # coarse bounding slab alone is not sufficient evidence of obstruction.
    if hi<4.62 and lo>-4.62:return True
    for s,r,h in projs:
        if abs(r)<4.65 and .027<h<16.25:return True
    if lo < -4.665 and hi>4.665 and za<16.25 and zb>.027:return True
    for A,B in zip(projs,projs[1:]+projs[:1]):
        for r in (-4.65,4.65):
            if min(A[1],B[1])<r<max(A[1],B[1]):
                f=(r-A[1])/(B[1]-A[1]);h=A[2]+f*(B[2]-A[2])
                if .036<h<16.25:return True
    return False
def lod(item,lim):
    ob,M,c,D,s,r,h,n,m,cs,flag,par=item
    data=ob.data
    k=(data.as_pointer(),lim)
    if k not in lod_cache:
        if len(ob.modifiers)>0:
            ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
            data=bpy.data.meshes.new_from_object(ev)
            temp_mesh.add(data)
        if lim<len(data.polygons)*1.50 and a.detail!=99:
            new=smooth_lod(ob,data,lim)
            if new!=data:temp_mesh.add(new)
            data=new
        data.calc_loop_triangles();lod_cache[k]=data
    return lod_cache[k]
# Big layers must be bucketed at face level. Paint and low ceiling are masked
# only after transformation to the exact road-relative lateral and grade axes.
catalog={}
for j,item in enumerate(instances):
    ob,M,c,D,s,r,h,n,m,cs,flag,par=item
    raw=ob.data
    rep=counts[raw.as_pointer()]
    kind=count_key(n,cs)
    if max(D)>3000 and D[2]<.22 and (kind=='waterfront' or any(k in n for k in ('ocean','sea','water'))):
        stretch_ocean(item);continue
    if S==4 and n.startswith('alpenglow') and max(D)>8000:
        # Huge hills render only as distant horizon; high LOD preserves the
        # outline through decimation and tile splitting when near the view.
        pass
    cut=choose(item,kind,rep)
    if cut:
        dropped[cut]+=1;continue
    raw_ct=len(raw.polygons)
    cap=limits(kind,D,r,h,n,cs,raw_ct,rep)
    lim=raw_ct*2 if cap>=raw_ct else max(26,int(cap*a.detail))
    split=max(D[0],D[1])>(119 if rep<3 else 187)
    # Small wing at entirely exterior lateral coordinate stays instanced with its exact matrix.
    box=tuple(project(*(M@Vector(q))) for q in ob.bound_box)
    possible_race=min(q[1] for q in box)<4.71 and max(q[1] for q in box)>-4.71
    possible_race=possible_race and max(q[2] for q in box)>-.03
    mask=bool(possible_race or flag)
    shared_key=(raw.as_pointer(),lim,M.determinant()<0)
    if not possible_race and not split and (shared_key,flag) in catalog:
        i=catalog[(shared_key,flag)];entry(i,s,M,flag);stats['valid_instances']+=1;families[kind]+=1
        continue
    data=lod(item,lim)
    det=M.determinant()<0
    mid=[material(ma) for ma in data.materials]
    if not mid:mid=[material(None)]
    if not split and not possible_race:
        v=[round(c,3) for v in data.vertices for c in v.co]
        tri=[];mval=[]
        for t in data.loop_triangles:
            area=t.area
            if area<.0012 and kind in ('rock','tree','small vegetation','air','metal strip') and abs(r)>12:continue
            ix=list(t.vertices)
            tri.extend(ix[::-1] if det else ix);mval.append(mid[min(t.material_index,len(mid)-1)])
        if mval:
            i=appendmesh(v,tri,mval);catalog[(shared_key,flag)]=i;entry(i,s,M,flag)
            stats['valid_instances']+=1;families[kind]+=1
        continue
    world=[tuple(M@v.co) for v in data.vertices]
    relative=[project(*q) for q in world]
    ext_v=[];ext_t=[];ext_m=[];ext_map={}
    for t in data.loop_triangles:
        ix=list(t.vertices)
        if det:ix.reverse()
        if t.area<.00009:
            dropped['degenerate_triangle']+=1;continue
        pr=[relative[i] for i in ix]
        sc1,r1,h1=[sum(q[i] for q in pr)/3. for i in range(3)]
        lo=min(q[1] for q in pr);hi=max(q[1] for q in pr)
        mi=mid[min(t.material_index,len(mid)-1)]
        spans_road=lo<4.68 and hi>-4.68
        above=max(q[2] for q in pr)
        if spans_road and abs(r1)<4.655 and native_surface_mid(sc1,r1,h1,n) and above<.068:
            dropped['native_floor_triangle']+=1;continue
        if spans_road and unsafe(pr,flag):
            dropped['protected_lane_triangle']+=1;continue
        overhead=flag or (spans_road and min(q[2] for q in pr)>=16.25)
        if split or overhead:
            k=bucket(sc1)
            pts=[world[i] for i in ix]
            if (kind in ('far mountain','terrain','waterfront')) and abs(r1)>500 and sc1 in (-120,L+120):
                # Real horizon cap, not game-active detail at hundred-km scale.
                if max(D[0],D[1])>4200 and ((kind=='far mountain') or abs(r1)>1700):
                    dropped['nonlocal_backdrop_triangles']+=1;continue
            pushbuf((k,int(overhead)),pts,mi)
            stats['world_bucketed_triangles']+=1
        else:
            for i in ix:
                index=ext_map.get(i)
                if index is None:
                    index=len(ext_v)//3;ext_map[i]=index;ext_v.extend(round(x,3) for x in data.vertices[i].co)
                ext_t.append(index)
            ext_m.append(mi)
    if ext_m:
        entry(appendmesh(ext_v,ext_t,ext_m),s,M)
        stats['valid_instances']+=1
    if (split or ext_m):families[kind]+=1
    if j%1200==0:print('EXTRACT PROGRESS',j,len(instances),len(meshes),len(bins),flush=True)
for (b,h),V in sorted(bins.items()):
    v,t,m,memo=V
    if m:
        # Keep float variables under 128m for each tile where possible.
        st=min((b+.5)*TS,L)
        cx,cy,cz=on(st)
        X,Y,Z=[int(x) for x in (cx,cy,cz)]
        local=[round(q-(X,Y,Z)[i%3],2) for i,q in enumerate(v)]
        z0=(1,0,0,X,0,1,0,Y,0,0,1,Z)
        entry(appendmesh(local,t,m),st,z0,h,b)
del bins,lod_cache,temp_mesh
empty=[k for k,v in enumerate(tiles) if not v]
assert not empty,empty
result=dict(stage=S,length=L,meshes=meshes,materials=mats,tiles=tiles,tileMeters=TS)
# Quantitative runtime verifier and reproducibility evidence.
pref=[0]
for i in range(np):pref.append(pref[-1]+dens[i])
sizes=[pref[min(np,i+4)]-pref[max(0,i-1)] for i in range(np)]
avg=sum(sizes)/len(sizes)
window=sorted(sizes)
meta=dict(stage=S,length=L,input=P0.name,input_sha256=hashlib.file_digest(P0.open('rb'),'sha256').hexdigest(),
          windows_5tiles=dict(median=window[len(window)//2],p95=window[int(.95*len(window))],max=max(sizes)),
          meshes=len(meshes),materials=len(mats),unique_triangles=sum(len(m['m']) for m in meshes),tiles=len(tiles),empty_tiles=len(empty),
          tile_instance_count=sum(map(len,tiles)),families=dict(families),kept=dict(stats),removed=dict(dropped),
          source_road_origin=origin,headroom_instances=sum(v.get('h',0) for t in tiles for v in t),shader_palette=mat_meta)
a.out.parent.mkdir(parents=True,exist_ok=True)
out=a.out.with_suffix('.tmp')
with gzip.GzipFile(filename=str(out),mode='wb',compresslevel=5,mtime=0) as z:
    from io import TextIOWrapper
    with TextIOWrapper(z,encoding='utf-8') as t:
        json.dump(result,t,separators=(',',':'),ensure_ascii=False,allow_nan=False)
out.replace(a.out)
meta['gzip_bytes']=a.out.stat().st_size
a.out.with_name(a.out.name.removesuffix('.json.gz')+'.meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print('BLENDER_ATLAS',a.out,json.dumps({k:v for k,v in meta.items() if k!='shader_palette'},ensure_ascii=False),flush=True)

