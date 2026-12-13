import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
import {garmentSurfaceProjector} from './avatar-premium-trim.mjs?v=6';
// Independent faceted breastplate, abdomen segments and rear shield.
// The polygons are in the existing shirt's normalized projection space.
export const ARMOR_PLATES=Object.freeze([
 {side:1,center:[0,.55],outline:[[-.41,.73],[-.20,.79],[0,.71],[.20,.79],[.41,.73],[.32,.43],[0,.34],[-.32,.43]],height:.13,color:0x515b70},
 {side:1,center:[-.52,.70],outline:[[-.68,.72],[-.52,.81],[-.37,.74],[-.40,.60],[-.60,.59]],height:.11,color:0x42495c},
 {side:1,center:[.52,.70],outline:[[.37,.74],[.52,.81],[.68,.72],[.60,.59],[.40,.60]],height:.11,color:0x42495c},
 {side:1,center:[0,.29],outline:[[-.24,.37],[.24,.37],[.20,.25],[0,.20],[-.20,.25]],height:.060,color:0x373d50},
 {side:1,center:[0,.18],outline:[[-.21,.23],[.21,.23],[.19,.13],[-.19,.13]],height:.047,color:0x48475d},
 {side:-1,center:[0,.52],outline:[[-.28,.73],[.28,.73],[.26,.43],[0,.32],[-.26,.43]],height:.095,color:0x444d62},
 {side:-1,center:[0,.24],outline:[[-.23,.34],[.23,.34],[.20,.16],[-.20,.16]],height:.044,color:0x373d50}
]);
export function samplePlate(plate,rings=5,edgeSteps=5){
 const boundary=[];
 for(let i=0;i<plate.outline.length;i++){
  const a=plate.outline[i],b=plate.outline[(i+1)%plate.outline.length];
  for(let j=0;j<edgeSteps;j++){const t=j/edgeSteps;boundary.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }
 const points=[];
 for(let r=0;r<=rings;r++)for(const [x,y] of boundary){
  const t=r/rings;
  points.push({x:plate.center[0]+(x-plate.center[0])*t,y:plate.center[1]+(y-plate.center[1])*t,lift:plate.height*(.20+.80*(1-t*t)),rim:t>=.8});
 }
 return {points,segments:boundary.length,rings};
}
export function mountPremiumArmor(T,model){
 const source=resolvePremiumGarment(model,'Base_tee'),g=source.geometry;
 g.computeBoundingBox();const depth=g.boundingBox.max.z-g.boundingBox.min.z;
 const positions=[],joints=[],weights=[],colors=[],indices=[];
 const projects={1:garmentSurfaceProjector(g,1),'-1':garmentSurfaceProjector(g,-1)};
 for(const plate of ARMOR_PLATES){
  const project=projects[plate.side],{points,segments,rings}=samplePlate(plate),map=[],color=new T.Color(plate.color),rim=new T.Color(0x9ba6bb);
  for(const point of points){
   const hit=project(point.x,point.y,Math.max(depth*.016,point.lift*depth));
   if(!hit){map.push(-1);continue;}
   map.push(positions.length/3);positions.push(...hit.p);joints.push(...hit.joints);weights.push(...hit.weights);
   const c=color.clone().lerp(rim,point.rim?.48:0);colors.push(c.r,c.g,c.b);
  }
  for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){
   const a=j*segments+k,b=j*segments+(k+1)%segments,c=a+segments,d=b+segments;
   for(const tri of [[a,c,b],[b,c,d]]){const ids=tri.map(i=>map[i]);if(ids.every(i=>i>=0))indices.push(...ids);}
  }
 }
 if(!indices.length)throw Error('Armor surface could not be fitted');
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.40,side:T.DoubleSide});
 const mesh=new T.SkinnedMesh(geo,mat);mesh.name='guardian-independent-armor';mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);mesh.frustumCulled=false;source.parent.add(mesh);
 let disposed=false;return {dispose(){if(disposed)return;disposed=true;mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
