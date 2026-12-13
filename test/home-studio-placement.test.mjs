import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../public/party-lab/home-studio.html',import.meta.url),'utf8');
const start=html.indexOf('function overlaps('),end=html.indexOf('function bounds(',start);
assert.ok(start>=0&&end>start,'Placement rules must be present');
const {allowed,overlaps}=new Function(html.slice(start,end)+';return {allowed,overlaps}')();
const rect=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ});
test('room placement allows free interior space and adjacent items',()=>{
  assert.equal(allowed(rect(-1,0,0,1),[rect(0,1,0,1)]),true);
  assert.equal(overlaps(rect(-1,0,0,1),rect(0,1,0,1)),false);
});
test('furniture overlap is rejected',()=>{
  assert.equal(allowed(rect(0,1,0,1),[rect(.5,1.5,.5,1.5)]),false);
});
test('all four boundaries prevent furniture leaving the room',()=>{
  for(const r of [rect(-4.8,-4,0,1),rect(4,5,0,1),rect(0,1,-4,-3),rect(0,1,3,4)])assert.equal(allowed(r,[]),false);
});
test('entry remains clear',()=>{
  assert.equal(allowed(rect(1.5,2.5,3.2,3.8),[]),false);
  assert.equal(allowed(rect(1.5,2.5,2,3),[]),true);
});
test('starter items have stable independent IDs',()=>{
  const ids=[...html.matchAll(/item\('([^']+)'/g)].map(m=>m[1]);
  assert.deepEqual(ids,['bed','lamp','kitchen','fridge','rack','desk','chair','rug','shelf']);
  assert.equal(new Set(ids).size,ids.length);
});
