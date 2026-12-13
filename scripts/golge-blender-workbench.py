"""Isolated Blender import/render proof. Does not overwrite game assets."""
import bpy, math, hashlib, json
from pathlib import Path
from mathutils import Vector

base=Path("public/party-lab")
out=Path("blender-hair-review")
out.mkdir(exist_ok=True)
body=base/"Golge_GUNCEL_ORTAK_CORE.glb"
hair=base/"quaternius-hair/Golge_Orta_Ayrim.glb"
assert hashlib.sha256(body.read_bytes()).hexdigest()=="3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8", "Unexpected Gölge source"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(body.resolve()))
shell=bpy.data.objects.get("head_neck_implicit")
assert shell and shell.type=="MESH", "Missing head shell"
bpy.context.view_layer.update()
shell_matrix=shell.matrix_world.copy()
before=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(hair.resolve()))
imported=[o for o in bpy.data.objects if o not in before]
meshes=[o for o in imported if o.type=="MESH"]
assert len(meshes)==1, "Expected one authored hair mesh"
obj=meshes[0]
assert obj.get("kekipHairFit")=="golge-ortak-core-v1", "Unexpected hair profile"
local=obj.matrix_world.copy()
obj.parent=None
obj.matrix_world=shell_matrix @ local
obj.name="Curtain_REFERENCE_not_approved"
bpy.context.view_layer.update()
points=[shell.matrix_world @ Vector(v) for v in shell.bound_box]
lo=Vector(tuple(min(v[i] for v in points) for i in range(3)))
hi=Vector(tuple(max(v[i] for v in points) for i in range(3)))
center=(lo+hi)*.5
size=max(hi-lo)
# Independent second candidate. Use actual head surface as the fitting reference.
from mathutils.bvhtree import BVHTree
from mathutils.geometry import interpolate_bezier
import random
random.seed(23)
obj.hide_render=True
obj.hide_set(True)
deps=bpy.context.evaluated_depsgraph_get()
evaluated=shell.evaluated_get(deps)
surface=BVHTree.FromObject(evaluated,deps)
inv=shell.matrix_world.inverted()
rot=inv.to_3x3()
origin=Vector((center.x,center.y,lo.z+(hi.z-lo.z)*.65))
def surf(a,t,offset=0.0):
    # azimuth 0 faces front (-Y), elevation t measured from crown.
    d=Vector((math.sin(a)*math.sin(t),-math.cos(a)*math.sin(t),math.cos(t)))
    start=origin+d*2
    hit,n,_,_=surface.ray_cast(inv@start,(rot@(-d)).normalized(),4)
    if hit is None:
        raise RuntimeError("Missing scalp ray: "+str((a,t)))
    p=shell.matrix_world@hit
    normal=(shell.matrix_world.to_3x3().inverted().transposed()@n).normalized()
    if normal.dot(d)<0:normal=-normal
    return p+normal*offset,normal
def material(name,color,roughness):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Roughness"].default_value=roughness
    p.inputs["Anisotropic IOR Level" if "Anisotropic IOR Level" in p.inputs else "Anisotropic"].default_value=.19
    return m
base_mat=material("Scalp espresso",(.055,.030,.019),.65)
lock_mat=material("Layered chestnut",(.085,.047,.032),.61)
nodes=lock_mat.node_tree.nodes
links=lock_mat.node_tree.links
tex=nodes.new("ShaderNodeTexCoord")
sep=nodes.new("ShaderNodeSeparateXYZ")
links.new(tex.outputs["UV"],sep.inputs[0])
wave=nodes.new("ShaderNodeTexWave")
wave.wave_type="BANDS";wave.bands_direction="X"
wave.inputs["Scale"].default_value=15
wave.inputs["Distortion"].default_value=4.0
wave.inputs["Detail Scale"].default_value=2.2
links.new(tex.outputs["UV"],wave.inputs["Vector"])
ramp=nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color=(.024,.014,.010,1)
ramp.color_ramp.elements[1].color=(.061,.033,.020,1)
links.new(wave.outputs["Color"],ramp.inputs[0])
principled=nodes.get("Principled BSDF")
noise=nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value=5
noise.inputs["Detail"].default_value=2
links.new(tex.outputs["UV"],noise.inputs["Vector"])
shade=nodes.new("ShaderNodeMixRGB")
shade.blend_type="MULTIPLY"
shade.inputs[0].default_value=.22
links.new(ramp.outputs["Color"],shade.inputs[1])
links.new(noise.outputs["Fac"],shade.inputs[2])
links.new(shade.outputs[0],principled.inputs["Base Color"])
bump=nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value=.12
bump.inputs["Distance"].default_value=.00055
links.new(wave.outputs["Fac"],bump.inputs["Height"])
links.new(bump.outputs["Normal"],principled.inputs["Normal"])
def create_mesh(name,verts,faces,uv,mat):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    layer=mesh.uv_layers.new(name="Flow")
    for p in mesh.polygons:
        p.use_smooth=True
        for li in p.loop_indices:layer.data[li].uv=uv[mesh.loops[li].vertex_index]
    return o
def edge(a):
    # High front hairline, longer side and nape coverage.
    c=math.cos(a)
    front_gap=math.exp(-(math.atan2(math.sin(a-.065),math.cos(a-.065))/.17)**2)
    return 1.10+1.08*(1-c)*.5+.05*math.sin(a)**2+.045*math.sin(5*a)-.13*front_gap+.16*max(0,-c)**3
v=[];f=[];uv=[]
N=120;R=32
for i in range(R+1):
    for j in range(N):
        a=j*2*math.pi/N;t=.001+(edge(a)-.001)*i/R
        p,n=surf(a,t,.014+.009*math.sin(t)+.005*math.cos(2*a)*math.sin(t))
        v.append(tuple(p));uv.append((j/N,i/R))
for i in range(R):
    for j in range(N):f.append((i*N+j,(i+1)*N+j,(i+1)*N+(j+1)%N,i*N+(j+1)%N))
# Close crown pole and use a flowing surface material beneath overlapping locks.
pole,_=surf(0,0,.008)
v.append(tuple(pole));uv.append((.5,0))
for j in range(N):f.append((len(v)-1,j,(j+1)%N))
cap=create_mesh("Curtain scalp foundation",v,f,uv,lock_mat)
# Guide curves are individually placed, with differing lengths, widths and
# sweep. Each visible lock is a flattened sculptural ribbon, not a cylinder.
def lock(name,guide,width,depth,phase=0.0):
    g=[Vector((a,t,0)) for a,t in guide]
    def interp(t):
        k=min(len(g)-2,int(t*(len(g)-1)));u=t*(len(g)-1)-k
        a=g[max(0,k-1)];b=g[k];c=g[k+1];d=g[min(len(g)-1,k+2)]
        return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)
    vv=[];ff=[];uu=[];rows=30;cols=12
    for i in range(rows+1):
        t=i/rows;at=interp(t)
        p,n=surf(at.x,at.y,.012)
        p0,_=surf(*interp(max(0,t-.018))[:2],.012)
        p1,_=surf(*interp(min(1,t+.018))[:2],.012)
        tangent=(p1-p0).normalized()
        across=tangent.cross(n).normalized()
        taper=(.45+.55*math.sin(math.pi*t)**.65)*(1-.96*t**5)
        lift=depth*(.18+.82*math.sin(math.pi*t)**1.1)*(1-.72*t**6)
        for j in range(cols+1):
            u=j/cols;w=2*u-1
            ridge=max(0,1-w*w)**.75
            detail=.00035*math.sin(13*math.pi*u+1.7*t+phase)*ridge*math.sin(math.pi*t)
            q=p+across*(w*width*taper)+n*(.002+lift*(.28+.72*ridge)+detail)
            vv.append(tuple(q));uu.append((u,t))
    for i in range(rows):
        for j in range(cols):
            k=i*(cols+1)+j;ff.append((k,k+1,k+cols+2,k+cols+1))
    ob=create_mesh(name,vv,ff,uu,lock_mat)
    # Native Blender shell modifier retains a rounded thickness at visible ends.
    solid=ob.modifiers.new("Thin sculpt shell","SOLIDIFY");solid.thickness=.002;solid.offset=-1
    return ob
locks=[]
# Staggered nape layers with lateral sweep, rather than parallel panels.
for layer in range(2):
    for j in range(16):
        az=.72+j*(2*math.pi-1.44)/15+.075*layer
        shift=.26*math.sin(az)+.14
        finish=edge(az)+(.035 if layer==0 else -.25)+.13*math.sin(j*2.31+layer)
        guide=[(az-shift,.27+.18*layer+.11*math.sin(j)),(az-.26,.67+.19*layer),(az+.10,finish*.78),(az-.05,finish)]
        locks.append(lock("Back layered %d %02d"%(layer,j),guide,.049+.010*math.sin(j*1.8),.012+.005*math.cos(j+layer),j*.87))
# Sculpted free-space fringe: explicit world-space guide positions, with
# rounded asymmetric cross sections and scalp clearance. Not scalp ribbons.
def sculpt_lock(name,guide,width,thickness,phase):
    pts=[Vector(p) for p in guide]
    def sample(t):
        k=min(len(pts)-2,int(t*(len(pts)-1)));u=t*(len(pts)-1)-k
        a=pts[max(k-1,0)];b=pts[k];c=pts[k+1];d=pts[min(k+2,len(pts)-1)]
        return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)
    vv=[];ff=[];uu=[];rows=36;cols=24
    for i in range(rows+1):
        t=i/rows;p=sample(t)
        tangent=(sample(min(1,t+.004))-sample(max(0,t-.004))).normalized()
        normal=(p-origin).normalized()
        across=tangent.cross(normal).normalized()
        normal=across.cross(tangent).normalized()
        taper=(.62+.38*math.sin(math.pi*t)**.60)*(1-.97*t**5)
        for j in range(cols):
            ang=2*math.pi*j/cols
            w=math.cos(ang);h=math.sin(ang)
            ridge=1+.012*math.cos(7*ang+phase+2*t)
            q=p+across*(w*width*taper*ridge)+normal*(h*thickness*taper*ridge)
            # Correct penetrations relative to the actual evaluated head.
            hit,n,idx,d=surface.find_nearest(inv@q)
            if hit is not None:
                hp=shell.matrix_world@hit
                hn=(shell.matrix_world.to_3x3().inverted().transposed()@n).normalized()
                if hn.dot(hp-origin)<0:hn=-hn
                dist=(q-hp).dot(hn)
                clearance=-.007*(1-min(1,t/.18))+.001*min(1,t/.18)
                if dist<clearance:q+=hn*(clearance-dist)
            vv.append(tuple(q));uu.append((j/cols,t))
    for i in range(rows):
        for j in range(cols):ff.append((i*cols+j,i*cols+(j+1)%cols,(i+1)*cols+(j+1)%cols,(i+1)*cols+j))
    ff.append(tuple(reversed(range(cols))));ff.append(tuple(rows*cols+j for j in range(cols)))
    o=create_mesh(name,vv,ff,uu,lock_mat)
    import bmesh
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
    return o
# Each control path describes a different sweep, drop and curl.
# X side, Y front/back, Z height, based on measured Gölge bounds.
guides=[
[(.012,-.080,1.698),(.068,-.143,1.740),(.149,-.211,1.683),(.165,-.276,1.607),(.082,-.295,1.528)],
[(.020,-.025,1.709),(.106,-.088,1.750),(.199,-.166,1.698),(.220,-.232,1.597),(.165,-.278,1.524)],
[(.038,.030,1.704),(.133,-.020,1.744),(.224,-.109,1.689),(.251,-.179,1.580),(.208,-.233,1.530)],
[(.065,.085,1.690),(.164,.045,1.723),(.247,-.020,1.640),(.261,-.116,1.554),(.232,-.163,1.512)],
[(.030,-.123,1.687),(.067,-.199,1.711),(.112,-.268,1.643),(.129,-.293,1.576),(.073,-.294,1.547)],
]
# Root anchors are tucked into the scalp foundation; shape remains asymmetric.
for side in [-1,1]:
    for j,guide in enumerate(guides):
        g=[(side*x+.014,y+(.012 if side<0 else 0),z+(.009*math.sin(j+1) if side<0 else -.009*j/4)) for x,y,z in guide]
        locks.append(sculpt_lock("Main sculpt fringe %s %02d"%(side,j),g,.038+.006*math.sin(j*1.2),.015+.004*math.cos(j),j*.7))
    # Smaller secondary locks fill gaps without repeating the primary silhouette.
    for j in range(4):
        g0=guides[j];g1=guides[j+1]
        g=[]
        for k,(p,q) in enumerate(zip(g0,g1)):
            mix=.40+.13*math.sin(j+k*.6)
            x,y,z=[(1-mix)*p[i]+mix*q[i] for i in range(3)]
            g.append((side*x+.014,y-.004*math.sin(k),z-.009-.006*k/4+.008*math.sin(j+k)))
        locks.append(sculpt_lock("Secondary fringe %s %02d"%(side,j),g,.022+.004*math.sin(j),.010+.002*math.cos(j),j*1.21))
    # Crown transition blends top waves into the rear silhouette.
    for j in range(4):
        guide=[(.065+side*(.10+j*.19),.08+j*.045),(.065+side*(.52+j*.13),.53),(.065+side*(.84+j*.13),.97),(side*(.90+j*.15),1.63+.11*math.sin(j))]
        locks.append(lock("Crown side transition %s %02d"%(side,j),guide,.043+.006*math.sin(j),.024+.007*math.cos(j),j*.65))
# Separate editable objects and material graph are retained in .blend.
print("NEW_CANDIDATE",len(locks),"surface-guided locks",flush=True)
# GROOM trial: use the previous solids exclusively as guide surfaces.
# Individual tapered strand curves form the visible hair, not the guide meshes.
scene=bpy.context.scene
rng=random.Random(121)
cap.data.materials.clear()
cap.data.materials.append(base_mat)
base_mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.018,.010,.008,1)
groom=bpy.data.curves.new("Golge directional strand groom","CURVE")
groom.dimensions="3D"
groom.resolution_u=1
groom.bevel_depth=.00095
groom.bevel_resolution=1
groom.use_fill_caps=True
for i,col in enumerate([(.015,.009,.007),(.024,.014,.011),(.038,.022,.015),(.056,.031,.020),(.077,.046,.030)]):
    m=material("Espresso strand %d"%i,col,.46+.025*(i%3))
    groom.materials.append(m)
fused=bpy.data.objects.new("Curtain strand groom",groom)
scene.collection.objects.link(fused)
strand_count=0
def add_strand(points,shade,thickness):
    global strand_count
    sp=groom.splines.new("POLY")
    sp.points.add(len(points)-1)
    sp.material_index=shade
    for i,(p,q) in enumerate(zip(points,sp.points)):
        t=i/(len(points)-1)
        q.co=(*p,1)
        q.radius=thickness*(.40+.60*min(1,t/.12))*(1-.92*t**5)
    strand_count+=1
# Fine scalp undergrowth, swept from the crown and down the back.
for j in range(1250):
    az=2*math.pi*(j+.7*rng.random())/1250
    phase=rng.uniform(0,2*math.pi)
    start=rng.uniform(.10,.66)
    end=edge(az)+rng.uniform(-.045,.17)+.035*math.sin(9*az+phase)
    points=[]
    for k in range(23):
        t=k/22
        angle=az-(.28+.14*math.cos(az))*math.sin(az)*(1-t)+.065*math.sin(4*t+phase)*math.sin(math.pi*t)
        theta=start+(end-start)*t
        p,n=surf(angle,theta,.018+.010*math.sin(math.pi*t)+.007*math.sin(2*angle)**2)
        points.append(p+n*(.0025+.002*math.sin(phase+3*t)))
    add_strand(points,rng.choices(range(5),[10,25,30,17,4])[0],rng.uniform(.65,1.2))
# Staggered short-to-long crown and nape fibers break up the helmet silhouette.
for j in range(680):
    az=rng.uniform(.72,2*math.pi-.72)
    phase=rng.uniform(0,2*math.pi)
    start=rng.uniform(.28,1.08)
    end=edge(az)+rng.uniform(-.20,.17)+.06*math.sin(7*az+phase)
    points=[]
    for k in range(25):
        t=k/24
        angle=az+.39*math.sin(math.pi*t)*math.sin(az+.45)+.095*math.sin(phase+t*5)*math.sin(math.pi*t)
        theta=start+(end-start)*t
        lift=.014+.019*math.sin(math.pi*t)+.010*math.sin(az*5+phase*.15)*math.sin(math.pi*t)+.004*math.sin(az*9+phase)*t
        p,n=surf(angle,theta,lift)
        points.append(p)
    add_strand(points,rng.choices(range(5),[10,26,36,16,3])[0],rng.uniform(.65,1.15))
# Short root-to-side transitions near the offset part cover exposed dark cap.
for side in [-1,1]:
    for j in range(140):
        phase=rng.uniform(0,2*math.pi)
        start=rng.uniform(.10,.78)
        end=rng.uniform(.91,1.34)+(.07 if side==1 else 0)
        sweep=rng.uniform(.35,.95)
        points=[]
        for k in range(25):
            t=k/24
            angle=.065+side*(rng.uniform(.045,.075) if k==0 else .06+sweep*math.sin(math.pi*t*.65))+.028*math.sin(phase+4*t)*math.sin(math.pi*t)
            theta=start+(end-start)*t
            p,n=surf(angle,theta,.010+.025*math.sin(math.pi*t)+.006*math.sin(phase)*math.sin(math.pi*t))
            points.append(p)
        add_strand(points,rng.choices(range(5),[10,27,35,15,3])[0],rng.uniform(.7,1.12))
# Sample the outer face of each existing flow guide, creating hundreds of
# individually varying fine strands. Roots taper into the foundation.
for ob in locks:
    verts=ob.data.vertices
    sculpt=("sculpt fringe" in ob.name or "Secondary fringe" in ob.name)
    rows,cols=(36,24) if sculpt else (30,13)
    if len(verts)!=(rows+1)*cols:
        raise RuntimeError("Unexpected guide grid: "+ob.name)
    count=60 if sculpt else 38
    for j in range(count):
        u=(j+.4*rng.random())/count
        phase=rng.uniform(0,6.283185)
        shortening=rng.uniform(.74,1.0) if sculpt else rng.uniform(.82,1.0)
        points=[]
        for k in range(29):
            t=k/28*shortening
            ii=t*rows
            i=min(rows-1,int(ii));r=ii-i
            # Outward half of sculpt cross-section, full width of surface guides.
            jj=(.07+.43*u)*cols if sculpt else u*(cols-1)
            jj+=.52*math.sin(5*t+phase)*math.sin(math.pi*t)
            jj=max(0,min(cols-1.0001,jj))
            l=int(jj);v=jj-l
            p0=verts[i*cols+l].co.lerp(verts[i*cols+l+1].co,v)
            p1=verts[(i+1)*cols+l].co.lerp(verts[(i+1)*cols+l+1].co,v)
            p=p0.lerp(p1,r)
            n=(p-origin).normalized()
            # tuck roots down, vary exposed strand positions near the ends
            p+=n*(-.024*max(0,1-t/.20)+.003+.0045*math.sin(phase+4*t)*math.sin(math.pi*t))
            if sculpt:
                # Asymmetric flow without modifying the base character.
                side=-1 if p.x<.014 else 1
                p.x+=side*(.006*math.sin(phase+3*t)+.009*math.sin(math.pi*t))*math.sin(math.pi*t)
                p.z+=(-.012 if side<0 else .004)*math.sin(math.pi*t)+.004*math.sin(phase+5*t)*t
                # Relax the two round lobes; longer uneven face-framing tips.
                p.z-=.020*math.sin(math.pi*t)+(.023 if side<0 else .012)*t**3
                p.x+=side*.013*math.sin(2*math.pi*t)*math.sin(math.pi*t)
                p.y-=.010*t**2*math.sin(phase*.5)**2
            points.append(p)
        add_strand(points,rng.choices(range(5),[8,25,35,20,5])[0],rng.uniform(.7,1.35))
    ob.hide_render=True
    ob.hide_set(True)
# Fine, shorter overlapping locks along the nape and sides soften the cut line.
for j in range(430):
    az=rng.uniform(1.32,2*math.pi-1.32)
    phase=rng.uniform(0,2*math.pi)
    start=edge(az)-rng.uniform(.27,.58)
    finish=edge(az)+rng.uniform(.015,.14)*max(.3,-math.cos(az))
    points=[]
    for k in range(21):
        t=k/20
        angle=az+.13*math.sin(math.pi*t)*math.sin(az*2)+.042*math.sin(phase+4*t)*math.sin(math.pi*t)
        theta=start+(finish-start)*t
        p,n=surf(angle,theta,.008+.012*math.sin(math.pi*t)+.006*t**2)
        points.append(p)
    add_strand(points,rng.choices(range(5),[14,28,33,12,2])[0],rng.uniform(.6,1.1))
print("GROOM_READY",strand_count,"strands",flush=True)
scene.render.engine="CYCLES"
scene.cycles.samples=48
# Ubuntu Blender build has no OpenImageDenoiser; render without it.
scene.cycles.use_denoising=False
scene.render.resolution_x=448
scene.render.resolution_y=448
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Studio")
scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.13,.10,.18,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.5
def aim(o,at):
    o.rotation_euler=(at-o.location).to_track_quat("-Z","Y").to_euler()
def area(name,offset,power,scale,color):
    data=bpy.data.lights.new(name,"AREA")
    data.energy=power*size*size
    data.shape="DISK"
    data.size=size*scale
    data.color=color
    light=bpy.data.objects.new(name,data)
    scene.collection.objects.link(light)
    light.location=center+Vector(offset)*size
    aim(light,center)
area("Key",(-2,-3,3),180,2,(1,.87,.76))
area("Fill",(2,-2,1),90,2,(.77,.82,1))
area("Rim",(1,2,2),150,1.5,(.8,.65,1))
cam=bpy.data.objects.new("Review camera",bpy.data.cameras.new("Review camera"))
scene.collection.objects.link(cam)
scene.camera=cam
cam.data.type="ORTHO"
cam.data.ortho_scale=size*1.4
target=center+Vector((0,0,size*.08))
cam.location=target+Vector((size*2,-size*3,size*.12))
aim(cam,target)
bpy.ops.object.select_all(action="DESELECT")
fused.select_set(True)
bpy.context.view_layer.objects.active=fused
scene.render.filepath="//review.png"
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str((out/"Golge_Curtain_Groom_Trial_V3.blend").resolve()))
report={"blender":bpy.app.version_string,"head":shell.name,"hair_vertices":len(obj.data.vertices),"hair_faces":len(obj.data.polygons),"hair_sha256":hashlib.sha256(hair.read_bytes()).hexdigest(),"status":"strand_groom_v3_render_only_not_approved","candidate_locks":len(locks),"strand_count":strand_count,"candidate_vertices":sum(len(o.data.vertices) for o in [cap,*locks])}
(out/"report.json").write_text(json.dumps(report,indent=2))
report["head_world_bounds"]=[list(lo),list(hi)]
report["hair_world_bounds"]=[list(obj.matrix_world @ Vector(v)) for v in obj.bound_box]
(out/"report.json").write_text(json.dumps(report,indent=2))
print(report,flush=True)
# Preserve the editable scene and report even if the render step fails.
for name,angle in [("front",0),("threequarter",35),("side",90),("back",180)]:
    a=math.radians(angle)
    cam.location=target+Vector((math.sin(a)*size*4,-math.cos(a)*size*4,size*.12))
    aim(cam,target)
    scene.render.filepath=str((out/(name+".png")).resolve())
    bpy.ops.render.render(write_still=True)

print("Four-angle render complete",flush=True)
