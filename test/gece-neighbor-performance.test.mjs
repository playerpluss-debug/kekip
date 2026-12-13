import test from 'node:test';
import assert from 'node:assert/strict';
import {createVertexNeighborSearch,smoothSeamNormals,withActorLoadTiming,boundedRadiusDistance,createWeightedNormalField,createWeightedLidField} from '../public/party-lab/gece-city-v79.mjs';
test('nearest lash pigment matches original strict-radius ascending scan',()=>{
 const rows=Array.from({length:450},(_,i)=>[(i*17%79)/31,(i*29%83)/31,(i*41%89)/31]);rows[10]=rows[11]=[1,1,1];
 const p={getX:i=>rows[i][0],getY:i=>rows[i][1],getZ:i=>rows[i][2]};
 const ids=rows.map((_,i)=>i).filter(i=>i%3!==0);
 const search=createVertexNeighborSearch(p,ids);
 for(const q of [...rows,[1,1,1]])for(const reach of [.01,.2,2]){
  let best=reach*reach,near=-1;for(const j of ids){const d=(q[0]-p.getX(j))**2+(q[1]-p.getY(j))**2+(q[2]-p.getZ(j))**2;if(d<best){best=d;near=j;}}
  const got=search(...q,1)[0];assert.equal(got&&got.d<reach*reach?got.j:-1,near);
 }
});

test('seam normal caching keeps original output including angular boundaries',()=>{
 class V {
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  fromArray(a,i){this.x=a[i];this.y=a[i+1];this.z=a[i+2];return this;}
  normalize(){const k=1/(Math.sqrt(this.dot(this))||1);this.x*=k;this.y*=k;this.z*=k;return this;}
  dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}
  clone(){return new V(this.x,this.y,this.z);}
  add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
 }
 const THREE={Vector3:V},source=Float32Array.from({length:300},(_,i)=>Math.sin(i*.73));
 const groups=new Map([[0,Array.from({length:70},(_,i)=>i)],[1,[70,71,72]],[2,[73]]]);
 for(const threshold of [.5,.6]){
  const expected=source.slice(),actual=source.slice();
  for(const ids of groups.values()){if(ids.length<2)continue;for(const i of ids){const v=new V().fromArray(source,i*3).normalize(),sum=v.clone();for(const j of ids){if(j===i)continue;const q=new V().fromArray(source,j*3).normalize();if(v.dot(q)>threshold)sum.add(q);}sum.normalize();expected.set([sum.x,sum.y,sum.z],i*3);}}
  smoothSeamNormals(THREE,source,groups,{setXYZ:(i,x,y,z)=>actual.set([x,y,z],i*3)},threshold);
  assert.deepEqual(actual,expected);
 }
});

test('startup timing never mutates the frozen native actor facade',()=>{
 let disposed=false;const model={};const actor=Object.freeze({model,get ready(){return !disposed;},dispose(){disposed=true;}});
 const timed=withActorLoadTiming(actor,{fetchMs:1,geometryMs:2});
 assert.equal(timed.model,model);assert.equal(timed.ready,true);assert.deepEqual(timed.loadTiming,{fetchMs:1,geometryMs:2});
 assert.equal(Object.hasOwn(actor,'loadTiming'),false);assert.ok(Object.isFrozen(timed)&&Object.isFrozen(timed.loadTiming));
 timed.dispose();assert.equal(timed.ready,false);
});

test('radius rejection preserves original sample inclusion and exact accepted weights',()=>{
 for(const radius of [.0001,.035,1,3.2])for(let i=0;i<15000;i++){
  const dx=Math.sin(i*.79)*radius*2,dy=Math.cos(i*.31)*radius*2,dz=Math.sin(i*.13)*radius*2;
  const original=Math.hypot(dx,dy,dz)/radius,fast=boundedRadiusDistance(dx,dy,dz,radius);
  assert.equal(fast<1,original<1);if(original<1)assert.equal(fast,original);
 }
 for(const d of [1-Number.EPSILON,1,1+Number.EPSILON])assert.equal(boundedRadiusDistance(d,0,0,1),Math.hypot(d,0,0));
});

test('packed normal field matches original cell order and sums exactly',()=>{
 const rows=Array.from({length:1200},(_,i)=>[Math.sin(i*.73),Math.cos(i*.14),Math.sin(i*.31)]);
 rows[12]=rows[13]=rows[14]=[0,0,0];rows[15]=[.25,0,0];
 const norms=rows.map((_,i)=>[Math.cos(i*.63),Math.sin(i*.78),Math.cos(i*.19)]);
 const attr=a=>({count:a.length,getX:i=>a[i][0],getY:i=>a[i][1],getZ:i=>a[i][2]});
 const p=attr(rows),n=attr(norms),w={getX:i=>i%7===0?.4:.9};
 for(const radius of [.25,.65,1.1]){
  const cells=new Map(),key=(x,y,z)=>x+':'+y+':'+z,cell=q=>q.map(v=>Math.floor(v/radius));
  for(let i=0;i<rows.length;i++){if(w.getX(i)<.65)continue;const k=key(...cell(rows[i]));if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i);}
  const sample=createWeightedNormalField(p,n,w,radius);
  for(const q of [...rows.slice(0,300),[0,0,0],[1e-16,0,0],[10,10,10]]){
   let sx=0,sy=0,sz=0,total=0;const [x,y,z]=cell(q);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const j of cells.get(key(x+a,y+b,z+c))||[]){
    const dx=q[0]-p.getX(j),dy=q[1]-p.getY(j),dz=q[2]-p.getZ(j),d=Math.sqrt(dx*dx+dy*dy+dz*dz)/radius;if(d>=1)continue;
    const k=(1-d)**2;sx+=n.getX(j)*k;sy+=n.getY(j)*k;sz+=n.getZ(j)*k;total+=k;
   }
   assert.deepEqual(sample(...q),[sx,sy,sz,total]);assert.deepEqual(sample(...q),[sx,sy,sz,total]);
  }
 }
});

test('packed lid samples preserve exact color sums, radius and nearest tie order',()=>{
 const rows=Array.from({length:700},(_,i)=>[Math.sin(i*.73),Math.cos(i*.14),Math.sin(i*.31)]);
 rows[1]=rows[2]=[0,0,0];rows[3]=[.25,0,0];
 const colors=rows.map((_,i)=>[.5+.2*Math.cos(i*.63),.25+.2*Math.sin(i*.78),.2+.1*Math.cos(i*.19)]);
 const attr=a=>({count:a.length,getX:i=>a[i][0],getY:i=>a[i][1],getZ:i=>a[i][2]});
 const p=attr(rows),c=attr(colors),w={getX:i=>i%7===0?.4:.9};
 for(const radius of [.25,.65,1.1]){
  const bins=new Map(),cell=q=>q.map(v=>Math.floor(v/radius)),key=(x,y,z)=>[x,y,z].join(':');
  for(let i=0;i<rows.length;i++){if(w.getX(i)<.7||c.getX(i)<.38||c.getX(i)-c.getY(i)<.025)continue;const k=key(...cell(rows[i]));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);}
  const sample=createWeightedLidField(p,c,w,radius);
  for(const q of [...rows.slice(0,200),[0,0,0],[10,10,10]]){
   let r=0,g=0,b=0,total=0,best=Infinity,near=-1;const [x,y,z]=cell(q);
   for(let a=-1;a<=1;a++)for(let b0=-1;b0<=1;b0++)for(let c0=-1;c0<=1;c0++)for(const j of bins.get(key(x+a,y+b0,z+c0))||[]){
    const dx=q[0]-p.getX(j),dy=q[1]-p.getY(j),dz=q[2]-p.getZ(j),d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>=radius)continue;
    if(d<best){best=d;near=j;}const k=(1-d/radius)**2;r+=c.getX(j)*k;g+=c.getY(j)*k;b+=c.getZ(j)*k;total+=k;
   }
   assert.deepEqual(sample(...q),[r,g,b,total,best,near]);assert.deepEqual(sample(...q),[r,g,b,total,best,near]);
  }
 }
});
