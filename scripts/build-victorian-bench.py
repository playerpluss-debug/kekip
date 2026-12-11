"""Generate the approved Victorian bench sprites from the exact original model.
No scene changes or deployment. Run only for the asset update.
"""
import hashlib, io, json, pathlib, struct, sys, urllib.request
import numpy as np
import trimesh
from PIL import Image

URL="https://vinish-models.pages.dev/benches/victorian-park-bench.glb"
SHA256="dce42cafb30aa96c1b04adbea023e28774067f1701322f0c76a576613a708cf1"
OUT=pathlib.Path("public/party-lab/city-art/furniture/victorian")
OUT.mkdir(parents=True, exist_ok=True)
if len(sys.argv)>1:
    b=pathlib.Path(sys.argv[1]).read_bytes()
else:
    req=urllib.request.Request(URL,headers={"User-Agent":"KEKIP-City asset builder"})
    with urllib.request.urlopen(req,timeout=60) as response:
        b=response.read(2_000_000)
assert hashlib.sha256(b).hexdigest()==SHA256, "Original asset changed; abort without publishing"
n=struct.unpack_from("<I",b,12)[0]; j=json.loads(b[20:20+n]); binary=bytearray(b[28+n:]); binary=binary[:j["buffers"][0]["byteLength"]]
idx=j["textures"][j["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]
im=j["images"][idx]; bv=j["bufferViews"][im["bufferView"]]; off=bv.get("byteOffset",0)
tex=Image.open(io.BytesIO(binary[off:off+bv["byteLength"]])).convert("RGB")
a=np.asarray(tex,dtype=float); l=a@np.array([.2126,.7152,.0722]); med=np.median(l)
v=np.clip(l/max(med,1),.30,1.85); rgb=np.clip(v[...,None]*np.array([83,52,88]),0,255).astype(np.uint8)
buf=io.BytesIO(); Image.fromarray(rgb).save(buf,format="JPEG",quality=95); new=buf.getvalue()
binary.extend(b"\0"*((-len(binary))%4)); offset=len(binary); binary.extend(new)
j["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":len(new)})
im["bufferView"]=len(j["bufferViews"])-1; im["mimeType"]="image/jpeg"
j["materials"][0]["name"]="KEKIP_Plum_Iron"
j["asset"]["copyright"]="Victorian Park Bench by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0; recoloured for KEKIP City."
j["buffers"][0]["byteLength"]=len(binary); binary.extend(b"\0"*((-len(binary))%4))
js=json.dumps(j,separators=(",",":")).encode(); js+=b" "*((-len(js))%4)
glb=struct.pack("<III",0x46546c67,2,12+8+len(js)+8+len(binary))+struct.pack("<II",len(js),0x4e4f534a)+js+struct.pack("<II",len(binary),0x004e4942)+binary
model=OUT/"victorian-bank-kekip.glb"; model.write_bytes(glb)
s=trimesh.load(model,force="scene"); assert sum(len(g.faces) for g in s.geometry.values())==17269
S=640; scale=260; elevation=np.arctan(.5); views={"east":-45,"south":45,"north":-135,"west":135}; metadata={}
for name,deg in views.items():
    theta=np.deg2rad(deg); right=np.array([np.cos(theta),0,-np.sin(theta)])
    up=np.array([-np.sin(theta)*np.sin(elevation),np.cos(elevation),-np.cos(theta)*np.sin(elevation)])
    toward=np.cross(right,up); origin=np.array([S/2,S*.70]); zbuf=np.full((S,S),-np.inf); canvas=np.zeros((S,S,4),np.uint8)
    light=.62*toward+.60*up-.25*right; light/=np.linalg.norm(light)
    def project(v):return np.stack([v@right*scale+origin[0],-v@up*scale+origin[1]],-1)
    for g in s.geometry.values():
        v=g.vertices; faces=g.faces; p=project(v); depth=v@toward; normals=g.vertex_normals; mat=g.visual.material
        texture=np.asarray(mat.baseColorTexture.convert("RGB")) if mat.baseColorTexture else None
        uv=g.visual.uv if texture is not None else None
        base=np.array(mat.baseColorFactor[:3] if mat.baseColorFactor is not None else [170,170,170],float)
        for face in faces:
            pts=p[face]; x0=max(0,int(np.floor(pts[:,0].min()))); x1=min(S-1,int(np.ceil(pts[:,0].max())))
            y0=max(0,int(np.floor(pts[:,1].min()))); y1=min(S-1,int(np.ceil(pts[:,1].max())))
            if x1<x0 or y1<y0:continue
            a,b,c=pts; ab=b-a; ac=c-a; den=ab[0]*ac[1]-ab[1]*ac[0]
            if abs(den)<1e-8:continue
            xx,yy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
            dx=xx-a[0]; dy=yy-a[1]; u=(dx*ac[1]-dy*ac[0])/den; w=(ab[0]*dy-ab[1]*dx)/den; t=1-u-w
            dd=t*depth[face[0]]+u*depth[face[1]]+w*depth[face[2]]; z=zbuf[y0:y1+1,x0:x1+1]
            mask=(t>=-1e-6)&(u>=-1e-6)&(w>=-1e-6)&(dd>z)
            if not mask.any():continue
            weights=np.stack([t[mask],u[mask],w[mask]],1); nn=weights@normals[face]
            nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-8)
            shade=(.59+.43*np.maximum(nn@light,0)+.09*np.maximum(nn@up,0))[:,None]
            if texture is not None:
                q=weights@uv[face]; tx=np.clip((q[:,0]%1*texture.shape[1]).astype(int),0,texture.shape[1]-1)
                ty=np.clip(((1-q[:,1])%1*texture.shape[0]).astype(int),0,texture.shape[0]-1); col=texture[ty,tx].astype(float)
            else:col=np.tile(base,(len(weights),1))
            result=np.clip(col*shade+3,0,255).astype(np.uint8); region=canvas[y0:y1+1,x0:x1+1]
            region[mask,:3]=result; region[mask,3]=255; z[mask]=dd[mask]
    img=Image.fromarray(canvas); box=img.getbbox(); assert box
    box=(max(0,box[0]-4),max(0,box[1]-4),min(S,box[2]+4),min(S,box[3]+4)); img=img.crop(box)
    img.save(OUT/f"victorian-{name}.webp",lossless=True,method=6); w,h=img.size
    def norm(p):return [(float(p[0])-box[0])/w,(float(p[1])-box[1])/h]
    metadata[name]={"pixelSize":[w,h],"groundAnchor":norm(origin),"seatCenter":norm(project(np.array([0,.47,.04]))),"seatLeft":norm(project(np.array([-.43,.47,.04]))),"seatRight":norm(project(np.array([.43,.47,.04]))),"pixelsPerMetre":scale,"azimuth":deg}
    assert w==459 and h==(405 if name in ("east","south") else 361), (name,w,h)
    print(name,img.size,metadata[name]["seatCenter"])
meta={"model":"victorian-bank-kekip.glb","dimensionsMetres":[1.8,.887461,.73453],"seatHeightMetres":.47,"seatAnchorModel":[0,.47,.04],"seatAnchorCandidates":[[-.43,.47,.04],[.43,.47,.04]],"front":"+Z","views":metadata,"note":"Projection anchors derived from mesh; character fit and city angle require live verification."}
(OUT/"bank-metadata.json").write_text(json.dumps(meta,indent=2)+"\n")
(OUT/"CREDITS.txt").write_text(j["asset"]["copyright"]+"\nhttps://creativecommons.org/licenses/by/4.0/\nSource: https://vinish.dev/free-3d-models/benches\nChanges: plum iron texture and four orthographic sprite renders.\n")
