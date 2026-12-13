import {measureHead} from './avatar-head-measurements.mjs?v=2';
// Authored normalized hat patterns. No hair vertices are used to sculpt the silhouette.
// X/Z radii are fractions of the measured scalp half-width/depth; Y uses eye-to-crown rise.
export const HAT_PATTERNS=Object.freeze({
 neon:Object.freeze({base:.36,top:1.20,width:1.05,depth:1.04,profile:[[0,1],[.12,1.03],[.35,.99],[.60,.85],[.80,.61],[.94,.28],[1,0]],cloth:0x27273d,band:0x36354c,accent:0x27e3d6}),
 guardian:Object.freeze({base:.29,top:1.43,width:1.06,depth:1.04,profile:[[0,1],[.16,1.02],[.40,1.01],[.65,.93],[.83,.74],[.95,.40],[1,0]],cloth:0x343540,band:0x454754,accent:0x8992a4}),
 street:Object.freeze({base:.38,top:.51,width:1.01,depth:1.01,profile:[[0,1],[1,1]],cloth:0x565e4b,band:0x69725e,accent:0xd9b887}),
 moonlight:Object.freeze({base:.68,top:1.05,width:.95,depth:.97,profile:[[0,1],[1,1]],cloth:0xcbd6ec,band:0xcbd6ec,accent:0xbba3eb})
});
export function patternRadius(pattern,t){
 const rows=pattern.profile;t=Math.max(0,Math.min(1,t));
 for(let i=1;i<rows.length;i++)if(t<=rows[i][0]){
  const [a,r]=rows[i-1],[b,s]=rows[i];return r+(s-r)*(t-a)/(b-a);
 }
 return rows.at(-1)[1];
}
export function mountDesignedHeadwear(T,model,ch,id){
 const pattern=HAT_PATTERNS[id];
 if(!pattern||((id==='moonlight'||id==='neon')?ch!=='gece':ch!=='golge'))throw Error('Invalid headwear');
 const m=measureHead(T,model,ch),root=new T.Group();root.name=id+'-designed-hat';root.matrixAutoUpdate=false;root.matrix.copy(m.matrix);
 // Fixed authored geometry and bounded, style-specific allowance, independent of hair geometry.
 const hair=!!model.getObjectByName(ch+'_PreFitted_Hair'),allowance=hair?(id==='moonlight'?1.13:id==='street'?1.035:1.08):1;
 const x=m.center.x,z=m.center.z,rise=m.rise,rx=m.size.x*.5*pattern.width*allowance,rz=m.size.z*.5*pattern.depth*allowance;
 const base=m.middle.y+rise*(pattern.base+(hair&&id==='moonlight'?.07:0)),height=rise*(pattern.top-pattern.base);
 const resources=[],own=o=>(resources.push(o),o);
 const cloth=own(new T.MeshStandardMaterial({color:pattern.cloth,roughness:id==='moonlight'?.31:.95,metalness:id==='moonlight'?.76:0,side:T.DoubleSide}));
 const band=own(new T.MeshStandardMaterial({color:pattern.band,roughness:.92,side:T.DoubleSide}));
 const accent=own(new T.MeshStandardMaterial({color:pattern.accent,roughness:id==='moonlight'?.22:.65,metalness:id==='moonlight'?.35:.04,side:T.DoubleSide}));
 const add=(g,mat)=>{const mesh=new T.Mesh(own(g),mat);root.add(mesh);return mesh;};
 const pt=(a,t,extra=0)=>{const r=patternRadius(pattern,t)+extra;return new T.Vector3(x+rx*r*Math.cos(a),base+height*t,z+rz*r*Math.sin(a));};
 function tube(points,r,mat,closed=false){return add(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(16,points.length*2),r,6,closed),mat);}
 function surface(rows,segments,point,mat,skip=()=>false){
  const p=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let k=0;k<=segments;k++){
   const v=point(k/segments,j/rows);p.push(v.x,v.y,v.z);uv.push(k/segments,j/rows);
   if(j<rows&&k<segments&&!skip((k+.5)/segments,(j+.5)/rows)){
    const a=j*(segments+1)+k,b=a+segments+1;indices.push(a,b,a+1,a+1,b,b+1);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return add(g,mat);
 }
 function fabric(){
  const n=32,data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=Math.PI*2*i/n,b=Math.PI*2*j/n;
   const value=Math.round(128+30*(id==='guardian'?Math.cos(a*4+.5*Math.sin(b*4)):Math.sin(a*4)*Math.sin(b*4)));
   data.set([value,value,value,255],(j*n+i)*4);
  }
  const tex=own(new T.DataTexture(data,n,n,T.RGBAFormat));tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(8,5);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  for(const mat of [cloth,band]){mat.bumpMap=tex;mat.bumpScale=rise*.004;}
 }
 try{
  if(id==='moonlight'){
   // Fixed open-back tiara, five symmetrical peaks, no inflated full-head ring.
   const start=.32,end=Math.PI-.32,arc=a=>new T.Vector3(x+rx*Math.cos(a),base+rise*.04*Math.sin(a),z+rz*Math.sin(a));
   tube(Array.from({length:33},(_,i)=>arc(start+(end-start)*i/32)),rise*.027,cloth);
   tube(Array.from({length:33},(_,i)=>arc(start+(end-start)*i/32).add(new T.Vector3(0,rise*.042,0))),rise*.018,cloth);
   for(let i=0;i<5;i++){
    const a=start+(end-start)*(i+.5)/5,w=(end-start)*.09,h=rise*(.14+.075*(2-Math.abs(i-2))),peak=arc(a).add(new T.Vector3(0,h,0));
    tube([arc(a-w),arc(a-w*.50).add(new T.Vector3(0,h*.58,0)),peak,arc(a+w*.50).add(new T.Vector3(0,h*.58,0)),arc(a+w)],rise*.019,cloth);
    const gem=add(new T.OctahedronGeometry(rise*(i===2?.085:.060)),accent);gem.position.copy(peak);gem.scale.set(.72,1.2,.60);
   }
  }else{
   fabric();
   const opening=id==='neon'&&hair;
   surface(id==='street'?5:24,64,(u,t)=>pt(u*Math.PI*2,t),cloth,(u,t)=>opening&&t<.38&&Math.abs(u-.75)<.075);
   if(id==='guardian'){
    // Separate turned knit cuff, regular small ribs, not a hair-conforming shell.
    surface(6,96,(u,t)=>{const a=u*Math.PI*2,r=1.025+.012*Math.cos(a*32)+.018*Math.sin(Math.PI*t);return new T.Vector3(x+rx*r*Math.cos(a),base+height*.23*t,z+rz*r*Math.sin(a));},band);
    const patch=add(new T.BoxGeometry(rx*.31,rise*.105,rise*.018),accent);patch.position.set(x,base+height*.12,z+rz*1.05);
   }else{
    const start=opening?-.35*Math.PI:0,span=opening?1.70*Math.PI:2*Math.PI;
    tube(Array.from({length:48},(_,i)=>pt(start+span*i/(opening?47:48),.025,.014)),rise*.012,band,!opening);
    // One curved peak, with separately stitched edge. The visor has a shorter peak than the cap.
    const a0=id==='street'?.56:.41,a1=Math.PI-a0,extension=rz*(id==='street'?.32:.57);
    const peak=(u,t)=>{const a=a0+(a1-a0)*u,q=pt(a,.03,.008),e=extension*Math.sin(Math.PI*u)*t;q.x+=Math.cos(a)*e*.26;q.z+=e;q.y-=rise*(.10*t*t+.12*t*Math.pow(Math.abs(Math.cos(Math.PI*u)),1.6));return q;};
    surface(8,32,peak,cloth);tube(Array.from({length:33},(_,i)=>peak(i/32,1)),rise*.009,band);
    if(id==='neon'){
     for(const a of [.40,Math.PI-.40])tube(Array.from({length:18},(_,i)=>pt(a,i/18,.008)),rise*.006,band);
     if(opening)for(const a of [Math.PI*1.5-.15*Math.PI,Math.PI*1.5+.15*Math.PI])tube(Array.from({length:12},(_,i)=>pt(a,.38*i/11,.009)),rise*.010,band);
    }
    const logo=add(new T.BoxGeometry(rx*.22,rise*.065,rise*.015),accent);logo.position.copy(pt(Math.PI/2,id==='street'?.5:.28,.020));
   }
  }
  m.head.add(root);
 }catch(e){root.removeFromParent();for(const o of resources.reverse())o.dispose();throw e;}
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const o of resources.reverse())o.dispose();}};
}
