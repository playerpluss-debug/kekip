import {garmentSurfaceProjector} from './avatar-premium-trim.mjs?v=5';
import {resolvePremiumGarment} from './avatar-premium-garment-resolver.mjs?v=1';
// Sculpted fabric panels, expressed as normalized front garment ellipses.
// [slot, centerX, centerY, radiusX, radiusY, angle, height, color]
export const PANEL_LAYOUTS=Object.freeze({
 moonlight:[
 ['top',-.22,.50,.15,.29,-.14,.025,0x77528f],['top',.22,.50,.15,.29,.14,.025,0x77528f],
 ['top',0,.19,.32,.055,0,.020,0x49335c],['top',0,.19,.055,.045,0,.028,0xcbd6ec]],
 neon:[
 ['top',-.48,.71,.17,.14,-.28,.027,0x423466],['top',.48,.71,.17,.14,.28,.027,0x423466],
 ['top',-.14,.51,.12,.24,-.10,.024,0x343a55],['top',.14,.51,.12,.24,.10,.024,0x343a55],
 ['top',-.18,.76,.10,.075,-.36,.035,0x25223e],['top',.18,.76,.10,.075,.36,.035,0x25223e],
 ['top',-.20,.29,.15,.10,-.15,.023,0x171c31],['top',.20,.29,.15,.10,.15,.023,0x171c31],
 ['bottom',-.56,.59,.10,.20,0,.018,0x423466],['bottom',.56,.59,.10,.20,0,.018,0x423466]],
 guardian:[
 ['top',-.43,.70,.17,.13,-.35,.035,0x484356],['top',.43,.70,.17,.13,.35,.035,0x484356],
 ['top',-.19,.52,.17,.19,-.20,.037,0x363b49],['top',.19,.52,.17,.19,.20,.037,0x363b49],
 ['top',0,.22,.32,.065,0,.028,0x34313f],['bottom',-.56,.48,.16,.19,0,.025,0x484356],['bottom',.56,.48,.16,.19,0,.025,0x484356]],
 street:[
 ['top',-.24,.38,.16,.12,0,.024,0x676c59],['top',.24,.38,.16,.12,0,.024,0x676c59],
 ['top',-.24,.47,.16,.035,0,.030,0x82866e],['top',.24,.47,.16,.035,0,.030,0x82866e],
 ['bottom',-.59,.49,.17,.19,0,.027,0x676c59],['bottom',.59,.49,.17,.19,0,.027,0x676c59],
 ['bottom',-.59,.60,.17,.035,0,.034,0x82866e],['bottom',.59,.60,.17,.035,0,.034,0x82866e]]
});
const names={gece:{top:'Top_continuous_sleeves',bottom:'Pants_continuous_hips_legs'},golge:{top:'Base_tee',bottom:'Base_shorts'}};
export function panelSamples(layout,steps=16,rings=5){
 const [,cx,cy,rx,ry,angle,height,,shape='rounded']=layout,co=Math.cos(angle),si=Math.sin(angle),samples=[];
 const power=shape==='oval'?1:.42,superellipse=v=>Math.sign(v)*Math.abs(v)**power;
 for(let j=0;j<=rings;j++){
  const r=j/rings;
  for(let k=0;k<=steps;k++){
   const a=k/steps*Math.PI*2,u=rx*r*superellipse(Math.cos(a)),v=ry*r*superellipse(Math.sin(a));
   samples.push({x:cx+co*u-si*v,y:cy+si*u+co*v,lift:height*(.14+.86*Math.min(1,(1-r)*4))});
  }
 }
 return samples;
}
function build(T,source,layouts){
 const project=garmentSurfaceProjector(source.geometry);if(!project)return null;
 source.geometry.computeBoundingBox();const b=source.geometry.boundingBox,depth=b.max.z-b.min.z;
 const positions=[],joints=[],weights=[],colors=[],indices=[],steps=24,rings=6;
 for(const layout of layouts){
  const points=panelSamples(layout,steps,rings),map=[],color=new T.Color(layout[7]);
  for(const pt of points){
   const hit=project(pt.x,pt.y,Math.max(depth*.012,pt.lift*depth));
   if(!hit){map.push(-1);continue;}
   map.push(positions.length/3);positions.push(...hit.p);joints.push(...hit.joints);weights.push(...hit.weights);colors.push(color.r,color.g,color.b);
  }
  for(let j=0;j<rings;j++)for(let k=0;k<steps;k++){
   const a=j*(steps+1)+k,c=a+steps+1;
   for(const tri of [[a,c,a+1],[a+1,c,c+1]]){const ids=tri.map(i=>map[i]);if(ids.every(i=>i>=0))indices.push(...ids);}
  }
 }
 if(!indices.length)return null;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
export function mountPremiumPanels(T,model,ch,id,slots){
 const meshes=[],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:id==='guardian'?.48:.72,metalness:id==='guardian'?.18:.02,side:T.DoubleSide});
 let disposed=false;const dispose=()=>{if(disposed)return;disposed=true;for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();}mat.dispose();};
 try{
  for(const slot of ['top','bottom']){
   if(!slots.includes(slot))continue;
   const layouts=PANEL_LAYOUTS[id].filter(x=>x[0]===slot);if(!layouts.length)continue;
   const source=resolvePremiumGarment(model,names[ch][slot]),geo=build(T,source,layouts);if(!geo)continue;
   const mesh=new T.SkinnedMesh(geo,mat);meshes.push(mesh);mesh.name=id+'-sculpted-'+slot;mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);mesh.scale.copy(source.scale);mesh.bindMode=source.bindMode;mesh.bind(source.skeleton,source.bindMatrix);mesh.frustumCulled=false;source.parent.add(mesh);
  }
 }catch(e){dispose();throw e;}
 return {dispose,count:meshes.length};
}
