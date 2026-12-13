"""Experimental runtime-card refinement, not a visual approval."""
import sys,json,struct,io
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
def refine(src,dst):
    raw=Path(src).read_bytes();n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]);binary=bytearray(raw[28+n:])
    primitive=doc['meshes'][0]['primitives'][0];attrs=primitive['attributes']
    def array(name,k):
        a=doc['accessors'][attrs[name]];v=doc['bufferViews'][a['bufferView']]
        return np.frombuffer(binary,dtype='<f4',count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    p=array('POSITION',3);uv=array('TEXCOORD_0',2)
    def smooth(a,b,x):
        t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
    t=np.clip((((1-uv[:,1])*2048)%96-4)/88,0,1)
    w=(uv[:,0]>.25)*smooth(.14,.24,p[:,2])*smooth(.025,.10,np.abs(p[:,0]))*(1-smooth(.19,.27,np.abs(p[:,0])))*smooth(.38,1,t)
    p[:,1]-=.040*w;p[:,2]+=.014*w
    acc=doc['accessors'][attrs['POSITION']];acc['min']=p.min(0).tolist();acc['max']=p.max(0).tolist()
    image_view=doc['bufferViews'][doc['images'][0]['bufferView']]
    start=image_view['byteOffset'];old=bytes(binary[start:start+image_view['byteLength']]);im=Image.open(io.BytesIO(old)).convert('RGBA')
    a=np.asarray(im).copy();rgb=a[:,:,:3].astype(np.float32)
    rgb=np.clip(rgb*1.14+7,0,255);a[:,:,:3]=rgb.astype(np.uint8)
    albedo=Image.fromarray(a).resize((1536,1536),Image.Resampling.LANCZOS)
    h=np.asarray(albedo.convert('L').filter(ImageFilter.GaussianBlur(.55)),dtype=np.float32)/255
    gy,gx=np.gradient(h);nx=-gx*2.6;ny=gy*1.0;nz=np.ones_like(nx);length=np.sqrt(nx*nx+ny*ny+nz*nz)
    normal=Image.fromarray(np.uint8(np.clip((np.stack([nx,ny,nz],axis=2)/length[:,:,None]*.5+.5)*255,0,255)))
    def encode(img,fmt,**opts):
        f=io.BytesIO();img.save(f,format=fmt,**opts);return f.getvalue()
    albedo=albedo.quantize(colors=192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    alb=encode(albedo,'PNG',optimize=True);norm=encode(normal.resize((1024,1024),Image.Resampling.LANCZOS),'PNG',optimize=True)
    assert start+image_view['byteLength']<=len(binary) and all(v.get('byteOffset',0)<=start for v in doc['bufferViews'])
    binary=bytearray(binary[:start]);image_view['byteLength']=len(alb);binary.extend(alb)
    binary.extend(b'\0'*((-len(binary))%4));off=len(binary);binary.extend(norm)
    doc['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(norm)})
    doc['images'].append({'bufferView':len(doc['bufferViews'])-1,'mimeType':'image/png','name':'Strand directional normal'})
    doc['textures'].append({'source':len(doc['images'])-1,'sampler':doc['textures'][0].get('sampler',0)})
    m=doc['materials'][0];m['normalTexture']={'index':len(doc['textures'])-1,'scale':.65};m['alphaCutoff']=.33;m['pbrMetallicRoughness']['roughnessFactor']=.84
    binary.extend(b'\0'*((-len(binary))%4));doc['buffers'][0]['byteLength']=len(binary)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    result=struct.pack('<4sII',b'glTF',2,28+len(j)+len(binary))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    Path(dst).write_bytes(result)
    print(json.dumps({'input_bytes':len(raw),'output_bytes':len(result),'max_tip_extension':float(.040*w.max()),'edited_vertices':int((w>0).sum()),'albedo_bytes':len(alb),'normal_bytes':len(norm),'visual_approval':False}))
if __name__=='__main__':refine(sys.argv[1],sys.argv[2])
