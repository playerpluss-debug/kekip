import json,struct,sys
from pathlib import Path
import numpy as np
def run(src,dst):
 b=Path(src).read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);raw=bytearray(b[28+n:]);pr=d['meshes'][0]['primitives'][0]
 def arr(k,size):
  a=d['accessors'][pr['attributes'][k]];v=d['bufferViews'][a['bufferView']];assert a['componentType']==5126 and v.get('byteStride',size*4)==size*4
  return np.frombuffer(raw,'<f4',count=a['count']*size,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,size)
 def sm(a,b,x):
  q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
 p=arr('POSITION',3);norm=arr('NORMAL',3);uv=arr('TEXCOORD_0',2);old=norm.copy();orig=p.copy();assert len(p)==3961+323*39
 assert np.all(uv[:3961,0]<.25) and np.all(uv[3961:,0]>.25)
 t=np.linspace(0,1,13);cards=p[3961:].reshape(323,13,3,3);c0=cards.copy().mean(2)
 for i,c in enumerate(cards):
  end=c0[i,-1];side=-1 if end[0]<.008 else 1
  front=float(sm(.08,.23,end[2]));inside=float(1-sm(.07,.17,abs(end[0])))
  if front>.03:
   shift=front*inside*side*(.048*sm(.35,1,t)+.013*np.sin(np.pi*t))
   c[:,:,0]+=shift[:,None];c[:,:,1]+=(front*inside*(.020*t**2-.009*np.sin(np.pi*t)))[:,None]
   c[:,:,2]+=(front*(.005*np.sin(np.pi*t)-.012*inside*t**2))[:,None]
  rear=float(sm(.045,.18,-end[2]));az=np.arctan2(end[0],-end[2]);phase=az*8+1.1
  if rear>.03:
   wave=(.5+.5*np.sin(phase+2*t))*np.sin(np.pi*t)
   c[:,:,0]+=(rear*(.009*np.sin(phase)*np.sin(np.pi*t)+.006*np.sin(az*3)*t**2))[:,None]
   c[:,:,2]-=(rear*(.010*wave+.003*np.sin(np.pi*t)))[:,None]
   c[:,:,1]+=(rear*(.012*np.sin(phase)*t**3-.006*t**2))[:,None]
  center=c.mean(1,keepdims=True);c[:]=center+(c-center)*(1-.16*sm(.65,1,t)[:,None,None])
 q=p[:3961];x,y,z=q.T.copy();rear=sm(.02,.20,-z);low=1-sm(-.17,.06,y);a=np.arctan2(x,-z)
 q[:,0]*=1-.025*rear*low;q[:,2]+=.006*rear*low;q[:,1]+=.004*rear*low*np.sin(8*a+.5)
 ia=d['accessors'][pr['indices']];iv=d['bufferViews'][ia['bufferView']];idx=np.frombuffer(raw,dtype={5123:'<u2',5125:'<u4'}[ia['componentType']],count=ia['count'],offset=iv.get('byteOffset',0)+ia.get('byteOffset',0)).reshape(-1,3)
 cross=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]]);cross*=np.where((cross*old[idx].mean(1)).sum(1)<0,-1,1)[:,None];acc=np.zeros_like(norm)
 for k in range(3):np.add.at(acc,idx[:,k],cross)
 mag=np.linalg.norm(acc,axis=1);good=mag>1e-10;norm[good]=acc[good]/mag[good,None]
 assert np.isfinite(p).all() and np.isfinite(norm).all();ac=d['accessors'][pr['attributes']['POSITION']];ac['min']=p.min(0).tolist();ac['max']=p.max(0).tolist()
 d['materials'][0]['alphaCutoff']=.23;d['materials'][0]['pbrMetallicRoughness']['roughnessFactor']=.62
 j=json.dumps(d,separators=(',',':')).encode();j+=b' '*((-len(j))%4);out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw;Path(dst).write_bytes(out)
 print(json.dumps({'triangles':len(idx),'bytes':len(out),'max_displacement':float(np.linalg.norm(p-orig,axis=1).max()),'visual_approval':False}))
if __name__=='__main__':run(sys.argv[1],sys.argv[2])
