"""Offline GLB acceptance checks for Gölge's existing game hair loader.
Usage: python3 scripts/golge-hair-glb-audit.py candidate.glb
Static compatibility only; does not certify visual quality.
"""
import json
import math
import struct
import sys
from pathlib import Path

def check(path):
    raw=Path(path).read_bytes()
    assert len(raw)>=20, "Truncated GLB"
    magic,version,length=struct.unpack_from("<4sII",raw)
    assert magic==b"glTF" and version==2 and length==len(raw), "Invalid GLB header"
    n,kind=struct.unpack_from("<I4s",raw,12)
    assert kind==b"JSON" and n<=len(raw)-20, "Invalid JSON chunk"
    doc=json.loads(raw[20:20+n])
    mesh_nodes=[node for node in doc.get("nodes",[]) if "mesh" in node]
    assert len(mesh_nodes)==1, "Expected one mesh node"
    node=mesh_nodes[0]
    assert "skin" not in node, "Hair must not be skinned"
    assert node.get("extras",{}).get("kekipHairFit")=="golge-ortak-core-v1", "Missing Gölge fit tag"
    prims=doc["meshes"][node["mesh"]]["primitives"]
    assert len(prims)==1, "Expected one primitive/material"
    p=prims[0]
    assert p.get("mode",4)==4 and "indices" in p, "Indexed triangles required"
    attrs=p["attributes"]
    assert all(k in attrs for k in ("POSITION","NORMAL","TEXCOORD_0")), "Missing vertex attributes"
    acc=doc["accessors"]
    pos=acc[attrs["POSITION"]]
    dims=[b-a for a,b in zip(pos["min"],pos["max"])]
    assert len(dims)==3 and all(math.isfinite(x) and .075<x<1.2 for x in dims), "Invalid head-local dimensions"
    assert all(acc[attrs[k]]["count"]==pos["count"] for k in ("NORMAL","TEXCOORD_0")), "Attribute counts differ"
    mat=doc["materials"][p["material"]]
    tex=mat.get("pbrMetallicRoughness",{}).get("baseColorTexture")
    assert tex is not None, "Baked albedo texture is mandatory for game loader"
    image=doc["images"][doc["textures"][tex["index"]]["source"]]
    assert "bufferView" in image or image.get("uri","").startswith("data:"), "Texture must be embedded"
    count=acc[p["indices"]]["count"]
    assert count%3==0, "Invalid triangle count"
    warnings=[]
    if count//3>30000:warnings.append("Above provisional 30k triangle budget; optimize after visual approval")
    if len(raw)>2*1024*1024:warnings.append("Above provisional 2 MiB transfer budget")
    return {"status":"static_checks_passed","triangles":count//3,"vertices":pos["count"],"bytes":len(raw),"dimensions":dims,"warnings":warnings,"visual_approval":False}

if __name__=="__main__":
    if len(sys.argv)!=2:sys.exit("Usage: python3 scripts/golge-hair-glb-audit.py candidate.glb")
    try:print(json.dumps(check(sys.argv[1]),indent=2))
    except (AssertionError,KeyError,IndexError,ValueError,struct.error) as e:sys.exit("FAIL: "+str(e))
