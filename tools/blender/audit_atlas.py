import argparse, bisect, gzip, hashlib, json, math, time
from pathlib import Path

LENGTH=[11730,12490,13210,13860,14650]
WIDTH=[.74,1.12,.38,.91,1.06]
SWING=[.22,.36,.11,.29,.31]
PROFILE=[(4.6,184),(11,192),(8.6,282),(5.3,214),(13,200)]
def mid(x):x=min(1,max(0,x));return x*x*(3-2*x)
def angle(stage,x):
    n=math.floor(x/700);u=(x-n*700)*420/700;s=-1 if n%2 else 1
    b=lambda a,z:mid((u-a)/(z-a))
    return s*(SWING[stage]*(b(35,92)-2*b(92,168)+b(168,220))+WIDTH[stage]*(b(270,358)-.5))
def z(stage,s):
    if s<=25:return 0
    h,period=PROFILE[stage];u=(s-25)*math.tau/period
    return h*(.5-.5*math.cos(u))*(.82+.18*math.cos(u*.45))+.67*(1-math.cos(u*1.63))
def path(stage,L):
    points=[(0.,0.)];o=angle(stage,0.)
    for i in range(L):
        d=angle(stage,i+.5)-o;x,y=points[-1];points.append((x+math.cos(d),y-math.sin(d)))
    return points
def real_finite(x):
    return isinstance(x,(float,int)) and not isinstance(x,bool) and math.isfinite(x)
def matrix_center(t,center):
    return tuple(sum(t[j*4+k]*center[k] for k in range(3))+t[j*4+3] for j in range(3))
def p95(arr):
    s=sorted(arr)
    return s[(95*(len(s)-1))//100] if s else 0

def audit(p,stage):
    raw=gzip.decompress(p.read_bytes())
    a=json.loads(raw)
    assert a['stage']==stage
    L=LENGTH[stage];assert abs(a['length']-L)<.01
    assert a['tileMeters']==64,a['tileMeters']
    colors=a['materials'];parts=a['meshes'];tiles=a['tiles']
    assert isinstance(colors,list) and 3<=len(colors)<=1000,len(colors)
    for idx,m in enumerate(colors):
        assert len(m['c'])==3 and all(real_finite(v) and 0<=v<=1.001 for v in m['c']),(idx,m)
        assert int(m['k']) in (0,1,2,7,8,9,10,11,12,13,14,15,16,17),m
    assert len(parts)>10
    geometry=[]
    for idx,m in enumerate(parts):
        points=m['p'];tri=m['t'];mat=m['m']
        assert len(points)>=9 and len(points)%3==len(tri)%3==0 and len(mat)*3==len(tri),(idx,len(points),len(tri),len(mat))
        assert all(real_finite(v) for v in points),idx
        assert all(isinstance(v,int) and 0<=v<len(points)//3 for v in tri),idx
        assert all(isinstance(v,int) and 0<=v<len(colors) for v in mat),idx
        bounds=[(min(points[c::3]),max(points[c::3])) for c in range(3)]
        geometry.append((len(mat),tuple((lo+hi)*.5 for lo,hi in bounds)))
    expect=math.ceil(L/64)
    assert len(tiles)>=expect and len(tiles)<=expect+4,(len(tiles),expect)
    coverage=[];tris=[];overhead=0;extent=[];peroff=[];tagged=0.
    seen=set()
    coords=path(stage,L)
    for i,tile in enumerate(tiles):
        assert isinstance(tile,list),i
        coverage.append(len(tile))
        total=0
        for j,o in enumerate(tile):
            ix=o['i'];s=o['s'];matrix=o['a']
            assert isinstance(ix,int) and 0<=ix<len(parts) and real_finite(s) and -.01<=s<=L+64,(i,j,ix,s)
            assert isinstance(matrix,list) and len(matrix)==12 and all(real_finite(z) for z in matrix),(i,j,o)
            assert abs(int(max(0,s)//64)-i)<=2,(i,j,s)
            det=(matrix[0]*(matrix[5]*matrix[10]-matrix[6]*matrix[9])-matrix[1]*(matrix[4]*matrix[10]-matrix[6]*matrix[8])+matrix[2]*(matrix[4]*matrix[9]-matrix[5]*matrix[8]))
            assert abs(det)>1.e-9,(i,j,det)
            shade,center=geometry[ix]
            if o.get('h'):overhead+=1
            wher=matrix_center(matrix,center)
            floor_i=min(L,max(0,round(s)));q=coords[floor_i]
            c=math.cos(angle(stage,s)-angle(stage,0));sn=math.sin(angle(stage,s)-angle(stage,0))
            dw=(wher[0]-q[0],wher[1]-q[1])
            along=dw[0]*c-dw[1]*sn
            peroff.append(abs(along))
            extent.append(wher[2])
            k=(ix,tuple(matrix))
            if k in seen:tagged+=1
            seen.add(k)
            total+=shade
        tris.append(total)
    missing=[i for i,n in enumerate(coverage[:expect]) if not n]
    windows=[sum(tris[max(0,i-1):min(len(tris),i+4)]) for i in range(expect)]
    kind_count={}
    for x in colors:kind_count[str(x['k'])]=kind_count.get(str(x['k']),0)+1
    report=dict(stage=stage,file=p.name,length=L,tileMeters=a['tileMeters'],tile_count=len(tiles),all_course_tiles_nonempty=(not missing),none=missing,
        meshes=len(parts),materials=len(colors),styles=kind_count,instances=sum(coverage),overhead=overhead,duplicate_records=tagged,
        compressed_bytes=p.stat().st_size,json_bytes=len(raw),sha256=hashlib.file_digest(p.open('rb'),'sha256').hexdigest(),
        tri_tile_p95=p95(tris),tri_tile_max=max(tris),tri_window_p95=p95(windows),tri_window_max=max(windows),
        along_center_offset_p95_m=round(p95(peroff),3),scene_median_elevation=round(sorted(extent)[len(extent)//2],3))
    assert len(missing)<=max(1,expect*.02),report
    return report
p=argparse.ArgumentParser()
p.add_argument('--dir',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--stage',type=int,choices=range(5))
a=p.parse_args()
stages=[a.stage] if a.stage is not None else range(5)
reports=[audit(a.dir/f'stage-{i}.json.gz',i) for i in stages]
a.out.parent.mkdir(exist_ok=True,parents=True)
a.out.write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n')
for r in reports:print('ATLAS_AUDIT',json.dumps(r,ensure_ascii=False),flush=True)

