'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/party-lab/city.html'),'utf8');
const art=fs.readFileSync(path.join(__dirname,'../public/party-lab/city-art-1501.js'),'utf8');
function slice(start,end){
 const i=html.indexOf(start),j=html.indexOf(end,i);
 assert.ok(i>=0&&j>i);
 return html.slice(i,j);
}
function boot({elapsed=0,renderer=null,bridge=null,normal=true,pending=false}={}){
 const status={},retry={hidden:true},button={},stats={fallbacks:0,retries:0},notices=[],timers=new Map(),marks=[],labels=[];
 let seq=0,starts=0,clears=0,now=elapsed;
 const g={save(){},restore(){},beginPath(){},ellipse(){},fill(){},stroke(){},roundRect(){},measureText(v){return {width:v.length*6}},fillText(v){labels.push(v)}};
 const ctx=vm.createContext({cityGeceRequested:normal,city30Requested:true,city30Failed:false,city30WaitSince:0,CITY30_LOAD_LIMIT:60000,CITY30_RETRY_DELAYS:[1500,5000],city30RetryCount:0,city30RetryTimer:null,city30Generation:1,city30Stopped:false,city30Renderer:renderer,city30Bridge:bridge,cityAccountPending:pending,city30Stats:stats,city30RemoteIds:new Set(['other']),city30RemoteBudget:new Set(['other']),cityCharacterChanging:false,cityWarmEpoch:0,cityModelWarm:{clear(){clears++}},cityFaceWarm:null,avatarRetry:retry,avatarStatus:status,performance:{now:()=>now},showAvatarFailure:v=>{status.textContent=v;retry.hidden=false},document:{getElementById:()=>button},console:{warn(){}},cityEntryNotice:v=>notices.push(v),setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id),g,zoom:1,window:{},selected:'gece',markCityBoot:v=>marks.push(v),activity:null,isMixamoCitySeat:()=>false,W:{project:()=>({x:0,y:0})},cityFishingPilot:false,cityMixamoRequested:false,cityRunningRequested:false});
 vm.runInContext(slice('function clearCity30Retry()',' const cityModelWarm=')+slice('function drawCity30(','let city22State'),ctx);
 ctx.startCity30=()=>{starts++;return ctx.beginCity30Attempt();};
 return {ctx,status,retry,button,stats,notices,timers,marks,labels,starts:()=>starts,clears:()=>clears,setTime:v=>{now=v},fire:()=>{const [id,{fn}]=timers.entries().next().value;timers.delete(id);fn()}};
}
test('City Three module imports resolve to the same pinned local version',()=>{
 const match=html.match(/<script type="importmap">([^]*?)<\/script>/);
 assert.ok(match);
 const imports=JSON.parse(match[1]).imports;
 assert.equal(imports.three,'/vendor/three/0.170.0/build/three.module.js');
 assert.equal(imports['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'],imports.three);
 assert.equal(imports['https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0'], '/vendor/three/0.170.0/examples/jsm/loaders/GLTFLoader.js');
 assert.equal(require('../package.json').dependencies.three,'0.170.0');
});
test('normal City paints a neutral loading indicator, not the retired local avatar',()=>{
 const {ctx,marks,labels}=boot();
 assert.equal(ctx.drawCity30Native(0,0,0,0,0),false);
 assert.equal(ctx.city30Failed,false);
 assert.equal(ctx.drawCity30(0,0,0,0,0),true);
 assert.deepEqual(marks,['avatar-placeholder-visible']);
 assert.match(labels[0],/Gece hazırlanıyor/);
 assert.match(html,/drawCity30\(x,y,localDx,localDy,dt,sx,sy\)\|\|drawCity22/);
 assert.match(html,/return drawCity30Native\(x,y,dx,dy,dt,inputX,inputY\)\|\|drawCityLoading\(x,y\)/);
 assert.match(art,/drawCity30\(x,y,dx,dy,dt,cityActorInputX,cityActorInputY\)\)return;if\(typeof drawCity22/);
 assert.match(html,/function drawCity22\([^]*?if\(cityGeceRequested\|\|/);
 assert.equal(boot({normal:false}).ctx.drawCityLoading(0,0),false);
 // Explicit Avatar 22 and remote budget paths remain available.
 assert.match(html,/function drawRemote22\([^]*?KEKIPBaseAvatar\.render\(cache\.ctx/);
});
test('a stalled 3D load disposes resources once, clears stale warming, and retries automatically',()=>{
 let disposed=0;
 const t=boot({elapsed:60001,renderer:{dispose(){disposed++}}}),{ctx,stats,button,retry,timers}=t;
 assert.equal(ctx.drawCity30Native(0,0,0,0,0),false);
 assert.equal(ctx.city30Failed,true);
 assert.equal(ctx.city30Renderer,null);
 assert.equal(ctx.city30RemoteIds.size,0);
 assert.equal(button.disabled,false);
 assert.equal(retry.hidden,true);
 assert.match(stats.error,/zaman aşımı/);
 assert.equal(disposed,1);assert.equal(t.clears(),1);
 assert.equal(ctx.city30AttemptCurrent(1),false);
 assert.equal(timers.size,1);assert.equal([...timers.values()][0].ms,1500);
 ctx.drawCity30(0,0,0,0,0);assert.equal(disposed,1);assert.equal(timers.size,1);
 t.fire();assert.equal(t.starts(),1);assert.equal(ctx.city30Failed,false);
 assert.equal(ctx.city30WaitSince,60001);assert.equal(stats.retries,1);
});
test('permanent errors have two bounded automatic retries and a manual recovery control',()=>{
 const t=boot(),{ctx,timers,stats,retry,labels}=t;
 ctx.failCity30(Error('module unavailable'));ctx.failCity30(Error('duplicate'));
 assert.equal(timers.size,1);t.fire();
 ctx.failCity30(Error('model missing'));assert.equal([...timers.values()][0].ms,5000);t.fire();
 ctx.failCity30(Error('GPU unavailable'));assert.equal(timers.size,0);assert.equal(stats.retries,2);
 assert.equal(retry.hidden,false);assert.match(stats.error,/GPU unavailable/);
 assert.equal(ctx.drawCityLoading(0,0),true);assert.match(labels.at(-1),/yüklenemedi/);
 assert.equal(ctx.drawCity30Native(0,0,0,0,0),false);
});
test('a native rig that completed while frames were paused is not discarded before drawing',()=>{
 let disposed=0;
 const {ctx}=boot({elapsed:120000,renderer:{getActorStatus:()=> 'ready',dispose(){disposed++}}});
 assert.equal(ctx.drawCity30Native(0,0,0,0,0),false); // bridge is intentionally not present
 assert.equal(ctx.city30Failed,false);assert.equal(disposed,0);
});
test('account appearance wait is not charged as a model failure',()=>{
 const {ctx}=boot({elapsed:120000,pending:true});
 assert.equal(ctx.drawCity30Native(0,0,0,0,0),false);assert.equal(ctx.city30Failed,false);
});
test('page teardown cancels pending retries and rejects stale initialisation',()=>{
 const t=boot(),{ctx,timers}=t;ctx.failCity30(Error('transient'));
 const late=[...timers.values()][0].fn;ctx.stopCity30();assert.equal(timers.size,0);late();
 assert.equal(t.starts(),0);assert.equal(ctx.city30AttemptCurrent(1),false);
 assert.equal(ctx.beginCity30Attempt(),null);
});
test('explicit legacy diagnostic mode does not schedule modern auto retry',()=>{
 const t=boot({normal:false});t.ctx.failCity30(Error('pilot error'));
 assert.equal(t.timers.size,0);assert.equal(t.retry.hidden,false);
});
