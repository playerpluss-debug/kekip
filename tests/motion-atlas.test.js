'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../public/party-lab/motion-atlas-804');
const state={dir:'front',mode:'walk',pose:'stand',phase:.10,age:1,emote:null,emoteAge:0};
function mockCanvas(){const c={width:0,height:0,mark:null};c.getContext=()=>({clearRect(){c.mark=null;},drawImage(source){c.mark=source.mark;}});return c;}
test('locomotion atlas isolates character, combination, direction, mode and render resolution',()=>{
 const frame=A.frame('gece','lookA',state,true);
 assert.equal(frame.key,A.frame('gece','lookA',{...state,phase:.11,age:19},true).key);
 assert.equal(frame.state.phase,1/16);
 for(const f of [A.frame('golge','lookA',state,true),A.frame('gece','lookB',state,true),A.frame('gece','lookA',{...state,dir:'back'},true),A.frame('gece','lookA',{...state,mode:'run'},true),A.frame('gece','lookA',state,false)])assert.notEqual(f.key,frame.key);
 for(const s of [{...state,holding:'bench'},{...state,emote:'clap'},{...state,effect:{kind:'dance'}},{...state,pose:'sit'}])assert.equal(A.frame('gece','lookA',s,true),null);
});
test('atlas LRU budgets, independent copies, invalidation, and disposal',()=>{
 const f=A.frame('gece','one',state,true),g=A.frame('gece','two',state,true),h=A.frame('golge','three',state,true),bytes=f.width*f.height*4;
 const atlas=A.create({createElement:mockCanvas},{localBytes:bytes*2,remoteBytes:1024*1024}),source={mark:'one'};
 assert.equal(atlas.get(f),null);assert.ok(atlas.put(f,source));source.mark='two';atlas.put(g,source);assert.equal(atlas.get(f).mark,'one');
 const evicted=atlas.get(g);atlas.get(f);atlas.put(h,{mark:'three'});assert.equal(atlas.get(g),null);assert.equal(evicted.width,0);assert.equal(atlas.stats().evictions,1);
 assert.equal(atlas.stats().bytes,bytes*2);atlas.invalidate('gece');assert.equal(atlas.get(f),null);assert.equal(atlas.get(h).mark,'three');atlas.clear();assert.equal(atlas.stats().bytes,0);
});
test('shared scene reuses cached frames without rendering or leaking another combination',()=>{
 const code=fs.readFileSync(path.join(__dirname,'../public/party-lab/game-680.js'),'utf8'),start=code.indexOf('function image(p,t,distant)'),end=code.indexOf('const reducedMotion=window.matchMedia',start);
 const doc={createElement:mockCanvas},atlas=A.create(doc),canvas={dataset:{avatarState:'ready'}};
 const peers=new Map(),renderer={key:null,backend:'iframe',binding:{apply(look){renderer.look=look.id;applies++;return {overlays:{},native:{}}},render(s){renders++;return {mark:renderer.look+':'+s.phase}}}},c={applies:0,renders:0};
 let applies=0,renders=0;
 const bounds={bounds:()=>({l:0,r:1,t:0,b:1})},none=null;
 const fn=new Function('self','atlas804','MotionAtlas804','canvas','document','peers','PartyPose661','prepareAvatar','releaseSeatRaster','spriteInterval696','visualBudget','movingPeerRefreshes','deferMovingPeerRefresh','shouldWaitForLocalAvatar','diag801','AccessoryCore','quizFurniture712','neonFurniture722','courtFurniture732','auctionFurniture742','avatarStatus','releaseRaster696',code.slice(start,end)+';return image;')('local',atlas,A,canvas,doc,peers,bounds,()=>renderer,()=>{},()=>85,{level:0},0,()=>false,()=>false,null,{compose:im=>im},none,none,none,none,()=>{},()=>{});
 const player=(id,look)=>({state:{...state,id,character:'gece',look:{id:look}},lookKey:look,seatProgress:0});
 const p=player('local','red'),q=player('remote','blue');
 assert.equal(fn(p,100,false).mark,'red:0.0625');assert.equal(fn(q,110,false).mark,'blue:0.0625');assert.equal(fn(p,120,false).mark,'red:0.0625');assert.equal(renders,2);assert.equal(applies,2);
 p.state.phase=.2;assert.equal(fn(p,200,false).mark,'red:0.1875');p.state.phase=.1;assert.equal(fn(p,210,false).mark,'red:0.0625');assert.equal(renders,3);
 p.state.look={id:'green'};p.lookKey='green';assert.equal(fn(p,220,false).mark,'green:0.0625');assert.equal(renders,4);
});
