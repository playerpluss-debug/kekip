'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const cosmetics=require('../public/party-lab/avatar-cosmetics-22');
const base=require('../public/party-lab/avatar-base-renderer-22');
test('cosmetic catalog filters wrong slots, unknown items and character restrictions',()=>{
 assert.equal(cosmetics.slots.length,11);
 for(const character of ['gece','golge']){
  const sample=cosmetics.sample(character),resolved=cosmetics.resolve(character,sample);
  assert.equal(Object.keys(resolved).length,11);
  assert.ok(Object.isFrozen(resolved));
  assert.equal(resolved.hair.character,character);
 }
 assert.equal(Object.keys(cosmetics.resolve('golge',{hair:'g22-hair-test',hat:'22-eye-test',eye:'unknown'})).length,0);
 assert.equal(Object.keys(cosmetics.resolve('gece',null)).length,0);
});
test('all preview cosmetics follow identical rig and preserve canvas stack across poses',()=>{
 let depth=0,draws=0;
 const noop=()=>{};
 const ctx=new Proxy({save(){depth++},restore(){depth--},createRadialGradient:()=>({addColorStop:noop}),ellipse(...args){assert.ok(args.every(Number.isFinite));draws++}},{get:(o,k)=>k in o?o[k]:noop});
 for(const character of ['gece','golge'])for(const dir of base.directions)for(const mode of ['idle','walk','run'])for(let f=0;f<8;f++){
  const options={character,dir,mode,phase:f/8,height:150};
  const plain=base.render(ctx,options),dressed=base.render(ctx,{...options,selection:cosmetics.sample(character)});
  assert.deepEqual(plain.joints,dressed.joints);
  assert.deepEqual(plain.anchors,dressed.anchors);
  assert.equal(plain.headRadius,dressed.headRadius);
  assert.equal(depth,0);
 }
 assert.ok(draws>1000);
});
