"""Final bounded visual revision. No production writes."""
import struct,json,sys,io
from pathlib import Path
import numpy as np
from PIL import Image
def run(src,dst):
 b=Path(src).read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);raw=bytearray(b[28+n:]);pr=d['meshes'][0]['primitives'][0]
 def arr(k,size):
  a=d['accessors'][pr['attributes'][k]];v=d['bufferViews'][a['bufferView']]
  assert a['componentType']==5126 and v.get('byteStride',size*4)==size*4
  return np.frombuffer(raw,'<f4',count=a['count']*size,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,size)
 def sm(a,b,x):
  t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
 p=arr('POSITION',3);uv=arr('TEXCOORD_0',2);norm=arr('NORMAL',3);old=norm.copy();orig=p.copy()
 assert len(p)==3961+323*39 and np.all(uv[:3961,0]<.25) and np.all(uv[3961:,0]>.25)
 cards=p[3961:].reshape(323,13,3,3);center=cards.copy().mean(2);t=np.linspace(0,1,13)
 # Shape the fringe by flow and tip position rather than a global scaling.
 for i,c in enumerate(cards):
  e=center[i,-1];side=-1 if e[0]<.008 else 1
  front=float(sm(.15,.26,e[2]))
  inner=float(1-sm(.075,.18,abs(e[0])))
  if front>.02:
   bend=front*(.018+.008*np.sin(i*.63))
   c[:,:,0]+=(side*bend*np.sin(np.pi*t)-side*front*inner*.024*sm(.45,1,t))[:,None]
   c[:,:,1]+=(front*(.009*np.sin(np.pi*t)-(.018 if side<0 else .010)*inner*sm(.4,1,t)))[:,None]
   c[:,:,2]+=(front*(.009*np.sin(np.pi*t)-.010*sm(.65,1,t)))[:,None]
   # Keep the front tips above the eye region.
   c[:,:,1]=np.maximum(c[:,:,1],-.068)
  # Subtle raised, overlapping rear locks instead of a perfectly round shell.
  rear=float(sm(.09,.22,-e[2]));a=np.arctan2(e[0],-e[2])
  if rear>.02:
   lobe=(.5+.5*np.cos(6*a+3*t+.4))*np.sin(np.pi*t)
   c[:,:,0]+=(rear*.013*np.sin(a)*lobe)[:,None]
   c[:,:,2]-=(rear*.017*lobe)[:,None]
   c[:,:,1]+=(rear*(.010*np.sin(6*a+.5)*sm(.7,1,t)))[:,None]
  mid=c.mean(1,keepdims=True)
  c[:]=mid+(c-mid)*(1+.09*np.sin(np.pi*t)[:,None,None])
 # Smooth the underlying forehead edge in UV-ring order, keeping it behind the fringe.
 cap=p[:3961];x,y,z=cap.T.copy()
 edge=sm(.78,1,1-uv[:3961,1]);front=sm(.10,.23,z);inner=1-sm(.08,.20,np.abs(x))
 cap[:,1]+=.010*edge*front*inner
 cap[:,2]-=.004*edge*front
 rear=sm(.06,.21,-z);a=np.arctan2(x,-z)
 cap[:,2]-=.004*rear*(.5+.5*np.cos(6*a+5*y))*sm(-.19,.04,y)
 ia=d['accessors'][pr['indices']];iv=d['bufferViews'][ia['bufferView']]
 idx=np.frombuffer(raw,dtype={5123:'<u2',5125:'<u4'}[ia['componentType']],count=ia['count'],offset=iv.get('byteOffset',0)+ia.get('byteOffset',0)).reshape(-1,3)
 cross=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]])
 cross*=np.where((cross*old[idx].mean(1)).sum(1)<0,-1,1)[:,None]
 accum=np.zeros_like(norm)
 for k in range(3):np.add.at(accum,idx[:,k],cross)
 mag=np.linalg.norm(accum,axis=1);good=mag>1e-10;norm[good]=accum[good]/mag[good,None]
 ac=d['accessors'][pr['attributes']['POSITION']];ac['min']=p.min(0).tolist();ac['max']=p.max(0).tolist()
 assert np.isfinite(p).all() and np.isfinite(norm).all()
 # Replace the noisy opaque scalp boundary with a narrow continuous fade.
 # Adjust base directional shading, not the per-lock strand projection.
 tex=d['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
 img=d['images'][d['textures'][tex]['source']];view=d['bufferViews'][img['bufferView']]
 start=view.get('byteOffset',0);end=start+view['byteLength']
 a=np.array(Image.open(io.BytesIO(raw[start:end])).convert('RGBA'));h,w=a.shape[:2];bw=w//4
 yy,xx=np.mgrid[0:h,0:bw].astype(np.float32);u=xx/bw;v=yy/h
 edge=.008+.0025*np.sin(2*np.pi*17*u)+.001*np.sin(2*np.pi*83*u)
 a[:,:bw,3]=np.uint8(255*sm(edge,edge+.007,v))
 flow=2*np.pi*(6*u+.13*np.sin(9*v+7*u)+.09*np.sin(13*u+4*v))
 shade=.92+.14*np.cos(flow)+.05*np.cos(2*flow+.7)
 a[:,:bw,:3]=np.clip(a[:,:bw,:3].astype(np.float32)*shade[:,:,None]+3,0,255).astype(np.uint8)
 f=io.BytesIO();Image.fromarray(a).quantize(colors=224,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(f,format='PNG',optimize=True)
 png=f.getvalue();pad=b'\0'*((-len(png))%4);aligned_end=start+((end-start+3)//4*4);delta=len(png)+len(pad)-(aligned_end-start)
 raw=raw[:start]+png+pad+raw[aligned_end:]
 for bv in d['bufferViews']:
  if bv is not view and bv.get('byteOffset',0)>=aligned_end:bv['byteOffset']+=delta
 view['byteLength']=len(png);d['buffers'][0]['byteLength']=len(raw)
 d['materials'][0]['alphaCutoff']=.26
 d['materials'][0]['pbrMetallicRoughness']['roughnessFactor']=.65
 j=json.dumps(d,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 Path(dst).write_bytes(out)
 print(json.dumps({'revision':3,'triangles':len(idx),'bytes':len(out),'visual_approval':False,'max_displacement':float(np.linalg.norm(p-orig,axis=1).max())}))
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
