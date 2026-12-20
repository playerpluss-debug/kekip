import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/first-light/three-170.mjs';
import {furnish,roomAnchors} from '../public/party-lab/atelier-room.mjs';
import {liveCard} from '../public/party-lab/nocturne-cards.mjs';
import {COLLECTION_PREVIEWS} from '../public/party-lab/avatar-collection-preview.mjs';
import {tailor,season,mantles} from '../public/party-lab/atelier-cuts.mjs';

test('district models have distinct geometry and stay grounded in all four orientations',()=>{
 const shapes=new Set();
 const mat=color=>new T.MeshStandardMaterial({color});
 function mesh(g,geo,x,y,z,color){
   const o=new T.Mesh(geo,mat(color));g.add(o);o.position.set(x,y,z);return o;
 }
 function premium(id,name,category,build){
   if(!liveCard({id}))return;
   const g=new T.Group();build(g);
   const signature=[];
   g.traverse(o=>{
     if(o.isMesh)signature.push([o.geometry.parameters,o.position.toArray(),o.scale.toArray(),o.quaternion.toArray()]);
   });
   assert.ok(signature.length>=3,id);
   shapes.add(JSON.stringify(signature));
   if(id.endsWith('-light'))assert.ok(g.children.some(o=>o.isPointLight));
   if(/-(sofa|chair|bench|stool|bed)$/.test(id))assert.ok(roomAnchors[id]);
   for(let i=0;i<4;i++){
     g.rotation.y=i*Math.PI/2;
     const b=new T.Box3().setFromObject(g,true);
     assert.ok(Math.abs(b.min.y)<.026&&b.max.y<2.7,id+' '+b.min.y);
     assert.ok(b.min.x>-2&&b.max.x<2&&b.min.z>-2&&b.max.z<2,id);
   }
 }
 furnish({T,mat,premium,
  box:(g,w,h,d,x,y,z,c)=>mesh(g,new T.BoxGeometry(w,h,d),x,y,z,c),
  cylinder:(g,t,b,h,x,y,z,c)=>mesh(g,new T.CylinderGeometry(t,b,h,20),x,y,z,c),
  sphere:(g,r,x,y,z,c,sx,sy,sz)=>{const o=mesh(g,new T.SphereGeometry(r,16,12),x,y,z,c);o.scale.set(sx,sy,sz);return o}
 });
 assert.equal(shapes.size,171);
});

test('all new outfit and alternate jacket regions resolve independently',()=>{
 const sets=COLLECTION_PREVIEWS.filter(liveCard);
 assert.equal(sets.length,30);
 assert.equal(Object.keys(mantles).length,25);
 for(const id of [...sets.map(s=>s.collection),...Object.keys(mantles)]){
   const ch=(season[id]||mantles[id]).character;
   for(const slot of mantles[id]?['top']:['top','bottom','shoes']){
     const cuts={};
     tailor(cuts,{[slot]:id},ch);
     assert.ok(cuts[slot]);
     for(const cut of Object.values(cuts)){
       assert.ok(!/undefined|NaN/.test(cut.pattern));
       for(let t=0;t<1.2;t+=.01)assert.ok(Number.isFinite(cut.ease(.05,t,.04)));
     }
   }
 }
});
