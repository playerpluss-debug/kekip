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
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
scene.render.filepath="//review.png"
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str((out/"Golge_Curtain_Workbench.blend").resolve()))
report={"blender":bpy.app.version_string,"head":shell.name,"hair_vertices":len(obj.data.vertices),"hair_faces":len(obj.data.polygons),"hair_sha256":hashlib.sha256(hair.read_bytes()).hexdigest(),"status":"import_render_proof_not_new_hair"}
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
