import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import * as T from 'three';
import {livingLight} from '../public/party-lab/home-living-light.mjs';

const source=fs.readFileSync(new URL('../public/party-lab/city-living-rooms.js',import.meta.url),'utf8');
function canvas(){
 let balance=0;
 const calls=[];
 return new Proxy({calls,get balance(){return balance;},save(){balance++;},restore(){balance--;},
  createRadialGradient(){return {addColorStop(){}};},createLinearGradient(){return {addColorStop(){}};},
  drawImage(image,...args){calls.push(args);},stroke(){calls.push('stroke');}
 },{get:(target,k)=>target[k]??(()=>{})});
}
test('one room cache, fixed light masks, no object edits or camera-dependent rebuilds',()=>{
 const g=canvas(),reduced={matches:true},images=[];
 const W={TILE:48,objects:Object.freeze([Object.freeze({x:4,y:5,w:2,h:1})])};
 const ctx={W,g,zoom:1,P:()=>[10,20],matchMedia:()=>reduced,CityLivingWorld:{},CityArt1501:{graphicsLevel:2},
  document:{createElement(){const c=canvas();const image={getContext:()=>c};images.push(image);return image;}}};
 vm.runInNewContext(source,ctx);
 for(const id of ['cafe','butcher','grocery','shop','game-center','fish-shop']){
  W.sceneId=id+'-interior';
  g.calls.length=0;ctx.CityLivingRooms.floor(0);
  const first=g.calls.slice(1);g.calls.length=0;
  ctx.zoom=2;ctx.CityLivingRooms.floor(500);
  assert.deepEqual(g.calls.slice(1),first);
  assert.equal(g.balance,0);
 }
 assert.equal(images.length,4);
 ctx.CityArt1501.graphicsLevel=0;ctx.CityLivingRooms.floor(600);
 assert.equal(images[0].width,960);
 g.calls.length=0;ctx.CityLivingRooms.steam({id:'cafe-table-l1'},800);
 assert.equal(g.calls.length,0);
 ctx.CityArt1501.graphicsLevel=2;reduced.matches=false;
 ctx.CityLivingRooms.steam({id:'cafe-table-l1'},850);
 assert.equal(g.calls.length,2);assert.equal(g.balance,0);
});
test('home decoration respects alternative finishes, reduced motion and opt-out',()=>{
 const scene=new T.Scene(),textures=new Map(),geometries=new Map();
 globalThis.location={search:'?living=0'};globalThis.matchMedia=()=>({matches:true});
 try{
  const mount=()=>livingLight(T,scene,(w,h,paint)=>{paint(canvas(),w,h);return new T.Texture();},textures,geometries);
  mount();assert.equal(scene.children.length,0);
  location.search='';const light=mount();light.finish(false);
  assert.equal(scene.children.filter(o=>o.visible).length,1);
  light.finish(true);light.update(80);
  const opacity=scene.children.map(o=>o.material.opacity);
  light.update(1222);
  assert.deepEqual(scene.children.map(o=>o.material.opacity),opacity);
  assert.equal(textures.size,3);assert.equal(geometries.size,3);
  assert.ok(scene.children.every(o=>o.visible&&!o.material.depthWrite));
 }finally{delete globalThis.location;delete globalThis.matchMedia;}
});
