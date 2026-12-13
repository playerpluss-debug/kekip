"""Bounded visual revision 2: taper the silhouette, groom the hairline and unify rear flow."""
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
 for i,c in enumerate(cards):
  e=center[i,-1];side=-1 if e[0]<.008 else 1
  front=float(sm(.08,.23,e[2]));inner=float(1-sm(.07,.17,abs(e[0])))
  # Unequal swept tips, avoiding one straight fringe edge.
  if front>.02:
   length=(.013+.008*np.sin(i*.79))*(1-.7*inner)
   c[:,:,1]-=(front*length*sm(.38,1,t))[:,None]
   c[:,:,0]+=(side*front*(.013+.009*np.sin(i*.45))*np.sin(np.pi*t)*sm(.12,.58,t))[:,None]
   c[:,:,2]-=(front*(.006+.006*inner)*sm(.50,1,t))[:,None]
  rear=float(sm(.03,.19,-e[2]))
  if rear>.02:
   a=np.arctan2(e[0],-e[2])
   c[:,:,0]+=(rear*.012*np.sin(3*a+1.2)*np.sin(np.pi*t))[:,None]
   c[:,:,1]+=(rear*(.014+.012*np.sin(7*a+.8))*sm(.62,1,t))[:,None]
   c[:,:,2]+=(rear*.009*sm(.65,1,t))[:,None]
  mid=c.mean(1,keepdims=True)
  # Softer narrowing along the last third, not abruptly at the final row.
  c[:]=mid+(c-mid)*(1-.28*sm(.58,1,t)[:,None,None])
 x,y,z=p.T.copy();crown=sm(.17,.27,y);side=sm(.14,.26,np.abs(x))
 # Reduce the two bulbous temples while preserving the existing root fit.
 p[:,0]*=1-.037*side*sm(.025,.15,y)
 p[:,1]-=.012*crown*(.6+.4*sm(.055,.20,np.abs(x)))
 p[:,2]+=.009*sm(.07,.23,-z)*sm(.08,.23,y)
 ia=d['accessors'][pr['indices']];iv=d['bufferViews'][ia['bufferView']]
 idx=np.frombuffer(raw,dtype={5123:'<u2',5125:'<u4'}[ia['componentType']],count=ia['count'],offset=iv.get('byteOffset',0)+ia.get('byteOffset',0)).reshape(-1,3)
 cross=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]])
 cross*=np.where((cross*old[idx].mean(1)).sum(1)<0,-1,1)[:,None]
 accum=np.zeros_like(norm)
 for k in range(3):np.add.at(accum,idx[:,k],cross)
 mag=np.linalg.norm(accum,axis=1);good=mag>1e-10;norm[good]=accum[good]/mag[good,None]
 ac=d['accessors'][pr['attributes']['POSITION']];ac['min']=p.min(0).tolist();ac['max']=p.max(0).tolist()
 assert np.isfinite(p).all() and np.isfinite(norm).all()
 # Apply a narrow strand-pattern fade to the scalp edge only; leave card atlas intact.
 tex=d['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
 img=d['images'][d['textures'][tex]['source']];view=d['bufferViews'][img['bufferView']]
 start=view.get('byteOffset',0);end=start+view['byteLength']
 im=Image.open(io.BytesIO(raw[start:end])).convert('RGBA');a=np.array(im);h,w=a.shape[:2];bw=w//4
 yy,xx=np.mgrid[0:h,0:bw];depth=yy/h
 # glTF UV top is the scalp edge. Keep fade shallow (2.6% of tile).
 edge=.012+.005*np.sin(xx*.47)+.004*np.sin(xx*1.7)+.004*np.sin(xx*.061)
 fade=sm(edge,edge+.012,depth)
 a[:,:bw,3]=np.minimum(a[:,:bw,3],np.uint8(np.clip(fade*255,0,255)))
 f=io.BytesIO();Image.fromarray(a).quantize(colors=192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(f,format='PNG',optimize=True)
 png=f.getvalue();pad=b'\0'*((-len(png))%4);delta=len(png)+len(pad)-((end-start+3)//4*4)
 aligned_end=start+((end-start+3)//4*4)
 raw=raw[:start]+png+pad+raw[aligned_end:]
 for bv in d['bufferViews']:
  if bv is not view and bv.get('byteOffset',0)>=aligned_end:bv['byteOffset']+=delta
 view['byteLength']=len(png);d['buffers'][0]['byteLength']=len(raw)
 d['materials'][0]['alphaCutoff']=.30
 j=json.dumps(d,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
 out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 Path(dst).write_bytes(out)
 print(json.dumps({'revision':2,'triangles':len(idx),'bytes':len(out),'visual_approval':False}))
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
