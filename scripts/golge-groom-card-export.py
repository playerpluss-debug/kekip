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
# One embedded atlas: solid base tile and four independent cutout card tiles.
N=1024
rng=np.random.default_rng(91)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
pixels=np.ones((N,N,4),dtype=np.float32)
for i in range(4):
    start=i*256
    x=xx[:,start:start+256]-start
    y=yy[:,start:start+256]/(N-1)
    v=(x+.65*np.sin(y*11+i)+1.15*np.sin(y*4+x*.08))
    fine=(.5+.5*np.sin(v*1.9))*.6+(.5+.5*np.sin(v*.64+i))*.4
    noise=rng.random((N,256),dtype=np.float32)
    shade=.68+.48*fine+.08*noise
    rgb=np.array([.065,.035,.023],dtype=np.float32)
    pixels[:,start:start+256,:3]=shade[:,:,None]*rgb
    if i:
        half=116*(1-.85*y**5)
        feather=np.clip((half-np.abs(x-127.5))/5,0,1)
        tip=np.clip((1-y)*28+.28*np.sin(v*1.1),0,1)
        gaps=np.clip(.72+.40*np.sin(v*1.7),0,1)
        pixels[:,start:start+256,3]=feather*tip*gaps
# Blender stores image pixels in linear space.
im=bpy.data.images.new("Groom card atlas",width=N,height=N,alpha=True)
im.pixels.foreach_set(pixels.ravel())
im.update()
im.filepath_raw=str((out/"Groom_Card_Atlas.png").resolve())
im.file_format="PNG"
im.save()
im.pack()
mat=bpy.data.materials.new("Groom card game atlas")
mat.use_nodes=True
mat.blend_method="CLIP";mat.alpha_threshold=.34;mat.use_backface_culling=False
nodes=mat.node_tree.nodes
bs=nodes.get("Principled BSDF")
bs.inputs["Roughness"].default_value=.62
bs.inputs["Metallic"].default_value=0
tex=nodes.new("ShaderNodeTexImage");tex.image=im
mat.node_tree.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
mat.node_tree.links.new(tex.outputs["Alpha"],bs.inputs["Alpha"])
verts=[];faces=[];uv=[]
# Preserve base cap with opaque directional tile.
for vertex in cap.data.vertices:
    verts.append(tuple(cap.matrix_world@vertex.co))
    uv.append((0,0))
for poly in cap.data.polygons:
    # cap has a UV seam; split loops for correct per-face UV.
    ids=[]
    for li in poly.loop_indices:
        vi=cap.data.loops[li].vertex_index
        ids.append(len(verts))
        verts.append(tuple(cap.matrix_world@cap.data.vertices[vi].co))
        u,v=cap.data.uv_layers.active.data[li].uv
        uv.append((.008+.234*u,.008+.984*(1-v)))
    faces.append(tuple(ids))
# Remove unused initial vertices.
n=len(cap.data.vertices)
verts=verts[n:];uv=uv[n:];faces=[tuple(i-n for i in f) for f in faces]
center=Vector((0,-.005,1.51))
card_count=0
def card(group,tile):
    global card_count
    arr=np.stack(group)
    # Preserve source flow, with a gentle surface offset and edge coverage.
    ids=np.linspace(0,arr.shape[1]-1,17).round().astype(int)
    arr=arr[:,ids,:]
    avg=arr.mean(axis=0)
    start=len(verts)
    for j in range(len(ids)):
        p=Vector(avg[j])
        tangent=Vector(avg[min(j+1,len(ids)-1)]-avg[max(0,j-1)]).normalized()
        normal=(p-center).normalized()
        across=tangent.cross(normal).normalized()
        if across.length<.01:across=Vector((1,0,0))
        offsets=[(Vector(x)-p).dot(across) for x in arr[:,j,:]]
        low,high=min(offsets),max(offsets)
        width=max(.003,(high-low)*.5+.003)
        mid=(low+high)*.5
        # Slightly arched card, not a bulky tube.
        for k,u in enumerate([-1,0,1]):
            pos=p+across*(mid+u*width)+normal*(.0018+.0015*(1-u*u))
            verts.append(tuple(pos))
            uv.append(((tile*256+8+(u+1)*.5*239)/1024, .99-.98*j/(len(ids)-1)))
    for j in range(len(ids)-1):
        for k in range(2):
            v=start+j*3+k;faces.append((v,v+1,v+4,v+3))
    card_count+=1
# Ordered scalp fibers: reduced coverage cards around the head.
for i in range(0,1250,20):
    if len(strands[i:min(i+20,1250)])>1:card(strands[i:min(i+20,1250)],1+i//20%3)
# Exact guide batches: V3 has 18 free sculpt and 40 surface locks.
idx=2210
for b in range(58):
    # 32 rear guides, then per-side 9 sculpt guides and 4 crown guides.
    sculpt=(32<=b<41 or 45<=b<54)
    count=60 if sculpt else 38
    group=strands[idx:idx+count]
    idx+=count
    step=10 if sculpt else 13
    for j in range(0,count,step):
        batch=group[j:j+step]
        if len(batch)>1:card(batch,1+(b+j)%3)
assert idx==4810,idx
mesh=bpy.data.meshes.new("Groom cards combined")
mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new("Golge_Curtain_Groom_Cards",mesh)
bpy.context.scene.collection.objects.link(obj)
mesh.materials.append(mat)
layer=mesh.uv_layers.new(name="UVMap")
for poly in mesh.polygons:
    poly.use_smooth=True
    for li in poly.loop_indices:layer.data[li].uv=uv[mesh.loops[li].vertex_index]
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
report={"cards":card_count,"vertices":len(mesh.vertices),"faces":len(mesh.polygons),"source_strands":len(strands),"status":"experimental_not_approved"}
(out/"card_report.json").write_text(json.dumps(report,indent=2))
print("CARD_EXPORT",report,flush=True)
