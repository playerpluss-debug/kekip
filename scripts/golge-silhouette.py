"""Experimental silhouette warp of the audited rear-relief GLB."""
import json,struct,sys
from pathlib import Path
import numpy as np
def transform(src,dst):
    raw=Path(src).read_bytes(); n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]); binary=bytearray(raw[28+n:]); prim=doc['meshes'][0]['primitives'][0]
    def arr(key,k):
        a=doc['accessors'][prim['attributes'][key]];v=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and v.get('byteStride',4*k)==4*k
        return np.frombuffer(binary,'<f4',count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    p=arr('POSITION',3); uv=arr('TEXCOORD_0',2); norm=arr('NORMAL',3); orig=p.copy(); old=norm.copy()
    assert len(p)==3961+323*39 and np.all(uv[:3961,0]<.25) and np.all(uv[3961:,0]>.25)
    assert doc['nodes'][0]['extras']['kekipHairFit']=='golge-ortak-core-v1'
    def smooth(a,b,x):
        t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
    t=np.linspace(0,1,13,dtype=np.float32); cards=p[3961:].reshape(323,13,3,3); original=cards.copy(); centers=original.mean(2)
    for i,c in enumerate(cards):
        root,end=centers[i,0],centers[i,-1]; side=1 if end[0]>=0 else -1
        front=float(smooth(.10,.24,end[2])); inner=float(1-smooth(.10,.22,abs(end[0])))
        if front>.05:
            phase=(i%5-2)/2
            delta_x=front*(side*(.018*np.sin(np.pi*t)-.035*inner*t**2)+.010*t**1.4)
            delta_y=front*(-(.018+.016*inner)*t**2+.010*phase*t**2+.014*np.sin(np.pi*t))
            delta_z=front*(.014*np.sin(np.pi*t)+.006*phase*t**2)
            delta_x+=front*inner*(.014 if side<0 else -.006)*np.sin(np.pi*t*.5)**2
            delta_y=np.maximum(delta_y,-.060-centers[i,:,1])
            c[:,:,0]+=delta_x[:,None];c[:,:,1]+=delta_y[:,None];c[:,:,2]+=delta_z[:,None]
        if end[2]<-.06:
            a=np.arctan2(end[0],-end[2]);rear=float(smooth(.06,.18,-end[2]));wave=np.sin(a*7+.5)
            c[:,:,0]+=rear*(.011*np.sin(a*3)*np.sin(np.pi*t)+.009*wave*t**2)[:,None]
            c[:,:,1]+=rear*((.014*wave-.012)*t**2)[:,None]
            c[:,:,2]-=rear*(.007+.006*np.cos(a*5))*np.sin(np.pi*t)[:,None]
    x,y,z=p[:,0].copy(),p[:,1].copy(),p[:,2].copy(); rear=smooth(.02,.18,-z); side=smooth(.16,.25,np.abs(x)); crown=smooth(.14,.24,y)
    p[:,0]*=1-.035*side*(1-crown)
    p[:,1]+=crown*(.013*np.exp(-((x+.11)/.12)**2)-.004*rear)
    p[:,2]-=.005*rear*(1-crown)
    ia=doc['accessors'][prim['indices']]; iv=doc['bufferViews'][ia['bufferView']];idx=np.frombuffer(binary,dtype={5123:'<u2',5125:'<u4'}[ia['componentType']],count=ia['count'],offset=iv.get('byteOffset',0)+ia.get('byteOffset',0)).reshape(-1,3)
    cross=np.cross(p[idx[:,1]]-p[idx[:,0]],p[idx[:,2]]-p[idx[:,0]])
    cross*=np.where((cross*old[idx].mean(1)).sum(1)<0,-1,1)[:,None]
    accum=np.zeros_like(norm)
    for k in range(3):np.add.at(accum,idx[:,k],cross)
    length=np.linalg.norm(accum,axis=1,keepdims=True);good=length[:,0]>1e-10;norm[good]=accum[good]/length[good]
    assert np.isfinite(p).all() and np.isfinite(norm).all()
    ac=doc['accessors'][prim['attributes']['POSITION']];ac['min']=p.min(0).tolist();ac['max']=p.max(0).tolist()
    for d in np.ptp(p,axis=0):assert .075<d<1.2
    header=json.dumps(doc,separators=(',',':')).encode();header+=b' '*((-len(header))%4)
    result=struct.pack('<4sII',b'glTF',2,28+len(header)+len(binary))+struct.pack('<I4s',len(header),b'JSON')+header+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    Path(dst).write_bytes(result)
    print(json.dumps({'triangles':len(idx),'bytes':len(result),'cards':323,'max_displacement':float(np.linalg.norm(p-orig,axis=1).max()),'finite':True,'visual_approval':False}))
if __name__=='__main__':transform(sys.argv[1],sys.argv[2])
