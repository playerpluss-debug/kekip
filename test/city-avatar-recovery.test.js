'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/party-lab/city.html'),'utf8');
function slice(start,end){
 const i=html.indexOf(start),j=html.indexOf(end,i);
 assert.ok(i>=0&&j>i);
 return html.slice(i,j);
}
function boot({elapsed=0,renderer=null}={}){
 const status={},button={},stats={fallbacks:0},notices=[];
 const ctx=vm.createContext({cityGeceRequested:true,city30Requested:true,city30Failed:false,city30WaitSince:0,CITY30_LOAD_LIMIT:60000,city30Renderer:renderer,city30Bridge:null,cityAccountPending:false,city30Stats:stats,city30RemoteIds:new Set(['other']),city30RemoteBudget:new Set(['other']),cityCharacterChanging:false,performance:{now:()=>elapsed},showAvatarFailure:v=>status.message=v,document:{getElementById:()=>button},console:{warn(){}},cityEntryNotice:v=>notices.push(v)});
 vm.runInContext(slice('function failCity30(error){',' const cityModelWarm=')+slice('function drawCity30(','let city22State'),ctx);
 return {ctx,status,button,stats,notices};
}
test('City Three module imports resolve to the same pinned local version',()=>{
 const match=html.match(/<script type="importmap">([^]*?)<\/script>/);
 assert.ok(match);
 const imports=JSON.parse(match[1]).imports;
 assert.equal(imports.three,'/vendor/three/0.170.0/build/three.module.js');
 assert.equal(imports['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'],imports.three);
 assert.equal(imports['https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'],'/vendor/three/0.170.0/examples/jsm/loaders/GLTFLoader.js');
 assert.equal(require('../package.json').dependencies.three,'0.170.0');
});
test('A pending 3D load yields to the existing Canvas character painter',()=>{
 const {ctx}=boot();
 assert.equal(vm.runInContext('drawCity30(0,0,0,0,0)',ctx),false);
 assert.equal(ctx.city30Failed,false);
});
test('A stalled 3D load disposes resources, unlocks the character button and keeps the fallback painter active',()=>{
 let disposed=0;
 const {ctx,status,button,stats}=boot({elapsed:60001,renderer:{dispose(){disposed++;}}});
 assert.equal(vm.runInContext('drawCity30(0,0,0,0,0)',ctx),false);
 assert.equal(ctx.city30Failed,true);
 assert.equal(ctx.city30Renderer,null);
 assert.equal(ctx.city30RemoteIds.size,0);
 assert.equal(button.disabled,false);
 assert.match(status.message,/Uyumluluk/);
 assert.match(stats.error,/zaman aşımı/);
 assert.equal(disposed,1);
 assert.equal(vm.runInContext('drawCity30(0,0,0,0,0)',ctx),false);
 assert.equal(disposed,1);
});
test('Rejected imports also retain fallback and preserve the original diagnostic',()=>{
 const {ctx,stats}=boot();
 vm.runInContext("failCity30(Error('module unavailable'))",ctx);
 assert.equal(ctx.city30Failed,true);
 assert.match(stats.error,/module unavailable/);
 assert.equal(vm.runInContext('drawCity30(0,0,0,0,0)',ctx),false);
});
