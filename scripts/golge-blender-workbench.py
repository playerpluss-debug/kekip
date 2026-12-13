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
wave.inputs["Scale"].default_value=23
wave.inputs["Distortion"].default_value=1.2
links.new(tex.outputs["UV"],wave.inputs["Vector"])
ramp=nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color=(.036,.018,.012,1)
ramp.color_ramp.elements[1].color=(.145,.083,.049,1)
links.new(wave.outputs["Color"],ramp.inputs[0])
principled=nodes.get("Principled BSDF")
links.new(ramp.outputs["Color"],principled.inputs["Base Color"])
bump=nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value=.16
bump.inputs["Distance"].default_value=.002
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
    return 1.28+1.02*(1-c)*.5+.06*math.sin(a)**2+.025*math.sin(5*a)
v=[];f=[];uv=[]
N=120;R=32
for i in range(R+1):
    for j in range(N):
        a=j*2*math.pi/N;t=.001+(edge(a)-.001)*i/R
        p,n=surf(a,t,.005+.004*math.sin(t))
        v.append(tuple(p));uv.append((j/N,i/R))
for i in range(R):
    for j in range(N):f.append((i*N+j,(i+1)*N+j,(i+1)*N+(j+1)%N,i*N+(j+1)%N))
cap=create_mesh("Curtain scalp foundation",v,f,uv,base_mat)
# Guide curves are individually placed, with differing lengths, widths and
# sweep. Each visible lock is a flattened sculptural ribbon, not a cylinder.
def lock(name,guide,width,depth):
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
        taper=(.55+.45*math.sin(math.pi*t)**.5)*(1-.82*t**9)
        lift=depth*(.35+.65*math.sin(math.pi*t)**.8)
        for j in range(cols+1):
            u=j/cols;w=2*u-1
            ridge=max(0,1-w*w)**.75
            detail=.00045*math.sin(9*math.pi*u+1.7*t)*ridge*math.sin(math.pi*t)
            q=p+across*(w*width*taper)+n*(.003+lift*ridge+detail)
            vv.append(tuple(q));uu.append((u,t))
    for i in range(rows):
        for j in range(cols):
            k=i*(cols+1)+j;ff.append((k,k+1,k+cols+2,k+cols+1))
    ob=create_mesh(name,vv,ff,uu,lock_mat)
    # Native Blender shell modifier retains a rounded thickness at visible ends.
    solid=ob.modifiers.new("Thin sculpt shell","SOLIDIFY");solid.thickness=.002;solid.offset=-1
    return ob
locks=[]
# Back and sides: a nonuniform swept flow from crown to nape.
for j in range(22):
    a=.58+j*(2*math.pi-1.16)/21
    shift=.19*math.sin(a)+.10
    finish=edge(a)+.055+.045*math.sin(j*2.1)
    guide=[(a-shift,.17+.09*math.sin(j)),(a-.24,.62),(a+.05,finish*.74),(a,finish)]
    locks.append(lock("Nape sweep %02d"%j,guide,.054+.010*math.sin(j*1.8),.010+.004*math.cos(j)))
# Offset center part with overlapping front layers; one side falls slightly lower.
for side in [-1,1]:
    for j in range(7):
        a=side*(.22+j*.105)+.055
        end=side*(.28+j*.112)+.035
        finish=1.46+.13*math.sin(j*.55)+(.065 if side==1 else 0)
        guide=[(side*.075+.035,.14+j*.045),(side*(.24+j*.075)+.03,.55),(a+side*.19,1.10),(end+side*.045,finish)]
        locks.append(lock("Curtain fringe %s %02d"%(side,j),guide,.047+.008*math.sin(j),.014+.005*math.cos(j)))
# Separate editable objects and material graph are retained in .blend.
print("NEW_CANDIDATE",len(locks),"surface-guided locks",flush=True)
scene=bpy.context.scene
scene.render.engine="CYCLES"
scene.cycles.samples=64
# Ubuntu Blender build has no OpenImageDenoiser; render without it.
scene.cycles.use_denoising=False
scene.render.resolution_x=512
scene.render.resolution_y=512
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
cap.select_set(True)
bpy.context.view_layer.objects.active=cap
scene.render.filepath="//review.png"
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str((out/"Golge_Curtain_Sculpt_Trial_V2.blend").resolve()))
report={"blender":bpy.app.version_string,"head":shell.name,"hair_vertices":len(obj.data.vertices),"hair_faces":len(obj.data.polygons),"hair_sha256":hashlib.sha256(hair.read_bytes()).hexdigest(),"status":"surface_guided_blender_trial_v2_not_approved","candidate_locks":len(locks),"candidate_vertices":sum(len(o.data.vertices) for o in [cap,*locks])}
(out/"report.json").write_text(json.dumps(report,indent=2))
report["head_world_bounds"]=[list(lo),list(hi)]
report["hair_world_bounds"]=[list(obj.matrix_world @ Vector(v)) for v in obj.bound_box]
(out/"report.json").write_text(json.dumps(report,indent=2))
print(report,flush=True)
# Preserve the editable scene and report even if the render step fails.
for name,angle in [("front",0),("side",90),("back",180)]:
    a=math.radians(angle)
    cam.location=target+Vector((math.sin(a)*size*4,-math.cos(a)*size*4,size*.12))
    aim(cam,target)
    scene.render.filepath=str((out/(name+".png")).resolve())
    bpy.ops.render.render(write_still=True)

print("Three-angle render complete",flush=True)
