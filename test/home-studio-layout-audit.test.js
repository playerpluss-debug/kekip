'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const homes=require('../personal-homes');
const html=fs.readFileSync(path.join(__dirname,'../public/party-lab/home-studio.html'),'utf8');
const starter=html.slice(html.indexOf('const items=[]'),html.indexOf('// Collection entries'));
const mock=`
const wood=1,darkWood=2,cream=3,lavender=4,plum=5,gold=6,textile={};
class Group{constructor(){this.children=[];this.position={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}};this.rotation={y:0};this.visible=true}add(g){this.children.push(g)}}
class PointLight{constructor(){this.position={set(){}}}}
const T={Group,PointLight},room=new Group();
function primitive(g,w,h,d,x,y,z){const p={w,h,d,x,y,z,rotation:{x:0,y:0,z:0}};g.add(p);return p}
function box(g,w,h,d,x,y,z){return primitive(g,w,h,d,x,y,z)}
function sphere(g,r,x,y,z,c,sx=1,sy=1,sz=1){return primitive(g,r*2*sx,r*2*sy,r*2*sz,x,y,z)}
function cylinder(g,rt,rb,h,x,y,z){return primitive(g,Math.max(rt,rb)*2,h,Math.max(rt,rb)*2,x,y,z)}
function tube(g,points,r){const ext=[0,1,2].map(i=>[Math.min(...points.map(v=>v[i]))-r,Math.max(...points.map(v=>v[i]))+r]);return primitive(g,...ext.map(v=>v[1]-v[0]),...ext.map(v=>(v[0]+v[1])/2))}
function surface(m){return m}
function bounds(g){const s=Math.sin(g.rotation.y),c=Math.cos(g.rotation.y),all=[];for(const o of g.children){if(!o.w)continue;for(const x of [-o.w/2,o.w/2])for(const y of [-o.h/2,o.h/2])for(const z of [-o.d/2,o.d/2]){const cs=Math.cos(o.rotation.z),sn=Math.sin(o.rotation.z),px=o.x+x*cs-y*sn,pz=o.z+z;all.push([g.position.x+px*c+pz*s,g.position.z-px*s+pz*c])}}return {minX:Math.min(...all.map(a=>a[0])),maxX:Math.max(...all.map(a=>a[0])),minZ:Math.min(...all.map(a=>a[1])),maxZ:Math.max(...all.map(a=>a[1]))}}
`;
const a=html.indexOf('function overlaps('),b=html.indexOf('function bounds(',a);
const {items,allowed,bounds}=new Function(mock+starter+html.slice(a,b)+';return {items,allowed,bounds}')();
test('server starter coordinates match model placement',()=>{assert.deepEqual(items.map(g=>({id:g.name,x:g.position.x,z:g.position.z,turn:Math.round(g.rotation.y/(Math.PI/2)),stored:false})),homes.STARTER)});
test('starter primitive footprints avoid blocked entrance and other solid furniture',()=>{for(const g of items.filter(x=>x.name!=='shelf'))assert.ok(allowed(bounds(g),g.name==='rug'?[]:items.filter(o=>o!==g&&!['rug','shelf'].includes(o.name)).map(bounds)),g.name)});
test('navigation caches furniture footprints and uses alternatives for obstructed seat approaches',()=>{assert.match(html,/cachedObstacles\|\|\(cachedObstacles=/);assert.match(html,/function refresh\(\)\{\s*cachedObstacles=null/);assert.match(html,/const candidates=a\?\[a\.approach,.*\.\.\.fallback\]/)});
