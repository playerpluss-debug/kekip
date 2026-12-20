// Eight reusable props per hall, following the same interpolated pose as the pawn.
export function arenaProps(T,parent,ice){
 const glass=new T.MeshStandardMaterial({color:0x7ccfff,roughness:.21,metalness:.2,emissive:0x16486c,flatShading:true});
 const brass=new T.MeshStandardMaterial({color:0xffc668,metalness:.56,roughness:.28});
 const plum=new T.MeshStandardMaterial({color:0x643a8f,roughness:.46});
 const sphere=new T.IcosahedronGeometry(.57,1),shaft=new T.CylinderGeometry(.05,.05,1,8),head=new T.CylinderGeometry(.29,.29,.85,8);
 const props=Array.from({length:8},()=>{
  const pivot=new T.Group(),tool=new T.Group();pivot.add(tool);parent.add(pivot);pivot.visible=false;
  if(ice){
   tool.add(new T.Mesh(sphere,glass));
   for(const side of [-1,1]){
    const shard=new T.Mesh(sphere,glass);shard.scale.set(.19,.46,.18);
    shard.position.set(side*.31,.42,0);shard.rotation.z=-side*.42;tool.add(shard);
   }
  }else{
   const handle=new T.Mesh(shaft,brass);handle.position.y=.34;tool.add(handle);
   for(const i of [-1,0,1]){
    const barrel=new T.Mesh(head,i?brass:plum);barrel.rotation.z=Math.PI/2;
    barrel.position.set(i*.4,.8,0);if(i)barrel.scale.set(1.1,.13,1.1);tool.add(barrel);
   }
  }
  return {pivot,tool};
 });
 return {
  pose(p,x,y,z,swing,heading=p.heading){
   const {pivot,tool}=props[p.slot];pivot.visible=p.status==='active';
   pivot.position.set(x,y+1,z);pivot.rotation.y=heading;
   if(ice){tool.position.set(0,-.14+.14*swing,.73+.54*swing);tool.rotation.x=z*.7+x*.4}
   else{tool.position.set(.46,.06,.34);tool.rotation.x=2.55*swing-.62*p.jumpProgress}
  },
  clear(){for(const {pivot} of props)pivot.visible=false},
  dispose(){for(const {pivot} of props)pivot.removeFromParent();for(const asset of [glass,brass,plum,sphere,shaft,head])asset.dispose()}
 };
}
