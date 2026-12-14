// Visual reflection of authoritative ownership, not gameplay.
import {meshOccluder} from './arena-world-occlusion.mjs?v=1';
export const ownerColors=Object.freeze(['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee']);
export function createPropertyView(T,{scene,nodes,architecture,settlements}){
 const byId=new Map(nodes.filter(n=>n.plot).map(n=>[n.id,n])),entries=new Map(),animations=new Map(),root=new T.Group();root.name='Owned city overlays';scene.add(root);
 const flag=new T.BoxGeometry(.62,.40,.055),pole=new T.CylinderGeometry(.038,.038,1.15,8),bar=new T.BoxGeometry(1,1,1);
 const gold=new T.MeshStandardMaterial({color:'#e4c18b'}),mats=ownerColors.map(color=>new T.MeshStandardMaterial({color,roughness:.65,emissive:color,emissiveIntensity:.14}));
 function remove(id){animations.delete(id);const e=entries.get(id);if(!e)return;e.occluder?.dispose();root.remove(e.root);settlements.setHidden(id,false);entries.delete(id);}
 function apply(lots){const wanted=new Set();for(const p of lots||[]){const n=byId.get(p.id);if(!n||!Number.isInteger(p.ownerSlot)||!mats[p.ownerSlot]||!Number.isInteger(p.level)||p.level<0||p.level>3)continue;
 wanted.add(p.id);const old=entries.get(p.id);if(old?.owner===p.ownerSlot&&old.level===p.level)continue;const upgraded=!!old&&p.level>old.level;remove(p.id);
 const group=new T.Group(),plot=n.plot;group.position.set(plot.x,plot.y+.25,plot.z);group.rotation.y=n.yaw+Math.PI/2;root.add(group);
 const color=mats[p.ownerSlot],add=(g,m,x,y,z,sx=1,sy=1,sz=1)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);group.add(mesh);};
 for(const x of [-1.43,1.43])add(bar,color,x,.03,0,.12,.10,3.54);add(bar,color,0,.03,-1.77,2.85,.10,.12);
 add(pole,gold,1.23,.575,1.34);add(flag,color,.94,1.0,1.34);
 let occluder=null;if(p.level>0){settlements.setHidden(p.id,true);const building=architecture.property(p.level,n.group);group.add(building);occluder=meshOccluder(T,building);if(upgraded){building.scale.setScalar(.25);animations.set(p.id,{building,start:null});}}
 entries.set(p.id,{root:group,owner:p.ownerSlot,level:p.level,occluder});}
 for(const id of [...entries.keys()])if(!wanted.has(id))remove(id);}
 return {apply,occluders:()=>[...entries.values()].map(e=>e.occluder).filter(Boolean),update(t){for(const [id,a] of animations){a.start??=t;const u=Math.min(1,Math.max(0,(t-a.start)/750));const ease=1-Math.pow(1-u,3);const pop=.25+.75*ease+.10*Math.sin(u*Math.PI)*Math.sin(u*Math.PI);a.building.scale.setScalar(u===1?1:pop);if(u===1)animations.delete(id);}},stats:()=>[...entries].map(([id,e])=>({id,ownerSlot:e.owner,level:e.level,animating:animations.has(id)})),dispose(){for(const id of [...entries.keys()])remove(id);root.removeFromParent();[flag,pole,bar].forEach(g=>g.dispose());gold.dispose();mats.forEach(m=>m.dispose());}};
}
