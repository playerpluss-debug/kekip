"""Experimental groom-to-card exporter. Run inside Blender with the saved V3 scene.
Uses the actual guide strand positions; atlas is procedural, NOT a groom bake.
Do not publish this candidate until it passes visual and browser QA.
"""
import bpy, math, json, random
import numpy as np
from mathutils import Vector
from pathlib import Path
out=Path("blender-hair-review")
groom=bpy.data.objects["Curtain strand groom"]
shell=bpy.data.objects["head_neck_implicit"]
cap=bpy.data.objects["Curtain scalp foundation"]
strands=[np.array([tuple(p.co[:3]) for p in sp.points],dtype=np.float32) for sp in groom.data.splines]
assert len(strands)==5240, f"Unexpected V3 strand count {len(strands)}"
# V2: project actual source strand paths into each card's local UV frame.
# This is a guide projection with interpolated coverage, not a Cycles bake.
N=2048
TW=80;TH=96;COLS=19;BASE=512
rng=np.random.default_rng(91)
pixels=np.zeros((N,N,4),dtype=np.float32)
pixels[:,:,:3]=(.028,.015,.010)
# Opaque scalp tile: longitudinal, irregular fine color variation.
x=np.arange(BASE,dtype=np.float32)[None,:]
y=np.arange(N,dtype=np.float32)[:,None]/(N-1)
v=x+1.8*np.sin(y*12+x*.03)+2.1*np.sin(y*5+x*.12)
shade=.55+.48*(.5+.5*np.sin(v*1.14))+.22*(.5+.5*np.sin(v*.29))+.08*np.sin(v*2.3+y*21)
pixels[:,:BASE,:3]=shade[:,:,None]*np.array([.075,.043,.028],np.float32)
pixels[:,:BASE,3]=1
mat=bpy.data.materials.new("Projected groom card atlas")
mat.use_nodes=True
mat.blend_method="CLIP";mat.alpha_threshold=.25;mat.use_backface_culling=False
nodes=mat.node_tree.nodes
bs=nodes.get("Principled BSDF")
bs.inputs["Roughness"].default_value=.58
bs.inputs["Metallic"].default_value=0
tex=nodes.new("ShaderNodeTexImage")
mat.node_tree.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
mat.node_tree.links.new(tex.outputs["Alpha"],bs.inputs["Alpha"])
verts=[];faces=[];uv=[];face_uv=[]
# Retain shared base vertices so its normals interpolate across faces.
for vertex in cap.data.vertices:
    verts.append(tuple(cap.matrix_world@vertex.co))
    uv.append((0,0))
for poly in cap.data.polygons:
    ids=[];coords=[]
    for li in poly.loop_indices:
        ids.append(cap.data.loops[li].vertex_index)
        u,v=cap.data.uv_layers.active.data[li].uv
        coords.append((.002+.246*u,.008+.984*v))
    faces.append(tuple(ids));face_uv.append(coords)
center=Vector((0,-.005,1.51))
card_count=0
used=0
def card(group):
    global card_count,used
    if len(group)<2:return
    arr=np.stack(group)
    used+=len(group)
    # Keep geometry compact; project every strand in the group into the tile.
    ids=np.linspace(0,arr.shape[1]-1,13).round().astype(int)
    arr=arr[:,ids,:]
    avg=arr.mean(axis=0)
    start=len(verts)
    tx=BASE+(card_count%COLS)*TW;ty=(card_count//COLS)*TH
    assert tx+TW<=N and ty+TH<=N, "Atlas tile capacity exceeded"
    projections=[]
    for j in range(len(ids)):
        p=Vector(avg[j])
        tangent=Vector(avg[min(j+1,len(ids)-1)]-avg[max(0,j-1)]).normalized()
        normal=(p-center).normalized()
        across=tangent.cross(normal).normalized()
        if across.length<.01:across=Vector((1,0,0))
        offsets=np.array([(Vector(x)-p).dot(across) for x in arr[:,j,:]])
        low,high=float(offsets.min()),float(offsets.max())
        width=max(.0028,(high-low)*.5+.002)
        mid=(low+high)*.5
        projections.append((offsets-mid)/width)
        for u in [-1,0,1]:
            pos=p+across*(mid+u*width)+normal*(.0012+.001*(1-u*u))
            verts.append(tuple(pos))
            # Root is bottom of texture, tip top. Alpha follows actual projection.
            uv.append(((tx+4+(u+1)*.5*(TW-8))/N,(ty+4+(TH-8)*j/(len(ids)-1))/N))
    for j in range(len(ids)-1):
        for k in range(2):
            v=start+j*3+k;f=(v,v+1,v+4,v+3)
            faces.append(f);face_uv.append([uv[i] for i in f])
    paths=np.array(projections).T
    # Subdivide between neighboring guide paths for soft, dense coverage.
    paths=paths[np.argsort(paths[:,len(ids)//2])]
    yy=np.arange(TH,dtype=np.float32)
    t=np.clip((yy-4)/(TH-8),0,1)
    xx=np.arange(TW,dtype=np.float32)[None,:]
    alpha=np.zeros((TH,TW),dtype=np.float32)
    brightness=np.zeros_like(alpha)
    count=max(38,len(paths)*3)
    for k in range(count):
        q=k/(count-1)*(len(paths)-1)
        lo=min(len(paths)-2,int(q));f=q-lo
        path=paths[lo]*(1-f)+paths[lo+1]*f
        line=np.interp(t,np.linspace(0,1,len(ids)),path)
        line+=.015*np.sin(t*8+rng.uniform(0,6.28))*np.sin(np.pi*t)
        px=4+(line+1)*.5*(TW-8)
        end=rng.uniform(.84,1.04)
        strand=np.clip(1.30-np.abs(xx-px[:,None]),0,1)
        strand*=np.clip((end-t)*35,0,1)[:,None]
        strand*=((yy>=3)&(yy<TH-3))[:,None]
        val=rng.uniform(.62,1.65)
        brightness=np.maximum(brightness,strand*val)
        alpha=np.maximum(alpha,strand)
    tile=pixels[ty:ty+TH,tx:tx+TW]
    tile[:,:,:3]=np.maximum(.30,brightness)[:,:,None]*np.array([.085,.047,.030],np.float32)
    tile[:,:,3]=alpha
    card_count+=1
def grouped(start,end,step,sort=False):
    items=strands[start:end]
    if sort:
        # Randomly seeded undergrowth must be grouped by spatial direction.
        items=sorted(items,key=lambda p:(math.atan2(float(p[-1,0]),float(-p[-1,1]))+2*math.pi)%(2*math.pi))
    for i in range(0,len(items),step):
        group=items[i:i+step]
        if len(group)==1:group=items[max(0,i-1):i+1]
        card(group)
# Cover all V3 fiber populations, including transitions and nape.
grouped(0,1250,25,True)
grouped(1250,1930,28,True)
grouped(1930,2070,14,True)
grouped(2070,2210,14,True)
idx=2210
for b in range(58):
    sculpt=(32<=b<41 or 45<=b<54)
    count=60 if sculpt else 38
    grouped(idx,idx+count,12 if sculpt else 13)
    idx+=count
assert idx==4810,idx
grouped(4810,5240,25,True)
im=bpy.data.images.new("Projected groom card atlas",width=N,height=N,alpha=True)
im.pixels.foreach_set(pixels.ravel())
im.update()
im.filepath_raw=str((out/"Groom_Card_Atlas.png").resolve())
im.file_format="PNG";im.save();im.pack()
tex.image=im
print("PROJECTED_ATLAS",card_count,"cards",used,"fiber references",flush=True)
mesh=bpy.data.meshes.new("Groom cards combined")
mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new("Golge_Curtain_Groom_Cards",mesh)
bpy.context.scene.collection.objects.link(obj)
mesh.materials.append(mat)
layer=mesh.uv_layers.new(name="UVMap")
for poly in mesh.polygons:
    poly.use_smooth=True
    for li,coord in zip(poly.loop_indices,face_uv[poly.index]):layer.data[li].uv=coord
obj["kekipHairFit"]="golge-ortak-core-v1"
# Show a render of the cards before conversion to shell-local coordinates.
groom.hide_render=True
cap.hide_render=True
scene=bpy.context.scene
cam=scene.camera
target=Vector((0,-.005,1.47))
scene.cycles.samples=32
for name,angle in [("card_front",0),("card_side",90),("card_back",180)]:
    a=math.radians(angle)
    cam.location=target+Vector((math.sin(a)*2.3,-math.cos(a)*2.3,.06))
    cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler()
    scene.render.filepath=str((out/(name+".png")).resolve())
    bpy.ops.render.render(write_still=True)
# GLB expects donor shell-local coordinates, not Blender scene position.
inv=shell.matrix_world.inverted()
for v in mesh.vertices:v.co=inv@v.co
mesh.update()
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True);bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.gltf(filepath=str((out/"Golge_Curtain_Groom_Cards.glb").resolve()),export_format="GLB",use_selection=True,export_extras=True)
report={"cards":card_count,"vertices":len(mesh.vertices),"faces":len(mesh.polygons),"source_strands":len(strands),"used_fiber_references":used,"status":"projected_atlas_v2_not_approved"}
(out/"card_report.json").write_text(json.dumps(report,indent=2))
print("CARD_EXPORT",report,flush=True)
