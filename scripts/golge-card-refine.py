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
    p[:,1]-=.045*w;p[:,2]+=.014*w
    # Shallow irregular rear relief, avoiding the face hairline.
    cap=uv[:,0]<.25
    angle=np.arctan2(p[:,0],-p[:,2]); radial=p.copy();radial[:,1]-=.02
    radial/=np.maximum(np.linalg.norm(radial,axis=1,keepdims=True),1e-6)
    rear=smooth(.01,.17,-p[:,2]); height=smooth(-.17,-.035,p[:,1])*(1-smooth(.16,.26,p[:,1]))
    waves=(.5+.5*np.sin(10*angle+7*p[:,1]+.55*np.sin(3*angle)))**2
    lift=rear*height*(.005*waves*cap+(.004+.008*waves)*~cap)
    p+=radial*lift[:,None]
    normals=array('NORMAL',3);old=normals.copy()
    ia=doc['accessors'][primitive['indices']];iv=doc['bufferViews'][ia['bufferView']]
    idx=np.frombuffer(binary,dtype={5123:'<u2',5125:'<u4'}[ia['componentType']],count=ia['count'],offset=iv.get('byteOffset',0)+ia.get('byteOffset',0)).reshape(-1,3)
    cross=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]])
    cross*=np.where((cross*old[idx].mean(1)).sum(1)<0,-1,1)[:,None]
    accum=np.zeros_like(normals)
    for k in range(3):np.add.at(accum,idx[:,k],cross)
    mag=np.linalg.norm(accum,axis=1,keepdims=True);good=mag[:,0]>1e-10
    normals[good]=accum[good]/mag[good]
    acc=doc['accessors'][attrs['POSITION']];acc['min']=p.min(0).tolist();acc['max']=p.max(0).tolist()
    image_view=doc['bufferViews'][doc['images'][0]['bufferView']]
    start=image_view['byteOffset'];old=bytes(binary[start:start+image_view['byteLength']]);im=Image.open(io.BytesIO(old)).convert('RGBA')
    a=np.asarray(im).copy();rgb=a[:,:,:3].astype(np.float32)
    rgb=np.clip(rgb*1.70+22,0,255)
    h0,w0=a.shape[:2];bw=w0//4
    y,x=np.mgrid[0:h0,0:bw].astype(np.float32)
    u=x/bw;v=y/h0
    phase=2*np.pi*(9*u+.27*np.sin(4*v+6*u)+.18*np.sin(11*u+2*v))
    flow=.77+.34*(.5+.5*np.sin(phase))+.12*np.sin(2*phase+.8)
    rgb[:,:bw,:]*=flow[:,:,None]
    a[:,:bw,3]=255
    a[:,:,:3]=np.clip(rgb,0,255).astype(np.uint8)
    albedo=Image.fromarray(a).resize((1536,1536),Image.Resampling.LANCZOS)
    h=np.asarray(albedo.convert('L').filter(ImageFilter.GaussianBlur(.55)),dtype=np.float32)/255
    gy,gx=np.gradient(h);nx=-gx*3.0;ny=gy*1.2;nz=np.ones_like(nx);length=np.sqrt(nx*nx+ny*ny+nz*nz)
    normal=Image.fromarray(np.uint8(np.clip((np.stack([nx,ny,nz],axis=2)/length[:,:,None]*.5+.5)*255,0,255)))
    def encode(img,fmt,**opts):
        f=io.BytesIO();img.save(f,format=fmt,**opts);return f.getvalue()
    albedo=albedo.quantize(colors=192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    alb=encode(albedo,'PNG',optimize=True);norm=encode(normal.resize((768,768),Image.Resampling.LANCZOS),'PNG',optimize=True)
    assert start+image_view['byteLength']<=len(binary) and all(v.get('byteOffset',0)<=start for v in doc['bufferViews'])
    binary=bytearray(binary[:start]);image_view['byteLength']=len(alb);binary.extend(alb)
    binary.extend(b'\0'*((-len(binary))%4));off=len(binary);binary.extend(norm)
    doc['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(norm)})
    doc['images'].append({'bufferView':len(doc['bufferViews'])-1,'mimeType':'image/png','name':'Strand directional normal'})
    doc['textures'].append({'source':len(doc['images'])-1,'sampler':doc['textures'][0].get('sampler',0)})
    m=doc['materials'][0];m['normalTexture']={'index':len(doc['textures'])-1,'scale':.8};m['alphaCutoff']=.29;m['pbrMetallicRoughness']['roughnessFactor']=.68
    binary.extend(b'\0'*((-len(binary))%4));doc['buffers'][0]['byteLength']=len(binary)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    result=struct.pack('<4sII',b'glTF',2,28+len(j)+len(binary))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    Path(dst).write_bytes(result)
    print(json.dumps({'input_bytes':len(raw),'output_bytes':len(result),'max_tip_extension':float(.045*w.max()),'edited_vertices':int((w>0).sum()),'albedo_bytes':len(alb),'normal_bytes':len(norm),'visual_approval':False}))
if __name__=='__main__':refine(sys.argv[1],sys.argv[2])
